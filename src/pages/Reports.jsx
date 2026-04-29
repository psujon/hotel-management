import React, { useState, useEffect } from 'react';
import api from '../api';
import { FileText, User } from 'lucide-react';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports/members');
      setReports(res.data);
    } catch (error) {
      console.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReports(); }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports (রিপোর্ট)</h1>
          <p className="text-slate-500 mt-1">Monthly member reports and balances.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <FileText className="w-5 h-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-800">Member Balances</h2>
        </div>
        
        <div className="overflow-x-auto">
          {loading ? (
             <div className="p-8 text-center text-slate-500">Loading...</div>
          ) : reports.length === 0 ? (
             <div className="p-12 text-center text-slate-500">No data available.</div>
          ) : (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-semibold">Member</th>
                  <th className="px-6 py-4 font-semibold">Total Deposits</th>
                  <th className="px-6 py-4 font-semibold">Food Expense</th>
                  <th className="px-6 py-4 font-semibold">Other Purchases</th>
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
                    <td className="px-6 py-4 text-rose-600">৳ {report.totalFoodExpense}</td>
                    <td className="px-6 py-4 text-rose-600">৳ {report.totalSalesExpense}</td>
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
    </div>
  );
};

export default Reports;
