import React, { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit2, Receipt, Calendar, DollarSign } from 'lucide-react';
import { format } from 'date-fns';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ date: format(new Date(), 'yyyy-MM-dd'), description: '', amount: '' });
  const [editId, setEditId] = useState(null);

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (error) {
      toast.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExpenses(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/expenses/${editId}`, formData);
        toast.success('Expense updated');
      } else {
        await api.post('/expenses', formData);
        toast.success('Expense recorded');
      }
      setFormData({ date: format(new Date(), 'yyyy-MM-dd'), description: '', amount: '' });
      setEditId(null);
      fetchExpenses();
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this expense?')) {
      try {
        await api.delete(`/expenses/${id}`);
        toast.success('Expense deleted');
        fetchExpenses();
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  const handleEdit = (expense) => {
    setFormData({ 
      date: format(new Date(expense.date), 'yyyy-MM-dd'), 
      description: expense.description, 
      amount: expense.amount 
    });
    setEditId(expense._id);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Form Section */}
      <div className="w-full lg:w-1/3">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 sticky top-8">
          <h2 className="text-xl font-bold text-slate-800 mb-6">{editId ? 'Edit Expense' : 'Add Expense (খরচ)'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Calendar className="h-5 w-5" />
                </div>
                <input 
                  type="date" required 
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-rose-500 focus:ring-rose-500 py-2 border px-3 outline-none transition-all"
                  value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Receipt className="h-5 w-5" />
                </div>
                <input 
                  type="text" required 
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-rose-500 focus:ring-rose-500 py-2 border px-3 outline-none transition-all"
                  placeholder="Expense details"
                  value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (৳)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <DollarSign className="h-5 w-5" />
                </div>
                <input 
                  type="number" required min="0"
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-rose-500 focus:ring-rose-500 py-2 border px-3 outline-none transition-all"
                  placeholder="0.00"
                  value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})}
                />
              </div>
            </div>
            <div className="pt-2 flex gap-3">
              <button type="submit" className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-medium py-2.5 px-4 rounded-xl transition-all shadow-md shadow-rose-500/20 flex justify-center items-center gap-2">
                {editId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editId ? 'Update Expense' : 'Add Expense'}
              </button>
              {editId && (
                <button type="button" onClick={() => { setEditId(null); setFormData({date: format(new Date(), 'yyyy-MM-dd'), description: '', amount: ''}); }} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-medium transition-all">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* List Section */}
      <div className="w-full lg:w-2/3">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-rose-600" />
              Recent Expenses
            </h2>
            <span className="bg-rose-100 text-rose-800 text-xs font-bold px-3 py-1 rounded-full">{expenses.length} records</span>
          </div>
          <div className="overflow-x-auto">
             {loading ? (
                 <div className="p-8 text-center text-slate-500">Loading...</div>
             ) : expenses.length === 0 ? (
                 <div className="p-12 text-center flex flex-col items-center">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                      <Receipt className="w-8 h-8" />
                   </div>
                   <h3 className="text-lg font-medium text-slate-800">No expenses yet</h3>
                   <p className="text-slate-500">Add an expense to keep track.</p>
                 </div>
             ) : (
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Date</th>
                      <th className="px-6 py-4 font-semibold">Description</th>
                      <th className="px-6 py-4 font-semibold">Amount (৳)</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map(expense => (
                      <tr key={expense._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4">{format(new Date(expense.date), 'dd MMM yyyy')}</td>
                        <td className="px-6 py-4 font-medium text-slate-800">{expense.description}</td>
                        <td className="px-6 py-4 font-bold text-rose-600">৳ {expense.amount}</td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                          <button onClick={() => handleEdit(expense)} className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors" title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(expense._id)} className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Expenses;
