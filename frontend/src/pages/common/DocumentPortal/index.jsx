import React, { useState, useEffect } from 'react';
import { 
  FileUp, 
  CheckCircle2, 
  Clock, 
  Download,
  AlertCircle,
  FileText,
  Trash2,
  Eye,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { api } from '../../../services/api.js';
import { useDropzone } from 'react-dropzone';
import { format } from 'date-fns';
import { cn } from '../../../utils/cn.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { motion, AnimatePresence } from 'motion/react';

export const DocumentPortal = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useNotifications();

  const fetchDocuments = async () => {
    try {
      setLoading(true);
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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxSize: 10485760, // 10MB
    onDrop: async (acceptedFiles) => {
      setUploading(true);
      try {
        for (const file of acceptedFiles) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('title', file.name);
          formData.append('category', 'PENDING_VERIFICATION');

          const token = localStorage.getItem('token');
          const response = await fetch('/api/documents', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            },
            body: formData
          });

          if (!response.ok) {
            const err = await response.json();
            throw new Error(err.message || 'Upload failed');
          }
        }
        showToast('Document(s) uploaded successfully', 'success');
        fetchDocuments();
      } catch (err) {
        showToast('Upload failed: ' + err.message, 'error');
      } finally {
        setUploading(false);
      }
    }
  });

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this document?')) return;
    try {
      await api.delete(`/documents/${id}`);
      showToast('Document removed', 'success');
      fetchDocuments();
    } catch (err) {
      showToast('Failed to delete: ' + err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-4">
        <Clock className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-slate-400 font-medium">Accessing your secure cabinet...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
             <ShieldCheck className="w-8 h-8 text-blue-600" />
             Personal Document Cabinet
          </h2>
          <p className="text-slate-500 mt-1 font-sans">Securely store and manage your official credentials and contracts</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-2xl sticky top-8">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <FileUp className="text-blue-400 w-5 h-5" />
              Upload New File
            </h3>
            <p className="text-slate-400 text-sm mb-8 leading-relaxed">
              Drag and drop your certificates, ID cards, or signed contracts here. HR will verify them shortly.
            </p>
            
            <div 
              {...getRootProps()} 
              className={cn(
                "border-2 border-dashed rounded-3xl p-10 text-center transition-all cursor-pointer relative overflow-hidden",
                isDragActive ? "border-blue-400 bg-blue-500/10" : "border-slate-700 hover:border-slate-600 bg-slate-800/30",
                uploading && "opacity-50 pointer-events-none"
              )}
            >
              <input {...getInputProps()} />
              {uploading ? (
                <div className="space-y-4">
                  <Clock className="w-12 h-12 text-blue-400 mx-auto animate-spin" />
                  <p className="text-xs font-black uppercase tracking-widest text-blue-400">Encrypting...</p>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-slate-700">
                    <FileText className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-sm font-bold uppercase tracking-widest leading-relaxed mb-2">
                    {isDragActive ? 'Release to Upload' : 'Select or Drop PDF'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Max Size: 10MB</p>
                </>
              )}
            </div>

            <div className="mt-8 p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
              <div className="flex items-center gap-3 text-xs text-slate-400 leading-snug font-sans">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                Supported: PDF, PNG, JPG, DOCX. Ensure files are legible.
              </div>
            </div>
          </div>
        </div>

        {/* History List */}
        <div className="lg:col-span-2 space-y-4">
           <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-slate-800">Your Documents</h3>
              <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs font-bold rounded-full border border-slate-200">
                {documents.length} Total Files
              </span>
           </div>

           {documents.length > 0 ? (
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {documents.map((doc) => (
                 <motion.div 
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={doc._id} 
                    className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group"
                 >
                    <div className="flex items-start justify-between mb-4">
                       <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                          <FileText className="w-6 h-6" />
                       </div>
                       <div className="flex items-center gap-1">
                          <a 
                            href={doc.fileUrl} 
                            target="_blank" 
                            rel="noreferrer"
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          >
                            <Eye className="w-4 h-4" />
                          </a>
                          <button 
                            onClick={() => handleDelete(doc._id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>

                    <h4 className="font-bold text-slate-900 truncate mb-1" title={doc.title}>{doc.title}</h4>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                      {doc.category.replace(/_/g, ' ')} • {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                    </p>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                       <span className={cn(
                         "text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md",
                         doc.status === 'APPROVED' ? "bg-green-50 text-green-600" :
                         doc.status === 'REJECTED' ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                       )}>
                         {doc.status}
                       </span>
                       <span className="text-[9px] font-bold text-slate-400">
                         {format(new Date(doc.uploadedAt), 'MMM d, yyyy')}
                       </span>
                    </div>
                    
                    {doc.notes && (
                       <div className="mt-3 p-2 bg-slate-50 rounded-lg text-[10px] text-slate-500 italic border-l-2 border-slate-200">
                          "{doc.notes}"
                       </div>
                    )}
                 </motion.div>
               ))}
             </div>
           ) : (
             <div className="py-20 bg-white border-2 border-dashed border-slate-100 rounded-[3rem] text-center flex flex-col items-center justify-center gap-4">
               <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                  <FileText className="w-8 h-8" />
               </div>
               <div className="space-y-1">
                 <p className="text-slate-800 font-bold">No documents in your cabinet</p>
                 <p className="text-slate-400 text-sm">Upload files on the left to get started.</p>
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};
