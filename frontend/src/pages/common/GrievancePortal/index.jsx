import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, Shield, Send, CheckCircle2, History, AlertCircle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { cn } from '../../../utils/cn.js';
import { format } from 'date-fns';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { motion, AnimatePresence } from 'motion/react';

export const GrievancePortal = () => {
  const { user, role } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('WORK_CONDITION');
  const [urgency, setUrgency] = useState('MEDIUM');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [grievances, setGrievances] = useState([]);
  const { showToast } = useNotifications();

  const fetchGrievances = async () => {
    if (!user) return;
    
    try {
      const data = await api.get('/grievances');
      setGrievances(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchGrievances();
  }, [user, role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await api.post('/grievances', {
        subject,
        message,
        category,
        urgency,
        isAnonymous
      });
      showToast('Grievance logged successfully', 'success');
      setSubmitted(true);
      setSubject('');
      setMessage('');
      fetchGrievances();
    } catch (err) {
      console.error('Grievance submission error:', err);
      showToast('Failed to submit grievance: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="bg-white p-10 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <MessageSquareQuote className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Grievance Desk</h2>
              <p className="text-slate-500 text-sm font-medium uppercase tracking-widest leading-loose">Debre Tabor City Admin Confidential</p>
            </div>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200 group cursor-pointer" onClick={() => setIsAnonymous(!isAnonymous)}>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                    isAnonymous ? "bg-slate-900 text-white shadow-lg" : "bg-white text-slate-400"
                  )}>
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <label className="text-base font-bold text-slate-800 cursor-pointer">Anonymous Mode</label>
                    <p className="text-xs text-slate-500">Identity will be stripped before processing</p>
                  </div>
                </div>
                <div className={cn(
                  "w-12 h-6 rounded-full relative transition-colors duration-300",
                  isAnonymous ? "bg-blue-600" : "bg-slate-300"
                )}>
                  <div className={cn(
                    "absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300",
                    isAnonymous ? "left-7" : "left-1"
                  )} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase tracking-widest mb-2">Subject (Optional)</label>
                <input 
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your concern..."
                  className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase tracking-widest mb-2">Category</label>
                <select 
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="WORK_CONDITION">Work Conditions</option>
                  <option value="HARASSMENT">Harassment/Safety</option>
                  <option value="TECHNICAL">Technical Dispute</option>
                  <option value="OTHER">Other Management Matter</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase tracking-widest mb-2">Detailed Message</label>
                <textarea 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  placeholder="Describe your concern in detail..."
                  className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                  required
                />
              </div>

              <div className="flex gap-4">
                {['LOW', 'MEDIUM', 'HIGH'].map((u) => (
                  <button
                    type="button"
                    key={u}
                    onClick={() => setUrgency(u)}
                    className={cn(
                      "flex-1 py-3 px-2 rounded-xl text-xs font-bold tracking-widest transition-all border",
                      urgency === u 
                        ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-300" 
                        : "bg-white text-slate-400 border-slate-200 hover:border-slate-400"
                    )}
                  >
                    {u} PRIORITY
                  </button>
                ))}
              </div>

              <button
                disabled={submitting}
                className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-xl shadow-blue-900/20 flex items-center justify-center gap-3 transition-transform active:scale-95 disabled:bg-slate-200"
              >
                {submitting ? 'Encrypting & Sending...' : 'Submit Grievance'}
                {!submitting && <Send className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-12 text-center">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-3xl font-bold text-slate-900 mb-2">Message Sent</h3>
              <p className="text-slate-500 mb-8 font-sans">Your feedback has been logged {isAnonymous ? 'anonymously' : 'as ' + user?.name}. HR will review this shortly.</p>
              <button 
                onClick={() => setSubmitted(false)}
                className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl"
              >
                Submit New Concern
              </button>
            </motion.div>
          )}
        </div>

        <div className="space-y-8">
          <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <History className="text-blue-400 w-5 h-5" />
                Submission Archive
              </h3>
              
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {grievances.length > 0 ? (
                  grievances.map((g, i) => (
                    <div key={i} className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700 transition-all hover:bg-slate-800">
                      <div className="flex items-center justify-between mb-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest",
                          g.urgency === 'HIGH' ? "bg-red-500/20 text-red-400" : "bg-slate-700 text-slate-400"
                        )}>
                          {g.urgency} Priority
                        </span>
                        <span className="text-[9px] text-slate-500 font-medium">{format(new Date(g.createdAt), 'MMM d, h:mm a')}</span>
                      </div>
                      {g.subject && (
                        <h4 className="text-sm font-bold text-white mb-2">{g.subject}</h4>
                      )}
                      <p className="text-base font-medium text-slate-200 mb-4 line-clamp-2">{g.message}</p>
                      
                      <div className="flex items-center justify-between">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                          g.status === 'RESOLVED' ? "bg-green-500/10 text-green-400" : "bg-amber-500/10 text-amber-500"
                        )}>
                          {g.status.replace('_', ' ')}
                        </span>
                        {g.isAnonymous && <Shield className="w-3 h-3 text-slate-600" />}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-12 border border-slate-800 border-dashed rounded-3xl text-center">
                    <AlertCircle className="w-8 h-8 text-slate-700 mx-auto mb-4" />
                    <p className="text-sm text-slate-600 font-medium">No recorded grievances found.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
