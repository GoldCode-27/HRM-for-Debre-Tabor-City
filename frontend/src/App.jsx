import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { MainLayout as Layout } from './layouts/MainLayout/index.jsx';
import { Dashboard } from './pages/common/Dashboard/index.jsx';
import { AttendanceKiosk } from './pages/common/AttendanceKiosk/index.jsx';
import { EmployeePortal } from './pages/employee/Portal/index.jsx';
import { GrievancePortal } from './pages/common/GrievancePortal/index.jsx';
import { AdminEnrollment } from './pages/admin/Enrollment/index.jsx';
import { AdminDepartments } from './pages/admin/Departments/index.jsx';
import { AdminEmployeeManagement } from './pages/admin/Employees/index.jsx';
import { AdminAuditLogs } from './pages/admin/AuditLogs/index.jsx';
import { DocumentManagement } from './pages/admin/DocumentManagement/index.jsx';
import { GrievanceManagement } from './pages/admin/GrievanceManagement/index.jsx';
import { AdminSettings } from './pages/admin/Settings/index.jsx';
import { LeaveRequestPortal } from './pages/common/LeaveRequestPortal/index.jsx';
import { DocumentPortal } from './pages/common/DocumentPortal/index.jsx';
import { AccountSettings } from './pages/common/AccountSettings/index.jsx';
import { Loader2, LogIn, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from './context/NotificationContext.jsx';
import { authApi } from './services/api.js';

export default function App() {
  const { user, role, loading, view, setView, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authView, setAuthView] = useState('LOGIN'); // LOGIN, FORGOT_PASSWORD, RESET_PASSWORD
  const [resetToken, setResetToken] = useState(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { showToast } = useNotifications();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('reset');
    if (token) {
      setResetToken(token);
      setAuthView('RESET_PASSWORD');
    }
  }, []);

  const handleSignIn = async () => {
    try {
      await signIn(email, password);
    } catch (err) {
      showToast('Login failed: ' + (err.message || 'Invalid credentials'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full p-8 bg-white rounded-2xl shadow-xl border border-slate-100"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <LogIn className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Debre Tabor City Admin HRM</h1>
          <p className="text-slate-500 mb-8 font-sans">Secure Biometric & GPS-Gated Human Resource System Management</p>
          
          {authView === 'LOGIN' && (
            <div className="space-y-4">
              <input 
                type="email" 
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-sans"
              />
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-sans"
                />
                <button 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <button
                onClick={handleSignIn}
                className="w-full py-4 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
              >
                Sign In to Dashboard
              </button>
              <div className="text-right">
                <button 
                  onClick={() => setAuthView('FORGOT_PASSWORD')}
                  className="text-sm text-blue-600 hover:underline font-medium"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="text-sm text-slate-400 space-y-1 pt-2">
                <p className="font-semibold">Demo Credentials:</p>
                <p>Admin: admin@dt.gov.et / admin123</p>
                <p>HR: hr@dt.gov.et / hr123</p>
                <p>Employee: employee@dt.gov.et / emp123</p>
              </div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest pt-2">Powered by Node.js & MongoDB</p>
            </div>
          )}

          {authView === 'FORGOT_PASSWORD' && (
            <div className="space-y-4 text-left">
              <h2 className="text-xl font-bold text-slate-800">Reset Password</h2>
              <p className="text-sm text-slate-500">Enter your email address and we'll send you a link to reset your password.</p>
              <input 
                type="email" 
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-sans"
              />
              <button
                onClick={async () => {
                  try {
                    const res = await authApi.forgotPassword(email);
                    showToast(res.message, 'success');
                    setAuthView('LOGIN');
                  } catch (err) {
                    showToast('Error: ' + err.message, 'error');
                  }
                }}
                className="w-full py-4 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
              >
                Send Reset Link
              </button>
              <button 
                onClick={() => setAuthView('LOGIN')}
                className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 font-medium"
              >
                Back to Login
              </button>
            </div>
          )}

          {authView === 'RESET_PASSWORD' && (
            <div className="space-y-4 text-left">
              <h2 className="text-xl font-bold text-slate-800">Set New Password</h2>
              <p className="text-sm text-slate-500">Please enter your new password below.</p>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="New Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-sans"
                />
                <button 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-sans"
                />
                <button 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <button
                onClick={async () => {
                  if (password !== confirmPassword) {
                    showToast('Passwords do not match', 'error');
                    return;
                  }
                  try {
                    const res = await authApi.resetPassword(resetToken, password);
                    showToast(res.message, 'success');
                    window.location.href = '/';
                  } catch (err) {
                    showToast('Error: ' + err.message, 'error');
                  }
                }}
                className="w-full py-4 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
              >
                Reset Password
              </button>
              <button 
                onClick={() => {
                  window.location.href = '/';
                }}
                className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 font-medium"
              >
                Back to Login
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  const renderView = () => {
    if (role === 'ADMIN' || role === 'HR') {
      switch (view) {
        case 'DASHBOARD': return <Dashboard />;
        case 'KIOSK': return <AttendanceKiosk />;
        case 'ENROLL': return <AdminEnrollment />;
        case 'DEPARTMENTS': return <AdminDepartments />;
        case 'EMPLOYEES': return <AdminEmployeeManagement />;
        case 'AUDIT_LOGS': return role === 'ADMIN' ? <AdminAuditLogs /> : <Dashboard />;
        case 'LEAVE': return <LeaveRequestPortal />;
        case 'GRIEVANCE': return <GrievanceManagement />;
        case 'DOCS': return <DocumentManagement />;
        case 'SETTINGS': return <AdminSettings />;
        case 'ACCOUNT_SETTINGS': return <AccountSettings />;
        default: return <Dashboard />;
      }
    }

    switch (view) {
      case 'PORTAL': return <EmployeePortal />;
      case 'KIOSK': return <AttendanceKiosk />;
      case 'LEAVE': return <LeaveRequestPortal />;
      case 'GRIEVANCE': return <GrievancePortal />;
      case 'DOCUMENTS': return <DocumentPortal />;
      case 'ACCOUNT_SETTINGS': return <AccountSettings />;
      default: return <EmployeePortal />;
    }
  };

  return (
    <Layout setView={setView} currentView={view}>
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="p-6"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </Layout>
  );
}
