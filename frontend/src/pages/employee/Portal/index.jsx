import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Briefcase,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { useDropzone } from 'react-dropzone';
import { format } from 'date-fns';
import { cn } from '../../../utils/cn.js';

export const EmployeePortal = () => {
  const { user, userData } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [departmentName, setDepartmentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: ''
  });

  const fetchData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      
      let attendanceUrl = '/attendance';
      const params = new URLSearchParams();
      if (dateFilter.startDate) params.append('startDate', dateFilter.startDate);
      if (dateFilter.endDate) params.append('endDate', dateFilter.endDate);
      const queryString = params.toString();
      if (queryString) attendanceUrl += `?${queryString}`;

      const [attendData, depts] = await Promise.all([
        api.get(attendanceUrl),
        api.get('/departments')
      ]);

      setAttendance(attendData);
      
      if (userData?.departmentId) {
        const dept = depts.find((d) => d._id === userData.departmentId);
        if (dept) setDepartmentName(dept.name);
      }

      try {
        const docsData = await api.get('/documents');
        setDocuments(docsData);
      } catch (e) {
        setDocuments([]);
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, userData, dateFilter]);


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Syncing portal data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Self-Service Portal</h2>
          <div className="flex items-center gap-4 mt-1">
             <div className="flex items-center gap-1.5 text-slate-500 font-medium text-base">
               <Building2 className="w-4 h-4 text-slate-400" />
               {departmentName || 'General Staff'}
             </div>
             <div className="flex items-center gap-1.5 text-slate-500 font-medium text-base">
               <Briefcase className="w-4 h-4 text-slate-400" />
               {userData?.position || 'Employee'}
             </div>
          </div>
        </div>
        <div className="px-4 py-2 bg-green-50 text-green-600 rounded-full text-sm font-bold uppercase tracking-widest border border-green-100 flex items-center gap-2">
          <CheckCircle2 className="w-3 h-3" />
          Verified Account
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="text-blue-600" />
                Recent Attendance
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-1.5 px-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">From</span>
                    <input 
                      type="date" 
                      value={dateFilter.startDate}
                      onChange={(e) => setDateFilter(prev => ({ ...prev, startDate: e.target.value }))}
                      className="bg-transparent text-sm font-bold text-slate-700 focus:outline-none"
                    />
                  </div>
                  <div className="w-px h-4 bg-slate-200" />
                  <div className="flex items-center gap-1.5 px-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">To</span>
                    <input 
                      type="date" 
                      value={dateFilter.endDate}
                      onChange={(e) => setDateFilter(prev => ({ ...prev, endDate: e.target.value }))}
                      className="bg-transparent text-sm font-bold text-slate-700 focus:outline-none"
                    />
                  </div>
                  {(dateFilter.startDate || dateFilter.endDate) && (
                    <button 
                      onClick={() => setDateFilter({ startDate: '', endDate: '' })}
                      className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button className="text-base font-semibold text-blue-600 hover:underline hidden md:block">View Full Calendar</button>
              </div>
            </div>
            
            <div className="space-y-4">
              {attendance.length > 0 ? (
                attendance.map((record, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 transition-hover hover:border-blue-100 group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {record.timestamp ? format(new Date(record.timestamp), 'EEEE, MMM do') : 'Unknown Date'}
                        </p>
                        <p className="text-sm text-slate-500">
                          Check-in: {record.timestamp ? format(new Date(record.timestamp), 'hh:mm aa') : '--:--'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${record.type === 'OUT' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                        {record.type}
                      </span>
                      <p className="text-xs text-slate-400 mt-1 uppercase tracking-tight">{record.method} Mode</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-400 italic text-base">No recent attendance records found.</div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <ShieldCheck className="text-blue-400 w-5 h-5" />
                Security Status
              </h3>
              <div className="space-y-4">
                 <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Account Status</span>
                    <span className="text-xs font-black text-green-400 uppercase tracking-widest">Active</span>
                 </div>
                 <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Face ID</span>
                    <span className="text-xs font-black text-blue-400 uppercase tracking-widest">Verified</span>
                 </div>
              </div>
              <p className="text-slate-500 text-[10px] mt-6 font-mono leading-tight">
                Securely gated by Geofencing & Biometric Identity.
              </p>
            </div>
          </div>

          <div className="bg-blue-600 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden group">
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-2">Help Center</h3>
              <p className="text-blue-100 text-sm leading-relaxed font-sans mb-6">Need assistance with check-in or system access? Our HR team is online.</p>
              <button className="w-full py-3 bg-white text-blue-600 font-bold rounded-xl shadow-lg transition-transform active:scale-95 group-hover:bg-blue-50">
                Contact HR Desk
              </button>
            </div>
            <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-white/10 rounded-full transform group-hover:scale-110 transition-transform"></div>
          </div>
        </div>
      </div>
    </div>
  );
};
