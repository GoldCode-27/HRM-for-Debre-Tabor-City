import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Shield,
  Briefcase,
  ChevronRight,
  ShieldAlert,
  Loader2,
  UserPlus,
  Trash2,
  Edit,
  Key,
  Eye,
  EyeOff,
  X
} from 'lucide-react';
import { api } from '../../../services/api.js';
import { useNotifications } from '../../../context/NotificationContext.jsx';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../../utils/cn.js';

export const AdminEmployeeManagement = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const { showToast } = useNotifications();
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    email: '',
    password: '',
    role: 'EMPLOYEE',
    departmentId: '',
    position: '',
    employeeId: ''
  });

  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleManualReset = async (id) => {
    if (!resetPasswordValue || resetPasswordValue.length < 6) {
      showToast('Please enter a valid password (min 6 characters)', 'error');
      return;
    }
    if (!confirm(`Are you sure you want to OVERRIDE the password for ${selectedEmployee.name}?`)) return;
    
    try {
      setIsResetting(true);
      const res = await api.patch(`/users/${id}/reset-password`, { newPassword: resetPasswordValue });
      showToast(res.message, 'success');
      setResetPasswordValue('');
      setSelectedEmployee(null);
    } catch (err) {
      showToast('Reset failed: ' + err.message, 'error');
    } finally {
      setIsResetting(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [users, depts] = await Promise.all([
        api.get('/users'),
        api.get('/departments')
      ]);
      setEmployees(users);
      setDepartments(depts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const updateEmployee = async (id, data) => {
    try {
      await api.patch(`/users/${id}`, data);
      await fetchData();
      setSelectedEmployee(null);
    } catch (err) {
      console.error(err);
      showToast('Failed to update employee: ' + (err.message || 'Unknown error'), 'error');
    }
  };

  const createEmployee = async () => {
    try {
      if (!newEmployee.name || !newEmployee.email || !newEmployee.password) {
        showToast('Please fill in all required fields (Name, Email, Password)', 'error');
        return;
      }

      await api.post('/users', newEmployee);
      await fetchData();
      setShowCreateModal(false);
      setNewEmployee({
        name: '',
        email: '',
        password: '',
        role: 'EMPLOYEE',
        departmentId: '',
        position: '',
        employeeId: ''
      });
      showToast('Employee created successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to create employee: ' + (err.message || 'Unknown error'), 'error');
    }
  };

  const deleteEmployee = async (id) => {
    try {
      await api.delete(`/users/${id}`);
      await fetchData();
      setShowDeleteConfirm(null);
      setSelectedEmployee(null);
      showToast('Employee deleted successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to delete employee: ' + (err.message || 'Unknown error'), 'error');
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(search.toLowerCase()) || 
                         emp.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = filterRole === 'ALL' || emp.role === filterRole;
    const matchesDept = filterDept === 'ALL' || emp.departmentId === filterDept;
    return matchesSearch && matchesRole && matchesDept;
  });

  if (loading) {
     return (
       <div className="flex flex-col items-center justify-center p-20 gap-4">
         <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
         <p className="text-slate-400 font-medium">Fetching secure HR Directory...</p>
       </div>
     );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <Users className="text-white w-6 h-6" />
            </div>
            Employee Directory
          </h1>
          <p className="text-slate-500 text-base mt-1">Manage corporate workforce and access levels</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
        >
          <UserPlus className="w-5 h-5" />
          Add New Employee
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Search by name or email hash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-base focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
          />
        </div>
        <div className="flex gap-4">
          <select 
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-base font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm"
          >
            <option value="ALL">All Departments</option>
            {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <select 
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-base font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">System Admins</option>
            <option value="HR">HR Managers</option>
            <option value="EMPLOYEE">General Staff</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Identity</th>
                <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Organization</th>
                <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Biometrics</th>
                <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Role & Security</th>
                <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEmployees.map((emp) => (
                <tr key={emp._id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 leading-tight">{emp.name}</p>
                        <p className="text-sm text-slate-500">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <Briefcase className="w-3 h-3 text-slate-400" />
                            {departments.find(d => d._id === emp.departmentId)?.name || 'Unassigned Department'}
                        </div>
                        <p className="text-xs text-slate-400 pl-5">{emp.position || 'Staff position not set'}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border",
                      emp.isEnrolled 
                        ? "bg-green-50 text-green-600 border-green-100" 
                        : "bg-slate-50 text-slate-400 border-slate-100"
                    )}>
                      {emp.isEnrolled ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <span className={cn(
                      "inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                      emp.role === 'ADMIN' ? "bg-red-50 text-red-600 border border-red-100" :
                      emp.role === 'HR' ? "bg-purple-50 text-purple-600 border border-purple-100" :
                      "bg-blue-50 text-blue-600 border border-blue-100"
                    )}>
                      <Shield className="w-3 h-3" />
                      {emp.role}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <span className={cn(
                      "w-2 h-2 rounded-full inline-block mr-2",
                      emp.status === 'ACTIVE' ? "bg-green-500 animate-pulse" : "bg-slate-300"
                    )} />
                    <span className="text-sm font-medium text-slate-600">{emp.status || 'INACTIVE'}</span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => setSelectedEmployee(emp)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              onClick={() => setSelectedEmployee(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                 <ShieldAlert className="w-32 h-32" />
              </div>

              <div className="relative">
                <h2 className="text-3xl font-bold text-slate-900 mb-1">Modify record</h2>
                <p className="text-slate-500 text-base mb-8">User identity: {selectedEmployee.name}</p>
                
                <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2 col-span-2 md:col-span-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Assigned Role</label>
                  <select 
                    value={selectedEmployee.role}
                    onChange={(e) => updateEmployee(selectedEmployee._id, { role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="HR">HR Manager</option>
                    <option value="ADMIN">System Admin</option>
                  </select>
                </div>

                <div className="space-y-2 col-span-2 md:col-span-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">System Status</label>
                  <select 
                    value={selectedEmployee.status}
                    onChange={(e) => updateEmployee(selectedEmployee._id, { status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="ACTIVE">Authorized</option>
                    <option value="INACTIVE">Deauthorized</option>
                  </select>
                </div>

                <div className="space-y-2 col-span-2 md:col-span-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Department</label>
                  <select 
                    value={selectedEmployee.departmentId || ''}
                    onChange={(e) => updateEmployee(selectedEmployee._id, { departmentId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="">No Department</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>

                <div className="space-y-2 col-span-2 md:col-span-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Job Position</label>
                  <input 
                    type="text"
                    defaultValue={selectedEmployee.position || ''}
                    onBlur={(e) => updateEmployee(selectedEmployee._id, { position: e.target.value })}
                    placeholder="e.g. Senior Officer"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                </div>

                <div className="mt-8 p-6 bg-amber-50 rounded-[1.5rem] border border-amber-100">
                  <div className="flex items-center gap-2 mb-4">
                    <Key className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-amber-900 uppercase tracking-widest">Manual Password Override</h3>
                  </div>
                  <div className="flex gap-3">
                    <input 
                      type="text"
                      placeholder="Enter new master password"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      className="flex-1 bg-white border border-amber-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                    <button
                      disabled={isResetting}
                      onClick={() => handleManualReset(selectedEmployee._id)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-all shadow-md disabled:opacity-50"
                    >
                      {isResetting ? 'Applying...' : 'Force Update'}
                    </button>
                  </div>
                  <p className="text-[10px] text-amber-600/70 mt-2 font-medium italic">
                    * Use this ONLY if the employee cannot access their registered email.
                  </p>
                </div>

                <div className="flex gap-4 mt-10">
                  <button 
                    onClick={() => setShowDeleteConfirm(selectedEmployee)}
                    className="flex-1 py-4 px-6 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Employee
                  </button>
                  <button 
                    onClick={() => setSelectedEmployee(null)}
                    className="flex-1 py-4 px-6 bg-slate-900 hover:bg-slate-800 text-white font-bold text-base rounded-2xl transition-all shadow-xl"
                  >
                    Close Session
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Employee Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              onClick={() => setShowCreateModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                 <UserPlus className="w-32 h-32" />
              </div>

              <div className="relative">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900 mb-1">Create New Employee</h2>
                    <p className="text-slate-500 text-base">Add a new employee to the system</p>
                  </div>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2 col-span-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Full Name *</label>
                    <input 
                      type="text"
                      value={newEmployee.name}
                      onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                      placeholder="e.g. John Doe"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Email Address *</label>
                    <input 
                      type="email"
                      value={newEmployee.email}
                      onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                      placeholder="e.g. john@dt.gov.et"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Password *</label>
                    <div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"}
                        value={newEmployee.password}
                        onChange={(e) => setNewEmployee({...newEmployee, password: e.target.value})}
                        placeholder="Minimum 6 characters"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Employee ID</label>
                    <input 
                      type="text"
                      value={newEmployee.employeeId}
                      onChange={(e) => setNewEmployee({...newEmployee, employeeId: e.target.value})}
                      placeholder="e.g. EMP-001"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Role</label>
                    <select 
                      value={newEmployee.role}
                      onChange={(e) => setNewEmployee({...newEmployee, role: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    >
                      <option value="EMPLOYEE">Employee</option>
                      <option value="HR">HR Manager</option>
                      <option value="ADMIN">System Admin</option>
                    </select>
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Department</label>
                    <select 
                      value={newEmployee.departmentId}
                      onChange={(e) => setNewEmployee({...newEmployee, departmentId: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-bold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    >
                      <option value="">No Department</option>
                      {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2 col-span-2 md:col-span-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Job Position</label>
                    <input 
                      type="text"
                      value={newEmployee.position}
                      onChange={(e) => setNewEmployee({...newEmployee, position: e.target.value})}
                      placeholder="e.g. Senior Officer"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-base font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-4 mt-10">
                  <button 
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-4 px-6 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-base rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={createEmployee}
                    className="flex-1 py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    Create Employee
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
              onClick={() => setShowDeleteConfirm(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-8 overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                 <Trash2 className="w-24 h-24" />
              </div>

              <div className="relative text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Delete Employee?</h2>
                <p className="text-slate-500 text-base mb-6">
                  Are you sure you want to delete <span className="font-bold text-slate-900">{showDeleteConfirm.name}</span>? 
                  This action cannot be undone.
                </p>
                
                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowDeleteConfirm(null)}
                    className="flex-1 py-3 px-6 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-base rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => deleteEmployee(showDeleteConfirm._id)}
                    className="flex-1 py-3 px-6 bg-red-600 hover:bg-red-700 text-white font-bold text-base rounded-xl transition-all shadow-xl flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
