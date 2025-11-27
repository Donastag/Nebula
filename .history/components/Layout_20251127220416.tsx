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
  const [lastBirthdayCheck, setLastBirthdayCheck] = useState<Date>(new Date());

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
        w-full p-4 rounded-xl flex items-center gap-4 transition-all duration-300 group
        ${currentView === view 
          ? 'bg-royal-700/50 text-neon-blue shadow-[0_0_10px_rgba(0,243,255,0.2)] border-r-2 border-neon-blue' 
          : 'text-gray-400 hover:text-white hover:bg-white/5'}
      `}
    >
      <Icon className={`w-6 h-6 ${currentView === view ? 'text-neon-blue' : 'group-hover:text-neon-purple transition-colors'}`} />
      <span className="font-display tracking-wider hidden md:block">{label}</span>
      {currentView === view && (
        <motion.div layoutId="active-indicator" className="absolute left-0 w-1 h-8 bg-neon-blue rounded-r-full" />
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
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-neon-pink rounded-full shadow-[0_0_8px_#ff00ff]"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold text-white">Cmdr. Shepard</p>
                <p className="text-xs text-neon-blue">Admin Access</p>
              </div>
              <img src="https://picsum.photos/40/40?grayscale" alt="User" className="w-10 h-10 rounded-full border-2 border-royal-700" />
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </div>
      </main>
    </div>
  );
};