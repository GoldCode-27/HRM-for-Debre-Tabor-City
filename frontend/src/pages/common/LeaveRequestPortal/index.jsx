import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  ChevronRight, 
  ChevronDown,
  User,
  Shield,
  Loader2,
  ChevronLeft,
  Grid,
  Calendar as CalendarViewIcon,
  Trash2,
  Clock,
  CheckCheck,
  AlertCircle,
  UserCheck,
  MessageSquare,
  History
} from 'lucide-react';
import { api } from '../../../services/api.js';
import { useAuth } from '../../../context/AuthContext.jsx';
import { cn } from '../../../utils/cn.js';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { 
  format, 
  differenceInDays, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths, 
  isWithinInterval,
  parseISO
} from 'date-fns';

const LeaveCalendar = ({ requests }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const getRequestsForDay = (day) => {
    return requests.filter(req => {
      const start = parseISO(req.startDate);
      const end = parseISO(req.endDate);
      // set hours to 0 to avoid comparison issues
      const checkDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
      const checkStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const checkEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate());
      
      return isWithinInterval(checkDay, { start: checkStart, end: checkEnd });
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
      <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
        <h3 className="text-2xl font-bold text-slate-900">
          {format(currentDate, 'MMMM yyyy')}
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={prevMonth}
            className="p-2 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          </button>
          <button 
            onClick={nextMonth}
            className="p-2 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200"
          >
            <ChevronRight className="w-5 h-5 text-slate-600" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-100">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 grid-rows-5 min-h-[600px]">
        {calendarDays.map((day, idx) => {
          const dayRequests = getRequestsForDay(day);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, new Date());

          return (
            <div 
              key={idx} 
              className={cn(
                "p-3 border-r border-b border-slate-50 flex flex-col gap-1 transition-colors group",
                !isCurrentMonth && "bg-slate-50/30",
                isToday && "bg-blue-50/20"
              )}
            >
              <span className={cn(
                "text-sm font-bold w-6 h-6 flex items-center justify-center rounded-lg mb-1",
                isToday ? "bg-blue-600 text-white" : isCurrentMonth ? "text-slate-600" : "text-slate-300"
              )}>
                {format(day, 'd')}
              </span>
              
              <div className="flex flex-col gap-1 overflow-y-auto max-h-[100px] scrollbar-hide">
                {dayRequests.map((req, ridx) => (
                  <div 
                    key={req._id}
                    className={cn(
                      "text-[9px] px-2 py-1 rounded-md font-bold truncate transition-all cursor-pointer hover:brightness-95",
                      req.status === 'APPROVED' ? "bg-green-100 text-green-700" :
                      req.status === 'PENDING' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                    )}
                    title={`${req.userId?.name}: ${req.type}`}
                  >
                    {req.userId?.name}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const LEAVE_TYPE_META = {
  VACATION:  { label: 'Vacation',  color: 'bg-blue-100 text-blue-700' },
  SICK:      { label: 'Sick',      color: 'bg-red-100 text-red-700' },
  PERSONAL:  { label: 'Personal',  color: 'bg-purple-100 text-purple-700' },
  MATERNITY: { label: 'Maternity', color: 'bg-pink-100 text-pink-700' },
  PATERNITY: { label: 'Paternity', color: 'bg-cyan-100 text-cyan-700' },
};

const STATUS_META = {
  PENDING:  { label: 'Pending',  Icon: Clock,      color: 'bg-amber-50 text-amber-600 border-amber-200' },
  APPROVED: { label: 'Approved', Icon: CheckCheck, color: 'bg-green-50 text-green-600 border-green-200' },
  REJECTED: { label: 'Rejected', Icon: XCircle,    color: 'bg-red-50 text-red-600 border-red-200' },
};

const LeaveHistoryTimeline = ({ requests, onCancel }) => {
  const [expanded, setExpanded] = useState(null);
  const sorted = [...requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (sorted.length === 0) {
    return (
      <div className="text-center py-14 bg-white rounded-2xl border border-slate-100 border-dashed">
        <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500 font-semibold">No leave requests yet.</p>
        <p className="text-slate-400 text-sm mt-1">Submit your first request using the button above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((req) => {
        const typeMeta = LEAVE_TYPE_META[req.type] || { label: req.type, color: 'bg-slate-100 text-slate-600' };
        const statusMeta = STATUS_META[req.status] || STATUS_META.PENDING;
        const StatusIcon = statusMeta.Icon;
        const days = differenceInDays(new Date(req.endDate), new Date(req.startDate)) + 1;
        const isOpen = expanded === req._id;

        return (
          <motion.div
            key={req._id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
          >
            {/* Main row — always visible */}
            <button
              onClick={() => setExpanded(isOpen ? null : req._id)}
              className="w-full text-left px-5 py-4 flex items-center gap-4"
            >
              {/* Timeline dot */}
              <div className={cn(
                'w-3 h-3 rounded-full shrink-0 ring-4',
                req.status === 'APPROVED' ? 'bg-green-500 ring-green-100' :
                req.status === 'REJECTED' ? 'bg-red-500 ring-red-100' :
                'bg-amber-400 ring-amber-100'
              )} />

              {/* Type badge */}
              <span className={cn('px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider shrink-0', typeMeta.color)}>
                {typeMeta.label}
              </span>

              {/* Dates */}
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 flex-1 min-w-0">
                <span className="shrink-0">{format(new Date(req.startDate), 'MMM d, yyyy')}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <span className="shrink-0">{format(new Date(req.endDate), 'MMM d, yyyy')}</span>
                <span className="text-slate-400 font-normal text-xs shrink-0">({days}d)</span>
              </div>

              {/* Status pill */}
              <span className={cn(
                'flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shrink-0',
                statusMeta.color
              )}>
                <StatusIcon className="w-3 h-3" />
                {statusMeta.label}
              </span>

              <ChevronDown className={cn('w-4 h-4 text-slate-400 shrink-0 transition-transform', isOpen && 'rotate-180')} />
            </button>

            {/* Expanded detail */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 pt-1 border-t border-slate-50 space-y-4">
                    {/* Reason */}
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reason</p>
                      <p className="text-sm text-slate-600 leading-relaxed">{req.reason}</p>
                    </div>

                    {/* Meta row */}
                    <div className="flex flex-wrap gap-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Submitted</p>
                        <p className="text-sm font-semibold text-slate-700">{format(new Date(req.createdAt), 'MMM d, yyyy')}</p>
                      </div>
                      {req.approverId && (
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                            {req.status === 'APPROVED' ? 'Approved by' : 'Reviewed by'}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                            <p className="text-sm font-semibold text-slate-700">{req.approverId?.name || '—'}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* HR comment */}
                    {req.comment && (
                      <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-100 flex gap-3">
                        <MessageSquare className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">HR Commentary</p>
                          <p className="text-sm text-slate-700 italic leading-relaxed">"{req.comment}"</p>
                        </div>
                      </div>
                    )}

                    {/* Cancel button for pending */}
                    {req.status === 'PENDING' && (
                      <button
                        onClick={() => onCancel(req._id)}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-xl transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Cancel Request
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
};

export const LeaveRequestPortal = () => {
  const { user, role } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useNotifications();
  const [showAddModal, setShowAddModal] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('GRID');
  const [displayLimit, setDisplayLimit] = useState(9);
  
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    type: 'VACATION',
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionPrompt, setActionPrompt] = useState({ show: false, requestId: null, status: null, comment: '' });

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await api.get('/leave-requests');
      setRequests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    setDisplayLimit(9);
  }, [filter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.type) {
      showToast('Please select a leave type', 'error');
      return;
    }

    if (!formData.startDate || !formData.endDate) {
      showToast('Please select both start and end dates', 'error');
      return;
    }

    const start = parseISO(formData.startDate);
    const end = parseISO(formData.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (end < start) {
      showToast('End date cannot be before start date', 'error');
      return;
    }

    if (start < today) {
      showToast('Leave requests cannot be scheduled in the past', 'error');
      return;
    }

    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(today.getFullYear() + 1);

    if (start > oneYearFromNow || end > oneYearFromNow) {
      showToast('Leave requests cannot be scheduled more than a year in advance', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/leave-requests', formData);
      showToast('Leave request submitted successfully!', 'success');
      setShowAddModal(false);
      setFormData({ startDate: '', endDate: '', type: 'VACATION', reason: '' });
      fetchRequests();
    } catch (err) {
      console.error(err);
      showToast('Failed to submit request: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status, comment) => {
    try {
      await api.patch(`/leave-requests/${id}`, { status, comment });
      showToast(`Request ${status.toLowerCase()} successfully`, 'success');
      fetchRequests();
    } catch (err) {
      console.error(err);
      showToast('Failed to update status', 'error');
    }
  };

  const cancelRequest = async (id) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;

    try {
      await api.delete(`/leave-requests/${id}`);
      showToast('Leave request cancelled successfully', 'success');
      fetchRequests();
    } catch (err) {
      console.error(err);
      showToast('Failed to cancel request: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const filteredRequests = requests.filter(r => filter === 'ALL' || r.status === filter);
  const displayedRequests = filteredRequests.slice(0, displayLimit);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-slate-400 font-medium">Loading leave ledger...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
             <CalendarIcon className="w-8 h-8 text-blue-600" />
             Leave Management
          </h2>
          <p className="text-slate-500 mt-1 font-sans">
            {role === 'EMPLOYEE' ? 'Plan and track your time off' : 'Review and manage staff leave applications'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {role !== 'EMPLOYEE' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl mr-2">
              <button 
                onClick={() => setViewMode('GRID')}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === 'GRID' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                )}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setViewMode('CALENDAR')}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === 'CALENDAR' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                )}
              >
                <CalendarViewIcon className="w-5 h-5" />
              </button>
            </div>
          )}
          {role === 'EMPLOYEE' && (
            <button 
              onClick={() => setShowAddModal(true)}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all active:scale-95"
            >
              <Plus className="w-5 h-5" />
              Request Leave
            </button>
          )}
        </div>
      </div>

      <div className="relative inline-flex items-center">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="appearance-none bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-xl px-5 py-3 pr-12 outline-none focus:ring-2 focus:ring-blue-500 hover:border-slate-300 transition-all cursor-pointer shadow-sm uppercase tracking-wider min-w-[160px]"
        >
          <option value="ALL">All Requests</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <div className="pointer-events-none absolute right-4 text-slate-400">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {viewMode === 'CALENDAR' && role !== 'EMPLOYEE' ? (
        <LeaveCalendar requests={filteredRequests} />
      ) : role === 'EMPLOYEE' ? (
        /* ── Employee view: history timeline ── */
        <div className="space-y-6">
          {/* Summary pills */}
          <div className="flex flex-wrap gap-3">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map(f => {
              const count = f === 'ALL' ? requests.length : requests.filter(r => r.status === f).length;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all",
                    filter === f
                      ? f === 'APPROVED' ? 'bg-green-600 text-white border-green-600'
                        : f === 'REJECTED' ? 'bg-red-600 text-white border-red-600'
                        : f === 'PENDING' ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                  )}
                >
                  {f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()} ({count})
                </button>
              );
            })}
          </div>

          <LeaveHistoryTimeline requests={filteredRequests} onCancel={cancelRequest} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {displayedRequests.map((req) => (
                <motion.div
                key={req._id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col"
              >
                <div className="p-5 border-b border-slate-50 flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{req.userId?.name || 'Unknown'}</h3>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{req.type}</p>
                    </div>
                  </div>
                  <span className={cn(
                    "px-2 py-1 text-xs font-black rounded uppercase tracking-tighter",
                    req.status === 'PENDING' ? "bg-amber-50 text-amber-600" :
                    req.status === 'APPROVED' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                  )}>
                    {req.status}
                  </span>
                </div>
                
                <div className="p-5 flex-1 space-y-4">
                  <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="text-center">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1">From</p>
                      <p className="text-sm font-bold text-slate-700">{format(new Date(req.startDate), 'MMM d')}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                    <div className="text-center">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1">To</p>
                      <p className="text-sm font-bold text-slate-700">{format(new Date(req.endDate), 'MMM d')}</p>
                    </div>
                    <div className="h-8 w-px bg-slate-200" />
                    <div className="text-center">
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1">Days</p>
                      <p className="text-sm font-bold text-blue-600">{differenceInDays(new Date(req.endDate), new Date(req.startDate)) + 1}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Reason</p>
                    <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">{req.reason}</p>
                  </div>
                  
                  {req.comment && (
                    <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50 relative overflow-hidden group/comment">
                      <div className="absolute top-0 right-0 p-2 opacity-5">
                        <Shield className="w-12 h-12 text-blue-600" />
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">HR Decision Commentary</p>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed font-medium italic">
                        "{req.comment}"
                      </p>
                    </div>
                  )}
                </div>

                {role !== 'EMPLOYEE' && req.status === 'PENDING' && (
                  <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setActionPrompt({ show: true, requestId: req._id, status: 'REJECTED', comment: '' })}
                        className="py-2.5 px-4 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all flex items-center justify-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                      <button 
                        onClick={() => setActionPrompt({ show: true, requestId: req._id, status: 'APPROVED', comment: '' })}
                        className="py-2.5 px-4 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve
                      </button>
                    </div>
                  </div>
                )}

                {role === 'EMPLOYEE' && req.status === 'PENDING' && req.userId?._id === user?._id && (
                  <div className="p-4 bg-slate-50 border-t border-slate-100">
                    <button 
                      onClick={() => cancelRequest(req._id)}
                      className="w-full py-2.5 px-4 bg-white border border-red-200 text-red-600 font-bold rounded-xl text-sm hover:bg-red-50 hover:border-red-300 transition-all flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Cancel Request
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredRequests.length > displayLimit && (
          <div className="flex justify-center pt-4">
            <button
              onClick={() => setDisplayLimit(prev => prev + 9)}
              className="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
            >
              Load More Requests
            </button>
          </div>
        )}

        {filteredRequests.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 border-dashed">
            <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No leave requests found.</p>
          </div>
        )}
      </div>
      )}

      <AnimatePresence>
        {actionPrompt.show && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActionPrompt({ ...actionPrompt, show: false })}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
                   {actionPrompt.status === 'APPROVED' ? <CheckCircle2 className="w-6 h-6 text-green-600" /> : <XCircle className="w-6 h-6 text-red-600" />}
                   {actionPrompt.status === 'APPROVED' ? 'Approve Leave Request' : 'Reject Leave Request'}
                </h3>
              </div>
              <div className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Optional Comment</label>
                  <textarea 
                    rows={3}
                    placeholder="Explain your decision to the employee..."
                    value={actionPrompt.comment}
                    onChange={(e) => setActionPrompt({...actionPrompt, comment: e.target.value})}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-base font-medium resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => setActionPrompt({ ...actionPrompt, show: false })}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      updateStatus(actionPrompt.requestId, actionPrompt.status, actionPrompt.comment);
                      setActionPrompt({ show: false, requestId: null, status: null, comment: '' });
                    }}
                    className={cn(
                      "flex-1 py-4 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2",
                      actionPrompt.status === 'APPROVED' ? 'bg-green-600 hover:bg-green-700 shadow-lg shadow-green-500/20' : 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/20'
                    )}
                  >
                    Confirm {actionPrompt.status === 'APPROVED' ? 'Approval' : 'Rejection'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50">
                <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                   <Plus className="w-6 h-6 text-blue-600" />
                   New Leave Request
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Start Date</label>
                    <input 
                      type="date"
                      required
                      value={formData.startDate}
                      onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-base font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">End Date</label>
                    <input 
                      type="date"
                      required
                      value={formData.endDate}
                      onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-base font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Leave Type</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-base font-bold"
                  >
                    <option value="VACATION">Vacation Leave</option>
                    <option value="SICK">Sick Leave</option>
                    <option value="PERSONAL">Personal Leave</option>
                    <option value="MATERNITY">Maternity Leave</option>
                    <option value="PATERNITY">Paternity Leave</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Reason for Absence</label>
                  <textarea 
                    rows={4}
                    required
                    placeholder="Provide details about your leave request..."
                    value={formData.reason}
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-base font-medium resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    disabled={submitting}
                    className="flex-1 py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit Request'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
