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
    const { month } = req.query; // Expecting 'YYYY-MM'

    let dateMatch = {};
    if (month) {
      const bdStartTimeStr = `${month}-01T00:00:00+06:00`;
      const startDate = new Date(bdStartTimeStr);
      
      const [y, m] = month.split('-');
      let ny = parseInt(y);
      let nm = parseInt(m) + 1;
      if (nm > 12) { nm = 1; ny++; }
      const bdNextMonthTimeStr = `${ny}-${nm.toString().padStart(2, '0')}-01T00:00:00+06:00`;
      const nextMonth = new Date(bdNextMonthTimeStr);
      
      dateMatch.date = { $gte: startDate, $lt: nextMonth };
    }

    // 12 months chart logic considering Asia/Dhaka timezone
    const bdNow = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Dhaka"}));
    let startY = bdNow.getFullYear();
    let startM = bdNow.getMonth() - 11;
    while (startM < 0) { startM += 12; startY--; }
    
    const twelveMonthsAgoStr = `${startY}-${(startM + 1).toString().padStart(2, '0')}-01T00:00:00+06:00`;
    const twelveMonthsAgo = new Date(twelveMonthsAgoStr);

    const [sales, expenses, transactions, membersCount, chartSales, chartExpenses, chartTransactions] = await Promise.all([
      Sale.aggregate([{ $match: dateMatch }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: dateMatch }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([{ $match: dateMatch }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
      Member.countDocuments(),
      Sale.aggregate([
        { $match: { date: { $gte: twelveMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$date", timezone: "Asia/Dhaka" } }, total: { $sum: '$amount' } } }
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: twelveMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$date", timezone: "Asia/Dhaka" } }, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { date: { $gte: twelveMonthsAgo } } },
        { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$date", timezone: "Asia/Dhaka" } }, type: '$type' }, total: { $sum: '$amount' } } }
      ])
    ]);

    const totalSales = sales.length > 0 ? sales[0].total : 0;
    const totalExpenses = expenses.length > 0 ? expenses[0].total : 0;

    let totalDeposits = 0;
    let totalFoodExpenses = 0;
    transactions.forEach(t => {
      if (t._id === 'deposit') totalDeposits = t.total;
      if (t._id === 'food_expense') totalFoodExpenses = t.total;
    });

    // Format 12-month chart data
    const chartDataMap = {};
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let i = 0; i < 12; i++) {
      let m = startM + i;
      let y = startY;
      while (m >= 12) { m -= 12; y++; }
      
      const mStr = `${y}-${(m + 1).toString().padStart(2, '0')}`;
      const monthName = monthNames[m];
      const yearShort = y.toString().slice(-2);
      chartDataMap[mStr] = { name: `${monthName} ${yearShort}`, Income: 0, Expense: 0, sortKey: mStr };
    }

    chartSales.forEach(s => {
      if (chartDataMap[s._id]) chartDataMap[s._id].Income += s.total;
    });
    chartExpenses.forEach(e => {
      if (chartDataMap[e._id]) chartDataMap[e._id].Expense += e.total;
    });
    chartTransactions.forEach(t => {
      const mStr = t._id.month;
      if (chartDataMap[mStr]) {
        if (t._id.type === 'deposit') chartDataMap[mStr].Income += t.total;
        if (t._id.type === 'food_expense') chartDataMap[mStr].Expense += t.total;
      }
    });

    const chartData = Object.values(chartDataMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    res.json({
      totalSales,
      totalExpenses,
      totalDeposits,
      totalFoodExpenses,
      membersCount,
      netBalance: totalSales + totalDeposits - totalExpenses - totalFoodExpenses,
      chartData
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
    const { month, memberId } = req.query;

    let memberMatch = {};
    if (memberId) memberMatch._id = memberId;

    const members = await Member.find(memberMatch).lean();

    let dateMatch = {};
    if (month) {
      const startDate = new Date(`${month}-01T00:00:00.000Z`);
      const nextMonth = new Date(startDate);
      nextMonth.setMonth(startDate.getMonth() + 1);
      dateMatch.date = { $gte: startDate, $lt: nextMonth };
    }

    let txMatch = { ...dateMatch };
    if (memberId) txMatch.memberId = new mongoose.Types.ObjectId(memberId);

    const transactions = await Transaction.aggregate([
      { $match: txMatch },
      {
        $group: {
          _id: { memberId: '$memberId', type: '$type' },
          total: { $sum: '$amount' }
        }
      }
    ]);

    let saleMatch = { memberId: { $exists: true, $ne: null }, ...dateMatch };
    if (memberId) saleMatch.memberId = new mongoose.Types.ObjectId(memberId);

    const sales = await Sale.aggregate([
      { $match: saleMatch },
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

app.get('/api/reports/statement', async (req, res) => {
  await connectDB();
  try {
    const { month, memberId } = req.query;
    if (!memberId) return res.status(400).json({ error: 'memberId is required' });

    let dateMatch = {};
    if (month) {
      const startDate = new Date(`${month}-01T00:00:00.000Z`);
      const nextMonth = new Date(startDate);
      nextMonth.setMonth(startDate.getMonth() + 1);
      dateMatch.date = { $gte: startDate, $lt: nextMonth };
    }

    const txs = await Transaction.find({ memberId, ...dateMatch }).lean();
    const sales = await Sale.find({ memberId, ...dateMatch }).lean();

    const statement = [
      ...txs.map(t => ({ id: t._id, date: t.date, type: t.type, amount: t.amount, description: t.description })),
      ...sales.map(s => ({ id: s._id, date: s.date, type: 'purchase', amount: s.amount, description: s.description }))
    ];

    statement.sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json(statement);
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
