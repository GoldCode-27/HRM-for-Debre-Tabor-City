import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, AlertCircle, CheckCircle, Clock, Shield } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { format } from 'date-fns';
import { cn } from '../../../utils/cn.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { motion } from 'motion/react';

export const GrievanceManagement = () => {
  const { user, role } = useAuth();
  const [grievances, setGrievances] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [selectedGrievance, setSelectedGrievance] = useState(null);
  const { showToast } = useNotifications();

  const fetchGrievances = async () => {
    try {
      const data = await api.get('/grievances');
      setGrievances(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGrievances();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.patch(`/grievances/${id}`, { status });
      await fetchGrievances();
      setSelectedGrievance(null);
      showToast(`Grievance marked as ${status.toLowerCase()}`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to update grievance', 'error');
    }
  };

  const filteredGrievances = grievances.filter(g => {
    if (filter === 'ALL') return true;
    return g.status === filter;
  });

  const stats = {
    total: grievances.length,
    pending: grievances.filter(g => g.status === 'PENDING').length,
    inProgress: grievances.filter(g => g.status === 'IN-PROGRESS').length,
    resolved: grievances.filter(g => g.status === 'RESOLVED').length,
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900">Grievance Management</h2>
        <p className="text-slate-500 text-base mt-1">Review and resolve employee grievances</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Grievances', value: stats.total, icon: MessageSquareQuote, color: 'blue' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'amber' },
          { label: 'In Progress', value: stats.inProgress, icon: AlertCircle, color: 'purple' },
          { label: 'Resolved', value: stats.resolved, icon: CheckCircle, color: 'green' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 bg-${stat.color}-50 text-${stat.color}-600 rounded-xl flex items-center justify-center`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500 uppercase">{stat.label}</p>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['ALL', 'PENDING', 'IN-PROGRESS', 'RESOLVED'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-2 rounded-xl text-base font-bold transition-all",
              filter === f
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-slate-600 border border-slate-200 hover:border-blue-300"
            )}
          >
            {f.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Grievances List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="bg-white p-12 rounded-2xl text-center text-slate-400">Loading grievances...</div>
          ) : filteredGrievances.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl text-center text-slate-400">No grievances found</div>
          ) : (
            filteredGrievances.map((grievance) => (
              <motion.div
                key={grievance._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "bg-white p-6 rounded-2xl border-2 transition-all cursor-pointer",
                  selectedGrievance?._id === grievance._id
                    ? "border-blue-500 shadow-lg"
                    : "border-slate-100 hover:border-slate-200"
                )}
                onClick={() => setSelectedGrievance(grievance)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {grievance.isAnonymous ? (
                      <div className="flex items-center gap-2 text-slate-500">
                        <Shield className="w-4 h-4" />
                        <span className="text-base font-medium">Anonymous</span>
                      </div>
                    ) : (
                      <div>
                        <p className="font-bold text-slate-900">{grievance.userId?.name || 'Unknown'}</p>
                        <p className="text-sm text-slate-500">{grievance.userId?.employeeId}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "px-2 py-1 rounded text-sm font-bold uppercase",
                      grievance.urgency === 'HIGH' && "bg-red-100 text-red-700",
                      grievance.urgency === 'MEDIUM' && "bg-amber-100 text-amber-700",
                      grievance.urgency === 'LOW' && "bg-slate-100 text-slate-700"
                    )}>
                      {grievance.urgency}
                    </span>
                    <span className={cn(
                      "px-3 py-1 rounded-full text-sm font-bold uppercase",
                      grievance.status === 'PENDING' && "bg-amber-100 text-amber-700",
                      grievance.status === 'IN-PROGRESS' && "bg-purple-100 text-purple-700",
                      grievance.status === 'RESOLVED' && "bg-green-100 text-green-700"
                    )}>
                      {grievance.status.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 text-sm font-bold rounded">
                    {grievance.category?.replace('_', ' ')}
                  </span>
                </div>

                {grievance.subject && (
                  <h4 className="font-bold text-slate-900 mb-2">{grievance.subject}</h4>
                )}
                <p className="text-slate-700 text-base mb-4 line-clamp-2">{grievance.message}</p>

                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Submitted {format(new Date(grievance.createdAt), 'MMM d, yyyy h:mm a')}</span>
                  <span>Click to view details</span>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-1">
          {selectedGrievance ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm sticky top-6">
              <h3 className="text-xl font-bold text-slate-900 mb-4">Grievance Details</h3>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-bold text-slate-500 uppercase">Submitted By</label>
                  <p className="text-base font-medium text-slate-900 mt-1">
                    {selectedGrievance.isAnonymous ? (
                      <span className="flex items-center gap-2 text-slate-500">
                        <Shield className="w-4 h-4" />
                        Anonymous Employee
                      </span>
                    ) : (
                      selectedGrievance.userId?.name || 'Unknown'
                    )}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-500 uppercase">Category</label>
                  <p className="text-base font-medium text-slate-900 mt-1">
                    {selectedGrievance.category?.replace('_', ' ')}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-500 uppercase">Priority</label>
                  <p className="text-base font-medium text-slate-900 mt-1">{selectedGrievance.urgency}</p>
                </div>

                {selectedGrievance.subject && (
                  <div>
                    <label className="text-sm font-bold text-slate-500 uppercase">Subject</label>
                    <p className="text-base font-bold text-slate-900 mt-1">{selectedGrievance.subject}</p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-bold text-slate-500 uppercase">Message</label>
                  <p className="text-base text-slate-700 mt-2 leading-relaxed">{selectedGrievance.message}</p>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-500 uppercase">Submitted</label>
                  <p className="text-base text-slate-700 mt-1">
                    {format(new Date(selectedGrievance.createdAt), 'MMMM d, yyyy h:mm a')}
                  </p>
                </div>

                {selectedGrievance.status !== 'RESOLVED' && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <label className="text-sm font-bold text-slate-500 uppercase">Actions</label>
                    {selectedGrievance.status === 'PENDING' && (
                      <button
                        onClick={() => handleUpdateStatus(selectedGrievance._id, 'IN-PROGRESS')}
                        className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-colors"
                      >
                        Mark as In Progress
                      </button>
                    )}
                    <button
                      onClick={() => handleUpdateStatus(selectedGrievance._id, 'RESOLVED')}
                      className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-colors"
                    >
                      Mark as Resolved
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 p-12 rounded-2xl text-center text-slate-400 border-2 border-dashed border-slate-200">
              <MessageSquareQuote className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p className="text-base">Select a grievance to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
