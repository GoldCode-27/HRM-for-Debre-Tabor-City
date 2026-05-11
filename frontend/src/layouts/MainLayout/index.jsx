import React, { useState } from 'react';
import { Sidebar } from '../Sidebar/index.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { Bell, User, X, Moon, Sun, Menu } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../../utils/cn.js';

export const MainLayout = ({ children, setView, currentView }) => {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 overflow-hidden font-sans transition-colors duration-200 relative">
      <Sidebar currentView={currentView} setView={setView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden w-full">
        {/* Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 flex items-center justify-between shadow-sm z-30 shrink-0 transition-colors duration-200">
          <div className="flex items-center gap-3 md:gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-500 hover:text-blue-600 transition-colors rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-lg md:text-xl font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate max-w-[150px] sm:max-w-xs">{currentView.replace(/_/g, ' ')}</h2>
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={toggleTheme}
              className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-2 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors relative p-2 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-600 text-xs text-white flex items-center justify-center font-bold rounded-full border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowNotifications(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden"
                    >
                      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                        <h3 className="font-bold text-slate-800 text-base">Notifications</h3>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => markAllAsRead()}
                            className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full"
                          >
                            Mark all as read
                          </button>
                        </div>
                      </div>
                      <div className="max-h-[400px] overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((n) => (
                            <div 
                              key={n._id} 
                              onClick={() => markAsRead(n._id)}
                              className={cn(
                                "p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer group relative",
                                !n.read && "bg-blue-50/30"
                              )}
                            >
                              <div className="flex gap-3">
                                {!n.read && <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />}
                                <div className={cn(!n.read ? "pl-0" : "pl-5")}>
                                  <p className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{n.title}</p>
                                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{n.message}</p>
                                  <p className="text-[9px] text-slate-300 mt-2 uppercase tracking-tight">{format(new Date(n.createdAt), 'MMM do, hh:mm aa')}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-12 text-center">
                            <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                            <p className="text-sm text-slate-400">All caught up!</p>
                          </div>
                        )}
                      </div>
                      <button className="w-full py-3 text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors bg-slate-50/50 border-t border-slate-100">
                        View All Activity
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
            
            <div className="flex items-center gap-3 pl-6 border-l border-slate-200 dark:border-slate-800">
              <div className="text-right hidden sm:block">
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-none mb-1">{user?.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{user?.email}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border-2 border-white ring-1 ring-slate-200 shadow-sm shrink-0">
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-5 h-5 text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-900 relative transition-colors duration-200">
          <div className="max-w-7xl mx-auto h-full text-slate-900 dark:text-slate-100">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
