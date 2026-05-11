import React, { useState, useEffect } from 'react';
import { Activity, Shield, ShieldAlert, Clock, Loader2, Eye, Trash2, X, AlertTriangle, CheckSquare, Square } from 'lucide-react';
import { api } from '../../../services/api.js';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../../../utils/cn.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';

export const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const { showToast } = useNotifications();

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const data = await api.get('/audit-logs');
      setLogs(data);
      setSelectedIds([]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const deleteLog = async (id) => {
    try {
      await api.delete(`/audit-logs/${id}`);
      setLogs(logs.filter(l => l._id !== id));
      setShowDeleteConfirm(null);
      setSelectedIds(prev => prev.filter(item => item !== id));
      showToast('Log entry removed successfully', 'success');
    } catch (err) {
      showToast('Failed to delete log entry: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const bulkDelete = async () => {
    try {
      await api.post('/audit-logs/bulk-delete', { ids: selectedIds });
      setLogs(logs.filter(l => !selectedIds.includes(l._id)));
      showToast(`${selectedIds.length} entries removed successfully`, 'success');
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
    } catch (err) {
      showToast('Bulk deletion failed: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === logs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(logs.map(l => l._id));
    }
  };

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'CREATE_DEPARTMENT': return 'text-green-600 bg-green-50 border-green-100';
      case 'DELETE_DEPARTMENT': return 'text-red-600 bg-red-50 border-red-100';
      case 'UPDATE_USER': return 'text-blue-600 bg-blue-50 border-blue-100';
      case 'UPDATE_DEPARTMENT': return 'text-amber-600 bg-amber-50 border-amber-100';
      default: return 'text-slate-600 bg-slate-50 border-slate-100';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-slate-400 font-medium">Fetching secure audit trail...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
             <Activity className="w-8 h-8 text-blue-600" />
             Administrative Audit Trail
          </h2>
          <p className="text-slate-500 mt-1 font-sans">Complete record of all administrative changes and security events</p>
        </div>
        <div className="flex items-center gap-3">
          <AnimatePresence>
            {selectedIds.length > 0 && (
              <motion.button 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onClick={() => setShowBulkDeleteConfirm(true)}
                className="px-4 py-2 bg-red-50 text-red-600 font-bold rounded-xl border border-red-100 hover:bg-red-100 transition-all flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Selected ({selectedIds.length})
              </motion.button>
            )}
          </AnimatePresence>
          <button 
            onClick={fetchLogs}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center gap-2"
          >
            <Activity className="w-4 h-4" />
            Refresh Logs
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
             <Shield className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Events</p>
            <p className="text-3xl font-bold text-slate-900">{logs.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
             <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Last Activity</p>
            <p className="text-base font-bold text-slate-900">{logs.length > 0 ? format(new Date(logs[0].timestamp), 'MMM d, HH:mm') : 'None'}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 text-slate-400 italic text-sm leading-snug">
           Select multiple logs to perform bulk cleanup actions. Use with caution.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 w-10">
                <button 
                  onClick={toggleSelectAll}
                  className="text-slate-400 hover:text-blue-600 transition-colors"
                >
                  {selectedIds.length === logs.length && logs.length > 0 ? <CheckSquare className="w-5 h-5 text-blue-600" /> : <Square className="w-5 h-5" />}
                </button>
              </th>
              <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Timestamp</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Administrator</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Action</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Target</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Details</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {logs.length > 0 ? logs.map((log) => (
              <motion.tr 
                key={log._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={cn(
                  "hover:bg-slate-50/50 transition-colors group",
                  selectedIds.includes(log._id) && "bg-blue-50/30"
                )}
              >
                <td className="px-6 py-5">
                   <button 
                    onClick={() => toggleSelect(log._id)}
                    className="text-slate-300 hover:text-blue-600 transition-colors"
                  >
                    {selectedIds.includes(log._id) ? <CheckSquare className="w-5 h-5 text-blue-600" /> : <Square className="w-5 h-5" />}
                  </button>
                </td>
                <td className="px-4 py-5">
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-[11px]">
                     <Clock className="w-3 h-3" />
                     {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                      {log.adminId?.name?.[0] || 'A'}
                    </div>
                    <div className="max-w-[150px]">
                      <p className="text-sm font-bold text-slate-900 truncate">{log.adminId?.name || 'Unknown'}</p>
                      <p className="text-[10px] text-slate-400 truncate">{log.adminId?.email || 'N/A'}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <span className={`px-2 py-1 border text-[10px] font-bold rounded-lg uppercase tracking-wider ${getActionColor(log.action)}`}>
                    {log.action.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-6 py-5">
                   <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <span className="text-[10px] text-slate-300 font-bold uppercase">{log.targetType}:</span>
                      <span className="font-mono text-xs">{log.targetId ? log.targetId.slice(-8) : 'Global'}</span>
                   </div>
                </td>
                <td className="px-6 py-5 text-sm text-slate-500 max-w-[200px] truncate">
                  {log.details}
                </td>
                <td className="px-6 py-5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={() => setSelectedLog(log)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setShowDeleteConfirm(log._id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      title="Remove Entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </motion.tr>
            )) : (
              <tr>
                <td colSpan={7} className="py-20 text-center">
                  <div className="flex flex-col items-center gap-4 text-slate-300">
                    <ShieldAlert className="w-12 h-12" />
                    <p className="font-bold uppercase tracking-widest text-[11px]">No logged events detected</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Log Detail Modal */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-600 rounded-xl text-white">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Event Details</h3>
                </div>
                <button 
                  onClick={() => setSelectedLog(null)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Timestamp</p>
                    <p className="text-sm font-bold text-slate-700">{format(new Date(selectedLog.timestamp), 'PPP p')}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Action Performed</p>
                    <span className={cn("inline-block px-2 py-0.5 border text-[10px] font-black rounded-md uppercase tracking-wider", getActionColor(selectedLog.action))}>
                      {selectedLog.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-600 font-bold">
                        {selectedLog.adminId?.name?.[0] || 'A'}
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Administrator</p>
                        <p className="text-sm font-bold text-slate-900">{selectedLog.adminId?.name || 'Unknown'}</p>
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Type</p>
                        <p className="text-sm font-bold text-slate-700">{selectedLog.targetType}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target ID</p>
                        <p className="text-xs font-mono text-slate-500">{selectedLog.targetId || 'N/A'}</p>
                      </div>
                   </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Action Details</p>
                  <p className="text-sm text-slate-600 leading-relaxed p-4 bg-slate-50 rounded-2xl border border-slate-100 min-h-[100px]">
                    {selectedLog.details}
                  </p>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setSelectedLog(null)}
                  className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-100 transition-all"
                >
                  Close View
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Delete Log Entry?</h3>
              <p className="text-slate-500 mb-8">
                This action will permanently remove this entry from the audit trail.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setShowDeleteConfirm(null)}
                  className="py-3 px-4 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => deleteLog(showDeleteConfirm)}
                  className="py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-500/20"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Confirmation Modal */}
      <AnimatePresence>
        {showBulkDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Bulk Delete?</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to delete <strong>{selectedIds.length}</strong> selected audit log entries? This action cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setShowBulkDeleteConfirm(false)}
                  className="py-3 px-4 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={bulkDelete}
                  className="py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-500/20"
                >
                  Delete Selected
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
