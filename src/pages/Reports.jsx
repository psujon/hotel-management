import React, { useState, useEffect } from 'react';
import api from '../api';
import { FileText, User, Calendar, Filter, Clock, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { format } from 'date-fns';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [members, setMembers] = useState([]);
  const [statement, setStatement] = useState([]);
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedMember, setSelectedMember] = useState('');
  const [loading, setLoading] = useState(true);
  const [statementLoading, setStatementLoading] = useState(false);

  useEffect(() => {
    // Fetch members for dropdown
    api.get('/members').then(res => setMembers(res.data)).catch(console.error);
  }, []);

  useEffect(() => {
    fetchReports();
    if (selectedMember) {
      fetchStatement();
    } else {
      setStatement([]);
    }
  }, [selectedMonth, selectedMember]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/members', {
        params: { month: selectedMonth, memberId: selectedMember }
      });
      setReports(res.data);
    } catch (error) {
      console.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatement = async () => {
    setStatementLoading(true);
    try {
      const res = await api.get('/reports/statement', {
        params: { month: selectedMonth, memberId: selectedMember }
      });
      setStatement(res.data);
    } catch (error) {
      console.error('Failed to load statement');
    } finally {
      setStatementLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header & Filters */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports (রিপোর্ট)</h1>
          <p className="text-slate-500 mt-1">View detailed monthly breakdown by member.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Calendar className="h-5 w-5" />
            </div>
            <input 
              type="month" 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="pl-10 w-full rounded-xl border-slate-200 shadow-sm focus:border-teal-500 focus:ring-teal-500 py-2 border px-3 outline-none transition-all"
            />
          </div>
          
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Filter className="h-5 w-5" />
            </div>
            <select 
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="pl-10 w-full sm:w-48 rounded-xl border-slate-200 shadow-sm focus:border-teal-500 focus:ring-teal-500 py-2 border px-3 outline-none transition-all appearance-none bg-white"
            >
              <option value="">All Members</option>
              {members.map(m => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <FileText className="w-5 h-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-800">Summary {selectedMonth ? `(${selectedMonth})` : ''}</h2>
        </div>
        
        <div className="overflow-x-auto">
          {loading ? (
             <div className="p-8 text-center text-slate-500">Loading summary...</div>
          ) : reports.length === 0 ? (
             <div className="p-12 text-center text-slate-500">No records found for this period.</div>
          ) : (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-semibold">Member</th>
                  <th className="px-6 py-4 font-semibold">Total Deposits</th>
                  <th className="px-6 py-4 font-semibold">Total Expense</th>
                  <th className="px-6 py-4 font-semibold text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map(report => (
                  <tr key={report._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-800 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                        <User className="w-4 h-4" />
                      </div>
                      {report.name}
                    </td>
                    <td className="px-6 py-4 font-bold text-teal-600">৳ {report.totalDeposit}</td>
                    <td className="px-6 py-4 font-bold text-rose-600">৳ {report.totalExpense}</td>
                    <td className={`px-6 py-4 font-bold text-right ${report.balance >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                      {report.balance >= 0 ? '+' : '-'} ৳ {Math.abs(report.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detailed Statement Table (Only shows if a member is selected) */}
      {selectedMember && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
            <Clock className="w-5 h-5 text-teal-600" />
            <h2 className="text-xl font-bold text-slate-800">Detailed Statement</h2>
          </div>
          
          <div className="overflow-x-auto">
            {statementLoading ? (
               <div className="p-8 text-center text-slate-500">Loading statement...</div>
            ) : statement.length === 0 ? (
               <div className="p-12 text-center text-slate-500">No transactions found for this member in {selectedMonth}.</div>
            ) : (
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Description</th>
                    <th className="px-6 py-4 font-semibold">Type</th>
                    <th className="px-6 py-4 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {statement.map((item, idx) => {
                    const isDeposit = item.type === 'deposit';
                    return (
                      <tr key={item.id + idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          {format(new Date(item.date), 'dd MMM yyyy')}
                        </td>
                        <td className="px-6 py-4 text-slate-800">
                          {item.description || (item.type === 'deposit' ? 'Cash Deposit' : item.type === 'food_expense' ? 'Food Expense' : 'Store Purchase')}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${isDeposit ? 'bg-teal-50 text-teal-700' : 'bg-rose-50 text-rose-700'}`}>
                            {isDeposit ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                            {item.type.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className={`px-6 py-4 font-bold text-right ${isDeposit ? 'text-teal-600' : 'text-rose-600'}`}>
                          {isDeposit ? '+' : '-'} ৳ {item.amount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
