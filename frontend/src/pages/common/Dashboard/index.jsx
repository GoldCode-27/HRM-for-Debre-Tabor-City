import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Clock, 
  AlertCircle, 
  TrendingUp,
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { motion } from 'motion/react';
import { api } from '../../../services/api.js';

const attendanceData = [
  { name: 'Mon', present: 120, late: 15, absent: 5 },
  { name: 'Tue', present: 115, late: 20, absent: 5 },
  { name: 'Wed', present: 130, late: 5, absent: 5 },
  { name: 'Thu', present: 128, late: 8, absent: 4 },
  { name: 'Fri', present: 110, late: 25, absent: 5 },
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#f97316'];

export const Dashboard = () => {
  const [deptDistribution, setDeptDistribution] = useState([]);
  const [stats, setStats] = useState({ totalEmployees: 0, onTimePercent: 0, grievances: 0 });
  const [recentAttendance, setRecentAttendance] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashStats, depts, users, attendance] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/departments'),
          api.get('/users'),
          api.get('/attendance')
        ]);

        setStats({
          totalEmployees: dashStats.employees,
          onTimePercent: 95, 
          grievances: dashStats.pendingGrievances
        });

        const deptsMap = depts.reduce((acc, d) => {
          acc[d._id] = d.name;
          return acc;
        }, {});

        const distribution = {};
        users.forEach((u) => {
          const name = deptsMap[u.departmentId] || 'Unassigned';
          distribution[name] = (distribution[name] || 0) + 1;
        });

        const formattedData = Object.entries(distribution).map(([name, value], i) => ({
          name,
          value,
          color: COLORS[i % COLORS.length]
        }));

        setDeptDistribution(formattedData);
        setRecentAttendance(attendance.slice(0, 5));
      } catch (err) {
        console.error('Dashboard Dash Error:', err);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Employees', value: stats.totalEmployees.toString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'On-Time Today', value: stats.onTimePercent + '%', icon: Clock, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending Grievances', value: stats.grievances.toString(), icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Payroll Status', value: 'Disbursed', icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label} 
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow cursor-default"
          >
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{stat.label}</p>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-2">
            Weekly Attendance Trends
          </h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="present" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-8">Dept. Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                   data={deptDistribution.length > 0 ? deptDistribution : [{ name: 'None', value: 1, color: '#f1f5f9' }]}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {(deptDistribution.length > 0 ? deptDistribution : [{ name: 'None', value: 1, color: '#f1f5f9' }]).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {deptDistribution.map((dept) => (
              <div key={dept.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: dept.color }} />
                  <span className="text-base font-medium text-slate-600">{dept.name}</span>
                </div>
                <span className="text-base font-bold text-slate-900">{dept.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900 mb-6">Real-time Check-ins</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-slate-100">
                <th className="pb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">Employee</th>
                <th className="pb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">Time</th>
                <th className="pb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">Location</th>
                <th className="pb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">Verification</th>
                <th className="pb-4 text-sm font-semibold text-slate-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentAttendance.length > 0 ? recentAttendance.map((row, i) => (
                <tr key={i} className="group hover:bg-slate-50 transition-colors">
                   <td className="py-4 font-medium text-slate-900">{row.userId?.name || 'Unknown'}</td>
                   <td className="py-4 text-slate-500 text-base">{new Date(row.timestamp).toLocaleTimeString()}</td>
                   <td className="py-4 text-slate-500 text-base">{row.status}</td>
                   <td className="py-4">
                     <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded uppercase">
                       {row.method}
                     </span>
                   </td>
                   <td className="py-4">
                     <span className={`px-2 py-1 ${row.status === 'REMOTE' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'} text-xs font-bold rounded uppercase`}>
                       {row.status}
                     </span>
                   </td>
                 </tr>
               )) : (
                 <tr>
                   <td colSpan={5} className="py-8 text-center text-slate-400 italic">No check-ins recorded today</td>
                 </tr>
               )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
