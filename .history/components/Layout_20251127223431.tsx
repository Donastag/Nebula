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
  const [toastNotifications, setToastNotifications] = useState<any[]>([]);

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
