import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  Search, 
  Users, 
  Shield, 
  Archive, 
  Trash2, 
  Edit3
} from 'lucide-react';
import { api } from '../../../services/api.js';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../../utils/cn.js';

export const AdminDepartments = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  
  const [formData, setFormData] = useState({ name: '', managerId: '' });
  const [users, setUsers] = useState([]);
  const [deptCounts, setDeptCounts] = useState({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [depts, allUsers] = await Promise.all([
        api.get('/departments'),
        api.get('/users')
      ]);

      setDepartments(depts);
      setUsers(allUsers.filter((u) => ['ADMIN', 'HR'].includes(u.role)));
      
      const counts = {};
      allUsers.forEach((u) => {
        if (u.departmentId) {
          counts[u.departmentId] = (counts[u.departmentId] || 0) + 1;
        }
      });
      setDeptCounts(counts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingDept) {
        await api.patch(`/departments/${editingDept._id}`, formData);
      } else {
        await api.post('/departments', {
          ...formData,
          code: formData.name.toUpperCase().replace(/\s+/g, '_') + '_' + Math.floor(Math.random()*1000)
        });
      }
      setShowAddModal(false);
      setEditingDept(null);
      setFormData({ name: '', managerId: '' });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStatus = async (dept) => {
    try {
      await api.patch(`/departments/${dept._id}`, {
        status: dept.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteDepartment = async (id) => {
    if (window.confirm('Delete this department? Employees will be unassigned.')) {
      try {
        await api.delete(`/departments/${id}`);
        fetchData();
      } catch (err) {
        console.error("Error deleting department:", err);
      }
    }
  };

  const filteredDepts = departments.filter(d => 
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="text-blue-600" />
            Department Management
          </h1>
          <p className="text-slate-500 text-base mt-1">Organize administrative units and set leadership</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all self-start"
        >
          <Plus className="w-5 h-5" />
          Create Unit
        </button>
      </div>

      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
        <input 
          type="text" 
          placeholder="Filter by department name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-base focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredDepts.map((dept) => (
            <motion.div
              key={dept._id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "bg-white border rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 relative group",
                dept.status === 'ARCHIVED' ? "border-slate-100 opacity-75" : "border-slate-200"
              )}
            >
              <div className="flex justify-between items-start mb-6">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center",
                  dept.status === 'ACTIVE' ? "bg-blue-50 text-blue-600" : "bg-slate-50 text-slate-400"
                )}>
                  <Shield className="w-6 h-6" />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => {
                        setEditingDept(dept);
                        setFormData({ name: dept.name, managerId: dept.managerId?._id || dept.managerId });
                        setShowAddModal(true);
                    }}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => toggleStatus(dept)}
                    className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => deleteDepartment(dept._id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="font-bold text-slate-900 text-xl mb-1">{dept.name}</h3>
              <p className="text-slate-500 text-sm mb-6 uppercase tracking-widest font-semibold">
                {dept.status || 'ACTIVE'} DEPARTMENT
              </p>

              <div className="space-y-4 border-t border-slate-50 pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Unit Manager</p>
                      <p className="text-base font-medium text-slate-800">
                          {users.find(u => u._id === (dept.managerId?._id || dept.managerId))?.name || 'Not Assigned'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-50 px-3 py-1 rounded-full">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider text-center">Staff</p>
                    <p className="text-base font-bold text-slate-900 text-center">{deptCounts[dept._id] || 0}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => { setShowAddModal(false); setEditingDept(null); }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8"
            >
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                {editingDept ? 'Edit Department' : 'Create New Unit'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Department Name</label>
                  <input 
                    type="text" 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g. Strategic Planning"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Assigned Manager</label>
                  <select 
                    value={formData.managerId}
                    onChange={(e) => setFormData({...formData, managerId: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  >
                    <option value="">Select a manager (optional)</option>
                    {users.map(u => (
                      <option key={u._id} value={u._id}>{u.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => { setShowAddModal(false); setEditingDept(null); }}
                    className="flex-1 py-3 px-4 text-slate-500 font-bold text-base hover:text-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base rounded-xl shadow-lg shadow-blue-500/20 transition-all"
                  >
                    {editingDept ? 'Update Details' : 'Initialize Unit'}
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
