import React from 'react';
import { 
  LayoutDashboard, 
  UserPlus, 
  SquareUser, 
  MapPin, 
  FileText, 
  MessageSquareQuote, 
  LogOut,
  ShieldCheck,
  CreditCard,
  Building2,
  Users,
  Activity,
  Calendar,
  Settings,
  Lock,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { cn } from '../../utils/cn.js';

// Maps sidebar tab ID → backend notification type
// SYSTEM = leave requests, GRIEVANCE = grievances, DOCUMENT = docs
const TAB_TO_NOTIFY_TYPE = {
  GRIEVANCE: 'GRIEVANCE',
  LEAVE:     'SYSTEM',
  DOCS:      'DOCUMENT',
  DOCUMENTS: 'DOCUMENT',
};

export const Sidebar = ({ currentView, setView, isOpen, setIsOpen }) => {
  const { role, signOut } = useAuth();
  const { notifications, markTypeAsRead } = useNotifications();

  // Count unread notifications per type for badge display
  const unreadByType = notifications.reduce((acc, n) => {
    if (!n.read) acc[n.type] = (acc[n.type] || 0) + 1;
    return acc;
  }, {});

  const categories = [
    {
      title: 'Administrative',
      roles: ['ADMIN', 'HR'],
      items: [
        { id: 'DASHBOARD', label: 'HR Dashboard', icon: LayoutDashboard },
        { id: 'EMPLOYEES', label: 'Employee Hub', icon: Users },
        { id: 'DEPARTMENTS', label: 'Departments', icon: Building2 },
        { id: 'ENROLL', label: 'Face Enrollment', icon: UserPlus },
        { id: 'LEAVE', label: 'Leave Requests', icon: Calendar },
        { id: 'GRIEVANCE', label: 'Grievance Management', icon: MessageSquareQuote },
        { id: 'DOCS', label: 'Document Verification', icon: FileText },
        { id: 'KIOSK', label: 'Attendance Kiosk', icon: MapPin },
      ]
    },
    {
      title: 'System',
      roles: ['ADMIN', 'HR'],
      items: [
        { id: 'AUDIT_LOGS', label: 'Audit Logs', icon: Activity },
        { id: 'SETTINGS', label: 'System Settings', icon: Settings },
      ]
    },
    {
      title: 'Employee Services',
      roles: ['EMPLOYEE'],
      items: [
        { id: 'PORTAL', label: 'Self-Service Portal', icon: SquareUser },
        { id: 'KIOSK', label: 'Attendance Kiosk', icon: MapPin },
        { id: 'DOCUMENTS', label: 'Document Cabinet', icon: FileText },
        { id: 'LEAVE', label: 'Leave Requests', icon: Calendar },
        { id: 'GRIEVANCE', label: 'Grievance Desk', icon: MessageSquareQuote },
      ]
    },
    {
      title: 'Account',
      roles: ['ADMIN', 'HR', 'EMPLOYEE'],
      items: [
        { id: 'ACCOUNT_SETTINGS', label: 'Security & Password', icon: Lock },
      ]
    }
  ];

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-84 h-screen bg-[#0A4178] text-slate-300 flex flex-col border-r border-[#134e4a]/30 transform transition-transform duration-300 md:relative md:translate-x-0 shrink-0 shadow-2xl",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center text-white font-bold shrink-0">
              DT
            </div>
            <div>
              <h1 className="font-bold text-white text-md leading-tight truncate">Debre Tabor</h1>
              <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold mt-1">HRM System</p>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="md:hidden p-2 -mr-2 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      <nav className="flex-1 px-4 py-4 space-y-8 overflow-y-auto custom-scrollbar">
        {categories.map((category) => {
          const hasAccess = category.roles.includes(role);
          
          if (!hasAccess) return null;

          return (
            <div key={category.title} className="space-y-2">
              <p className="px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">{category.title}</p>
              <div className="space-y-1">
                {category.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setView(item.id);
                        // Auto-mark this tab's notifications as read
                        const notifyType = TAB_TO_NOTIFY_TYPE[item.id];
                        if (notifyType) markTypeAsRead(notifyType);
                        if (window.innerWidth < 768) setIsOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group text-base font-medium text-left",
                        currentView === item.id 
                          ? "bg-teal-600 text-white shadow-lg shadow-teal-900/20" 
                          : "hover:bg-[#134e4a]/40 hover:text-white"
                      )}
                    >
                      <Icon className={cn(
                        "w-4 h-4 shrink-0",
                        currentView === item.id ? "text-white" : "text-slate-500 group-hover:text-teal-400"
                      )} />
                      <span className="truncate flex-1">{item.label}</span>

                      {/* Per-tab notification badge */}
                      {(() => {
                        const notifyType = TAB_TO_NOTIFY_TYPE[item.id];
                        const count = notifyType ? (unreadByType[notifyType] || 0) : 0;
                        if (count === 0) return null;
                        return (
                          <span className={cn(
                            "ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 transition-all",
                            currentView === item.id
                              ? "bg-white/20 text-white"
                              : "bg-red-500 text-white shadow-sm"
                          )}>
                            {count > 99 ? '99+' : count}
                          </span>
                        );
                      })()}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-4 mt-auto border-t border-slate-800">
        <div className="bg-slate-800/50 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-green-400" />
            <span className="text-xs font-semibold text-white uppercase tracking-wider">{role} Access</span>
          </div>
          <p className="text-xs text-slate-500">Security: Biometric v2.1</p>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-4 py-2 text-base font-medium text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout System
        </button>
      </div>
      </div>
    </>
  );
};
