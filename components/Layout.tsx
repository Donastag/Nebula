import React, { useEffect, useRef, useState } from 'react';
import { ViewState } from '../types';
import { LayoutDashboard, Users, FileText, Settings, Activity, Sparkles, Bell, X, Mail, Gift, Users as UsersIcon, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../services/supabase';

interface LayoutProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentView, onNavigate, children }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastNotifications, setToastNotifications] = useState<any[]>([]);
  const [profileData, setProfileData] = useState({
    name: 'Cmdr. Shepard',
    role: 'Admin Access',
    email: 'shepard@nebula.io',
    company: 'NebulaMail Executive'
  });

  // Load profile data on component mount and when profile changes
  useEffect(() => {
    const loadProfile = () => {
      const savedProfile = localStorage.getItem('nebulaMail_profile');
      if (savedProfile) {
        try {
          const profile = JSON.parse(savedProfile);
          setProfileData({
            name: profile.name || 'Cmdr. Shepard',
            role: profile.role || 'Admin Access',
            email: profile.email || 'shepard@nebula.io',
            company: profile.company || 'NebulaMail Executive'
          });
        } catch (e) {
          console.error('Error loading profile:', e);
        }
      }
    };

    loadProfile();

    // Listen for storage changes to update profile data when saved from settings
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'nebulaMail_profile') {
        loadProfile();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Show floating toast notification
  const showToast = (notification: any) => {
    const toastId = `toast-${notification.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${Math.random().toString(36).substr(2, 9)}`;
    const toast = {
      ...notification,
      id: toastId,
      timestamp: Date.now()
    };

    setToastNotifications(prev => [...prev, toast]);

    // Auto-remove toast after 5 seconds
    setTimeout(() => {
      setToastNotifications(prev => prev.filter(t => t.id !== toastId));
    }, 5000);
  };

  // Add demo notifications and toast on first load
  useEffect(() => {
    const demoNotifications = [
      {
        id: 'demo-1',
        type: 'system',
        title: 'System Online',
        message: 'NebulaMail Executive is running smoothly',
        time: new Date().toISOString(),
        read: false,
        icon: Activity,
        color: 'text-green-400'
      },
      {
        id: 'demo-2',
        type: 'info',
        title: 'Welcome to NebulaMail',
        message: 'Your automated email system is ready to use',
        time: new Date(Date.now() - 300000).toISOString(), // 5 minutes ago
        read: false,
        icon: Sparkles,
        color: 'text-neon-blue'
      }
    ];
    
    setNotifications(demoNotifications);
    setUnreadCount(demoNotifications.length);

    // Show demo toast notification
    setTimeout(() => {
      showToast({
        id: 'demo-toast',
        type: 'system',
        title: '🚀 System Ready',
        message: 'NebulaMail Executive notifications are now active!',
        time: new Date().toISOString(),
        read: false,
        icon: Sparkles,
        color: 'text-neon-blue'
      });
    }, 2000);
  }, []);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showNotifications) {
        const target = event.target as Element;
        if (!target.closest('.notification-container')) {
          setShowNotifications(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifications]);

  // Check for new notifications
  const lastCheckRef = useRef<Date>(new Date());

  useEffect(() => {
    const checkNotifications = async () => {
      if (!supabase) return;

      try {
        // Check for birthdays today
        const { data: contacts } = await supabase
          .from('contacts')
          .select('*');

        if (contacts) {
          const today = new Date();
          const todayString = today.toISOString().split('T')[0];

          const todayBirthdays = contacts.filter(contact => {
            const birthday = new Date(contact.birthday);
            const birthdayString = birthday.toISOString().split('T')[0];
            return birthdayString.split('-').slice(1).join('-') === todayString.split('-').slice(1).join('-');
          });

          // Check for new emails sent since last check
        const { data: recentLogs } = await supabase
          .from('email_logs')
          .select('*')
          .gte('sent_at', lastCheckRef.current.toISOString())
          .order('sent_at', { ascending: false })
          .limit(5);

          const newNotifications = [];

          // Add birthday notifications
          todayBirthdays.forEach(contact => {
            const birthdayNotification = {
              id: `birthday-${contact.id}`,
              type: 'birthday',
              title: 'Birthday Alert',
              message: `${contact.full_name} has a birthday today!`,
              time: new Date().toISOString(),
              read: false,
              icon: Gift,
              color: 'text-pink-400'
            };

            if (!notifications.find(n => n.id === birthdayNotification.id)) {
              newNotifications.push(birthdayNotification);
              // Show toast notification for birthdays
              showToast({
                ...birthdayNotification,
                title: '🎂 Birthday Alert',
                message: `${contact.full_name} has a birthday today!`
              });
            }
          });

          // Add email notifications
          if (recentLogs) {
            recentLogs.forEach(log => {
              const emailNotification = {
                id: `email-${log.id}`,
                type: 'email',
                title: log.status === 'success' ? 'Email Sent' : 'Email Failed',
                message: `${log.status === 'success' ? 'Successfully sent' : 'Failed to send'} email to ${log.email}`,
                time: log.sent_at,
                read: false,
                icon: log.status === 'success' ? Mail : AlertCircle,
                color: log.status === 'success' ? 'text-green-400' : 'text-red-400'
              };

              if (!notifications.find(n => n.id === emailNotification.id)) {
                newNotifications.push(emailNotification);
                // Show toast notification for emails
                showToast({
                  ...emailNotification,
                  title: log.status === 'success' ? '📧 Email Sent' : '❌ Email Failed',
                  message: `${log.status === 'success' ? 'Successfully sent' : 'Failed to send'} email to ${log.email}`
                });
              }
            });
          }

          if (newNotifications.length > 0) {
            setNotifications(prev => [...newNotifications, ...prev]);
            setUnreadCount(prev => prev + newNotifications.length);
          }

          lastCheckRef.current = new Date();
        }
      } catch (error) {
        console.error('Failed to check notifications:', error);
      }
    };

    // Check immediately and then every 30 seconds
    checkNotifications();
    const interval = setInterval(checkNotifications, 30000);

    return () => clearInterval(interval);
  }, [notifications]);

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const clearNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    const notification = notifications.find(n => n.id === notificationId);
    if (notification && !notification.read) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  const removeToast = (toastId: string) => {
    setToastNotifications(prev => prev.filter(t => t.id !== toastId));
  };

  // Particle System Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    const particles: {x: number, y: number, vx: number, vy: number, size: number, color: string}[] = [];
    
    const colors = ['rgba(0, 243, 255, 0.3)', 'rgba(157, 0, 255, 0.3)'];

    for(let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      });
      
      requestAnimationFrame(animate);
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    animate();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const NavItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => onNavigate(view)}
      className={`
        w-full p-4 rounded-xl flex items-center gap-4 transition-all duration-300 group relative
        ${currentView === view
          ? 'bg-royal-700/50 text-neon-blue shadow-[0_0_10px_rgba(0,243,255,0.2)] border-r-2 border-neon-blue'
          : 'text-gray-400 hover:text-white hover:bg-white/5'}
      `}
    >
      <Icon className={`w-6 h-6 ${currentView === view ? 'text-neon-blue' : 'group-hover:text-neon-purple transition-colors'}`} />
      <span className="font-display tracking-wider hidden md:block">{label}</span>
      {currentView === view && (
        <motion.div
          layoutId="active-indicator"
          className="absolute left-[-4px] top-[16px] w-1 h-8 bg-neon-blue rounded-r-full shadow-[0_0_8px_rgba(0,243,255,0.6)]"
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      )}
    </button>
  );

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-white overflow-hidden relative selection:bg-neon-purple selection:text-white">
      {/* Background Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />
      
      {/* Sidebar */}
      <aside className="w-20 md:w-64 flex-shrink-0 z-20 backdrop-blur-xl bg-slate-950/80 border-r border-white/5 flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-3 px-2 mb-10 mt-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-neon-purple to-neon-blue flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400 hidden md:block">
              NEBULA<span className="text-neon-purple">MAIL</span>
            </h1>
          </div>
          
          <nav className="space-y-2">
            <NavItem view={ViewState.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
            <NavItem view={ViewState.CONTACTS} icon={Users} label="Contacts" />
            <NavItem view={ViewState.TEMPLATES} icon={FileText} label="Templates" />
            <NavItem view={ViewState.LOGS} icon={Activity} label="System Logs" />
          </nav>
        </div>

        <div className="mb-4">
           <NavItem view={ViewState.SETTINGS} icon={Settings} label="Settings" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 backdrop-blur-sm bg-slate-900/50">
          <div className="flex items-center gap-2">
            <span className="text-gray-400 font-tech uppercase tracking-widest text-sm">System Status:</span>
            <span className="flex items-center gap-1 text-green-400 text-sm font-bold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              ONLINE
            </span>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="relative notification-container">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-400 hover:text-white transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-neon-pink rounded-full flex items-center justify-center text-xs font-bold text-white shadow-[0_0_8px_#ff00ff] animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 top-12 w-80 bg-slate-800 border border-white/10 rounded-xl shadow-2xl z-[999999] backdrop-blur-md"
                  style={{ isolation: 'isolate' }}
                >
                  <div className="p-4 border-b border-white/10">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white">Notifications</h3>
                      <button 
                        onClick={() => setShowNotifications(false)}
                        className="p-1 text-gray-400 hover:text-white transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {unreadCount > 0 && (
                      <p className="text-sm text-gray-400 mt-1">{unreadCount} unread</p>
                    )}
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-gray-400">
                        <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No notifications yet</p>
                      </div>
                    ) : (
                      <div className="p-2">
                        {notifications.map((notification) => {
                          const IconComponent = notification.icon;
                          return (
                            <div
                              key={notification.id}
                              className={`p-3 rounded-lg mb-2 transition-colors ${
                                notification.read ? 'bg-transparent' : 'bg-white/5'
                              } hover:bg-white/10 cursor-pointer`}
                              onClick={() => markAsRead(notification.id)}
                            >
                              <div className="flex items-start gap-3">
                                <IconComponent className={`w-5 h-5 mt-0.5 ${notification.color}`} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-white truncate">
                                      {notification.title}
                                    </p>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        clearNotification(notification.id);
                                      }}
                                      className="p-1 text-gray-400 hover:text-white transition-colors ml-2"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <p className="text-xs text-gray-400 mt-1">{notification.message}</p>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {new Date(notification.time).toLocaleTimeString()}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold text-white">{profileData.name}</p>
                <p className="text-xs text-neon-blue">{profileData.role}</p>
              </div>
              <img src="https://picsum.photos/40/40?grayscale" alt="User" className="w-10 h-10 rounded-full border-2 border-royal-700" />
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </div>

        {/* Floating Toast Notifications */}
        <div className="fixed top-20 right-4 z-[9999] space-y-2">
          {toastNotifications.map((toast, index) => {
            const IconComponent = toast.icon;
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 300, scale: 0.3 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 300, scale: 0.5, transition: { duration: 0.2 } }}
                className={`
                  max-w-sm bg-slate-800 border border-white/10 rounded-xl shadow-2xl p-4 
                  backdrop-blur-sm relative overflow-hidden
                  ${toast.type === 'birthday' ? 'border-pink-500/30' : ''}
                  ${toast.type === 'email' && toast.status === 'success' ? 'border-green-500/30' : ''}
                  ${toast.type === 'email' && toast.status === 'failed' ? 'border-red-500/30' : ''}
                `}
              >
                {/* Animated border effect */}
                <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${
                  toast.type === 'birthday' ? 'from-pink-500/20 to-purple-500/20' :
                  toast.type === 'email' && toast.status === 'success' ? 'from-green-500/20 to-emerald-500/20' :
                  toast.type === 'email' && toast.status === 'failed' ? 'from-red-500/20 to-pink-500/20' :
                  'from-neon-blue/20 to-neon-purple/20'
                } animate-pulse`} />
                
                <div className="relative flex items-start gap-3">
                  <IconComponent className={`w-6 h-6 mt-0.5 ${toast.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white truncate">
                        {toast.title}
                      </p>
                      <button
                        onClick={() => removeToast(toast.id)}
                        className="p-1 text-gray-400 hover:text-white transition-colors ml-2"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-300 mt-1">{toast.message}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(toast.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
