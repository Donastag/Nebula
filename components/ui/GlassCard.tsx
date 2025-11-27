import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', hoverEffect = false, onClick }) => {
  return (
    <motion.div
      onClick={onClick}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hoverEffect ? { 
        scale: 1.02, 
        boxShadow: "0 0 20px rgba(157, 0, 255, 0.3)",
        borderColor: "rgba(255, 255, 255, 0.3)"
      } : {}}
      transition={{ duration: 0.3 }}
      className={`
        relative overflow-hidden
        bg-royal-900/40 backdrop-blur-xl 
        border border-white/10 
        rounded-2xl shadow-xl 
        text-white
        ${className}
      `}
    >
      {/* Glossy sheen overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
      <div className="relative z-10">
        {children}
      </div>
    </motion.div>
  );
};