import React, { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit2, ArrowRightLeft, Calendar, DollarSign, User, FileText } from 'lucide-react';
import { format } from 'date-fns';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ 
    date: format(new Date(), 'yyyy-MM-dd'), 
    memberId: '', 
    type: 'deposit', 
    amount: '', 
    description: '' 
  });
  const [editId, setEditId] = useState(null);

  const fetchData = async () => {
    try {
      const [transRes, membersRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/members')
      ]);
      setTransactions(transRes.data);
      setMembers(membersRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.memberId) {
      return toast.error('Please select a member');
    }
    try {
      if (editId) {
        await api.put(`/transactions/${editId}`, formData);
        toast.success('Transaction updated');
      } else {
        await api.post('/transactions', formData);
        toast.success('Transaction recorded');
      }
      setFormData({ date: format(new Date(), 'yyyy-MM-dd'), memberId: '', type: 'deposit', amount: '', description: '' });
      setEditId(null);
      fetchData();
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this transaction?')) {
      try {
        await api.delete(`/transactions/${id}`);
        toast.success('Transaction deleted');
        fetchData();
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  const handleEdit = (transaction) => {
    setFormData({ 
      date: format(new Date(transaction.date), 'yyyy-MM-dd'), 
      memberId: transaction.memberId._id, 
      type: transaction.type, 
      amount: transaction.amount, 
      description: transaction.description || '' 
    });
    setEditId(transaction._id);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Form Section */}
      <div className="w-full lg:w-1/3">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 sticky top-8">
          <h2 className="text-xl font-bold text-slate-800 mb-6">{editId ? 'Edit Transaction' : 'New Transaction'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Calendar className="h-5 w-5" />
                </div>
                <input 
                  type="date" required 
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 py-2 border px-3 outline-none transition-all"
                  value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Member</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="h-5 w-5" />
                </div>
                <select
                  required
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 py-2 border px-3 outline-none transition-all bg-white"
                  value={formData.memberId} onChange={(e) => setFormData({...formData, memberId: e.target.value})}
                >
                  <option value="">-- Select Member --</option>
                  {members.map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({...formData, type: 'deposit'})}
                  className={`py-2 px-3 text-sm font-medium rounded-xl border transition-all ${
                    formData.type === 'deposit' 
                    ? 'bg-teal-50 border-teal-200 text-teal-700 ring-1 ring-teal-500/50' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Deposit (জমা)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, type: 'food_expense'})}
                  className={`py-2 px-3 text-sm font-medium rounded-xl border transition-all ${
                    formData.type === 'food_expense' 
                    ? 'bg-rose-50 border-rose-200 text-rose-700 ring-1 ring-rose-500/50' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Food (খাবার খরচ)
                </button>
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
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 py-2 border px-3 outline-none transition-all"
                  placeholder="0.00"
                  value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description (Optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <FileText className="h-5 w-5" />
                </div>
                <input 
                  type="text" 
                  className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 py-2 border px-3 outline-none transition-all"
                  placeholder="Details..."
                  value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              <button type="submit" className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-medium py-2.5 px-4 rounded-xl transition-all shadow-md shadow-orange-500/20 flex justify-center items-center gap-2">
                {editId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editId ? 'Update' : 'Add'} Record
              </button>
              {editId && (
                <button type="button" onClick={() => { setEditId(null); setFormData({date: format(new Date(), 'yyyy-MM-dd'), memberId: '', type: 'deposit', amount: '', description: ''}); }} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-medium transition-all">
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
              <ArrowRightLeft className="w-5 h-5 text-orange-600" />
              Member Transactions
            </h2>
            <span className="bg-orange-100 text-orange-800 text-xs font-bold px-3 py-1 rounded-full">{transactions.length} records</span>
          </div>
          <div className="overflow-x-auto">
             {loading ? (
                 <div className="p-8 text-center text-slate-500">Loading...</div>
             ) : transactions.length === 0 ? (
                 <div className="p-12 text-center flex flex-col items-center">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                      <ArrowRightLeft className="w-8 h-8" />
                   </div>
                   <h3 className="text-lg font-medium text-slate-800">No transactions yet</h3>
                   <p className="text-slate-500">Add deposits or food expenses.</p>
                 </div>
             ) : (
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Date</th>
                      <th className="px-6 py-4 font-semibold">Member</th>
                      <th className="px-6 py-4 font-semibold">Type</th>
                      <th className="px-6 py-4 font-semibold">Amount (৳)</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map(t => (
                      <tr key={t._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4">{format(new Date(t.date), 'dd MMM yyyy')}</td>
                        <td className="px-6 py-4 font-medium text-slate-800">{t.memberId?.name}</td>
                        <td className="px-6 py-4">
                          {t.type === 'deposit' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-teal-100 text-teal-800">Deposit</span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-rose-100 text-rose-800">Food Expense</span>
                          )}
                        </td>
                        <td className={`px-6 py-4 font-bold ${t.type === 'deposit' ? 'text-teal-600' : 'text-rose-600'}`}>
                          {t.type === 'deposit' ? '+' : '-'} ৳ {t.amount}
                        </td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                          <button onClick={() => handleEdit(t)} className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors" title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(t._id)} className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors" title="Delete">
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

export default Transactions;
