import React, { useEffect, useState } from 'react';
import api from '../api';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Users, DollarSign, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, colorClass }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col"
  >
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${colorClass}`}>
        <Icon className="w-6 h-6" />
      </div>
      {trend && (
        <span className={`text-sm font-medium flex items-center gap-1 ${trend === 'up' ? 'text-teal-600' : 'text-rose-600'}`}>
          {trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          {trendValue}
        </span>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
    <h2 className="text-2xl font-bold text-slate-800 mt-1">৳ {value?.toLocaleString() || 0}</h2>
  </motion.div>
);

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard');
        setData(res.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500"></div></div>;
  }

  // Dummy chart data representing monthly cash flow
  const chartData = [
    { name: 'Week 1', Income: data?.totalSales + data?.totalDeposits, Expense: data?.totalExpenses + data?.totalFoodExpenses },
    { name: 'Week 2', Income: (data?.totalSales + data?.totalDeposits) * 0.8, Expense: (data?.totalExpenses + data?.totalFoodExpenses) * 0.9 },
    { name: 'Week 3', Income: (data?.totalSales + data?.totalDeposits) * 1.1, Expense: (data?.totalExpenses + data?.totalFoodExpenses) * 1.2 },
    { name: 'Week 4', Income: (data?.totalSales + data?.totalDeposits) * 0.9, Expense: (data?.totalExpenses + data?.totalFoodExpenses) * 0.8 },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Overview</h1>
        <p className="text-slate-500 mt-1">Here's a summary of your business today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Total Sales (বিক্রি)" 
          value={data?.totalSales} 
          icon={Activity} 
          colorClass="bg-blue-50 text-blue-600"
          trend="up"
          trendValue="12%"
        />
        <StatCard 
          title="Total Expenses (খরচ)" 
          value={data?.totalExpenses} 
          icon={TrendingDown} 
          colorClass="bg-rose-50 text-rose-600"
          trend="down"
          trendValue="4%"
        />
        <StatCard 
          title="Member Deposits (জমা)" 
          value={data?.totalDeposits} 
          icon={DollarSign} 
          colorClass="bg-teal-50 text-teal-600"
          trend="up"
          trendValue="8%"
        />
        <StatCard 
          title="Total Members" 
          value={data?.membersCount} 
          icon={Users} 
          colorClass="bg-indigo-50 text-indigo-600"
        />
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
        <h2 className="text-lg font-bold text-slate-800 mb-6">Financial Overview (Overview Chart)</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="Income" fill="#14b8a6" radius={[4, 4, 0, 0]} barSize={32} />
              <Bar dataKey="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
           <h2 className="text-lg font-bold text-slate-800 mb-4">Quick Insights</h2>
           <div className="space-y-4">
             <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl">
               <span className="text-slate-600 font-medium">Net Balance</span>
               <span className={`text-lg font-bold ${data?.netBalance >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                 ৳ {data?.netBalance?.toLocaleString()}
               </span>
             </div>
             <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl">
               <span className="text-slate-600 font-medium">Food Expenses</span>
               <span className="text-lg font-bold text-slate-800">
                 ৳ {data?.totalFoodExpenses?.toLocaleString()}
               </span>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
