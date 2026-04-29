require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Member = require('./models/Member');
const Sale = require('./models/Sale');
const Expense = require('./models/Expense');
const Transaction = require('./models/Transaction');
const User = require('./models/User');
const jwt = require('jsonwebtoken');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;

let isConnected;
const connectDB = async () => {
  if (isConnected) return;
  try {
    const db = await mongoose.connect(MONGODB_URI);
    isConnected = db.connections[0].readyState;
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
  }
};

// --- API Routes ---

const JWT_SECRET = process.env.JWT_SECRET || 'hotel_management_secret_key';

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  await connectDB();
  try {
    const { name, username, mobile, password } = req.body;
    const existingUser = await User.findOne({ $or: [{ username }, { mobile }] });
    if (existingUser) return res.status(400).json({ error: 'Username or Mobile already exists.' });

    const user = new User({ name, username, mobile, password });
    await user.save();

    const token = jwt.sign({ _id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { _id: user._id, name, username, mobile } });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  await connectDB();
  try {
    const { mobile, password } = req.body;
    const user = await User.findOne({ mobile });
    if (!user) return res.status(400).json({ error: 'Invalid mobile or password.' });

    const validPassword = await user.comparePassword(password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid mobile or password.' });

    const token = jwt.sign({ _id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { _id: user._id, name: user.name, username: user.username, mobile } });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Global Auth Middleware for remaining routes
const authMiddleware = (req, res, next) => {
  if (req.path.startsWith('/api/auth')) return next(); // Exclude auth routes

  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (ex) {
    res.status(400).json({ error: 'Invalid token.' });
  }
};

app.use('/api', authMiddleware);

// 1. Dashboard Summary
app.get('/api/dashboard', async (req, res) => {
  await connectDB();
  try {
    const [sales, expenses, transactions, membersCount] = await Promise.all([
      Sale.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([
        { $group: { _id: '$type', total: { $sum: '$amount' } } }
      ]),
      Member.countDocuments()
    ]);

    const totalSales = sales.length > 0 ? sales[0].total : 0;
    const totalExpenses = expenses.length > 0 ? expenses[0].total : 0;

    let totalDeposits = 0;
    let totalFoodExpenses = 0;
    transactions.forEach(t => {
      if (t._id === 'deposit') totalDeposits = t.total;
      if (t._id === 'food_expense') totalFoodExpenses = t.total;
    });

    res.json({
      totalSales,
      totalExpenses,
      totalDeposits,
      totalFoodExpenses,
      membersCount,
      netBalance: totalSales + totalDeposits - totalExpenses - totalFoodExpenses
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Members
app.get('/api/members', async (req, res) => {
  await connectDB();
  try {
    const members = await Member.find().sort({ createdAt: -1 });
    res.json(members);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/members', async (req, res) => {
  await connectDB();
  try {
    const member = new Member(req.body);
    await member.save();
    res.status(201).json(member);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.put('/api/members/:id', async (req, res) => {
  await connectDB();
  try {
    const member = await Member.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(member);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.delete('/api/members/:id', async (req, res) => {
  await connectDB();
  try {
    await Member.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 3. Sales
app.get('/api/sales', async (req, res) => {
  await connectDB();
  try {
    const sales = await Sale.find().populate('memberId', 'name').sort({ date: -1 });
    res.json(sales);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/sales', async (req, res) => {
  await connectDB();
  try {
    const sale = new Sale(req.body);
    await sale.save();

    // If sale is linked to a member, do we also create a food_expense transaction?
    // Let's create an optional feature based on open questions. For now, we just link it.

    res.status(201).json(sale);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.put('/api/sales/:id', async (req, res) => {
  await connectDB();
  try {
    const sale = await Sale.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(sale);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.delete('/api/sales/:id', async (req, res) => {
  await connectDB();
  try {
    await Sale.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 4. Expenses
app.get('/api/expenses', async (req, res) => {
  await connectDB();
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json(expenses);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/expenses', async (req, res) => {
  await connectDB();
  try {
    const expense = new Expense(req.body);
    await expense.save();
    res.status(201).json(expense);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.put('/api/expenses/:id', async (req, res) => {
  await connectDB();
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(expense);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.delete('/api/expenses/:id', async (req, res) => {
  await connectDB();
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 5. Transactions
app.get('/api/transactions', async (req, res) => {
  await connectDB();
  try {
    const transactions = await Transaction.find().populate('memberId', 'name').sort({ date: -1 });
    res.json(transactions);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/transactions', async (req, res) => {
  await connectDB();
  try {
    const transaction = new Transaction(req.body);
    await transaction.save();
    res.status(201).json(transaction);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.put('/api/transactions/:id', async (req, res) => {
  await connectDB();
  try {
    const transaction = await Transaction.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(transaction);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.delete('/api/transactions/:id', async (req, res) => {
  await connectDB();
  try {
    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 6. Reports (Member Balances)
app.get('/api/reports/members', async (req, res) => {
  await connectDB();
  try {
    // Get all members and calculate their balances
    const members = await Member.find().lean();

    const transactions = await Transaction.aggregate([
      {
        $group: {
          _id: { memberId: '$memberId', type: '$type' },
          total: { $sum: '$amount' }
        }
      }
    ]);

    const sales = await Sale.aggregate([
      { $match: { memberId: { $exists: true, $ne: null } } },
      { $group: { _id: '$memberId', total: { $sum: '$amount' } } }
    ]);

    const report = members.map(member => {
      let totalDeposit = 0;
      let totalFoodExpense = 0;
      let totalSalesExpense = 0;

      transactions.forEach(t => {
        if (t._id.memberId.toString() === member._id.toString()) {
          if (t._id.type === 'deposit') totalDeposit = t.total;
          if (t._id.type === 'food_expense') totalFoodExpense = t.total;
        }
      });

      sales.forEach(s => {
        if (s._id.toString() === member._id.toString()) {
          totalSalesExpense = s.total;
        }
      });

      return {
        ...member,
        totalDeposit,
        totalFoodExpense,
        totalSalesExpense,
        totalExpense: totalFoodExpense + totalSalesExpense,
        balance: totalDeposit - (totalFoodExpense + totalSalesExpense)
      };
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start local server if not in Vercel environment
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    await connectDB();
  });
}

// Export the app for Vercel Serverless
module.exports = app;
