import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle, XCircle, Clock, Download, Trash2, Eye } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { format } from 'date-fns';
import { cn } from '../../../utils/cn.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { motion } from 'motion/react';

export const DocumentManagement = () => {
  const { user, role } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const { showToast } = useNotifications();

  const fetchDocuments = async () => {
    try {
      const data = await api.get('/documents');
      setDocuments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleApprove = async (id) => {
    try {
      await api.patch(`/documents/${id}`, {
        status: 'APPROVED',
        notes: 'Document verified and approved'
      });
      await fetchDocuments();
      showToast('Document approved successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to approve document', 'error');
    }
  };

  const handleReject = async (id) => {
    const notes = prompt('Reason for rejection:');
    if (!notes) return;

    try {
      await api.patch(`/documents/${id}`, {
        status: 'REJECTED',
        notes
      });
      await fetchDocuments();
      showToast('Document rejected', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to reject document', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await api.delete(`/documents/${id}`);
      await fetchDocuments();
      showToast('Document deleted', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to delete document', 'error');
    }
  };

  const filteredDocs = documents.filter(doc => {
    if (filter === 'ALL') return true;
    return doc.status === filter;
  });

  const stats = {
    total: documents.length,
    pending: documents.filter(d => d.status === 'PENDING').length,
    approved: documents.filter(d => d.status === 'APPROVED').length,
    rejected: documents.filter(d => d.status === 'REJECTED').length,
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900">Document Verification</h2>
        <p className="text-slate-500 text-base mt-1">Review and approve employee documents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Documents', value: stats.total, icon: FileText, color: 'blue' },
          { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'amber' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle, color: 'green' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'red' },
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
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((f) => (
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
            {f}
          </button>
        ))}
      </div>

      {/* Documents List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading documents...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">No documents found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Employee</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Document</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Uploaded</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredDocs.map((doc) => (
                  <motion.tr
                    key={doc._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-slate-900">{doc.userId?.name || 'Unknown'}</p>
                        <p className="text-sm text-slate-500">{doc.userId?.employeeId}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="text-base font-medium text-slate-700">{doc.title}</span>
                      </div>
                      <p className="text-sm text-slate-400 mt-1">{(doc.fileSize / 1024).toFixed(1)} KB</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 text-sm font-bold rounded">
                        {doc.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-base text-slate-500">
                      {format(new Date(doc.uploadedAt), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-sm font-bold uppercase",
                        doc.status === 'PENDING' && "bg-amber-100 text-amber-700",
                        doc.status === 'APPROVED' && "bg-green-100 text-green-700",
                        doc.status === 'REJECTED' && "bg-red-100 text-red-700"
                      )}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                        {doc.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleApprove(doc._id)}
                              className="p-2 hover:bg-green-50 text-green-600 rounded-lg transition-colors"
                              title="Approve"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReject(doc._id)}
                              className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(doc._id)}
                          className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
