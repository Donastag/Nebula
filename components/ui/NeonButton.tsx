import React from 'react';
import { motion } from 'framer-motion';

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: React.ReactNode;
  loading?: boolean;
}

export const NeonButton: React.FC<NeonButtonProps> = ({ 
  children, 
  variant = 'primary', 
  icon, 
  loading,
  className = '',
  ...props 
}) => {
  const baseStyles = "px-6 py-3 rounded-xl font-display font-semibold tracking-wide flex items-center justify-center gap-2 transition-all duration-300 relative overflow-hidden group";
  
  const variants = {
    primary: "bg-gradient-to-r from-royal-700 to-neon-purple text-white shadow-[0_0_15px_rgba(157,0,255,0.4)] border border-white/20",
    secondary: "bg-white/5 border border-white/10 text-cyan-300 hover:bg-white/10",
    danger: "bg-red-900/30 border border-red-500/30 text-red-300 hover:bg-red-900/50"
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`${baseStyles} ${variants[variant]} ${className} ${loading ? 'opacity-70 cursor-wait' : ''}`}
      disabled={loading}
      {...props}
    >
      {/* Shine effect */}
      <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />
      
      {loading ? (
        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
      ) : icon}
      {children}
    </motion.button>
  );
};