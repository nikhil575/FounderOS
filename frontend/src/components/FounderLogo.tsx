import React from 'react';
import { motion } from 'motion/react';

interface FounderLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function FounderLogo({ className = '', size = 'md' }: FounderLogoProps) {
  const dimensions = {
    sm: 'w-8 h-8',
    md: 'w-11 h-11',
    lg: 'w-16 h-16',
  };

  return (
    <motion.div
      className={`${dimensions[size]} ${className} shrink-0 relative flex items-center justify-center origin-center cursor-pointer`}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 18
      }}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full filter drop-shadow-[0_4px_10px_rgba(124,58,237,0.18)] origin-center"
      >
        <defs>
          {/* Top Wing Gradient: Soft purple-indigo to light violet-pink */}
          <linearGradient id="topWingGrad" x1="36" y1="52" x2="90" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4f46e5" />      {/* Indigo */}
            <stop offset="50%" stopColor="#8b5cf6" />     {/* Violet */}
            <stop offset="100%" stopColor="#d8b4fe" />    {/* Soft Lavender */}
          </linearGradient>

          {/* Lower Loop Main Body Gradient: Beautiful indigo-to-violet transition */}
          <linearGradient id="lowerLoopGrad" x1="36" y1="92" x2="84" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#312e81" />      {/* Deep Navy */}
            <stop offset="30%" stopColor="#4f46e5" />     {/* Royal Indigo */}
            <stop offset="70%" stopColor="#7c3aed" />     {/* Bright Amethyst */}
            <stop offset="100%" stopColor="#a78bfa" />    {/* Lavender */}
          </linearGradient>

          {/* 3D Under-Shadow Gradient for the loop fold */}
          <linearGradient id="shadowFoldGrad" x1="36" y1="92" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#312e81" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
          </linearGradient>

          {/* Glossy Sheen Overlay */}
          <linearGradient id="sheenOverlay" x1="40" y1="28" x2="80" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 1. The Under-Shadow Ribbon fold creating the real 3D depth */}
        <path
          d="M 36,92
             C 36,82 40,70 48,63
             C 53,59 58,57 64,57
             C 54,63 46,73 44,84
             C 43,89 41,91 36,92 Z"
          fill="url(#shadowFoldGrad)"
        />

        {/* 2. Overlapping Main Body (the lower loop forming the middle 'F' fold and vertical tail) */}
        <path
          d="M 36,92
             C 42,91 46,80 48,70
             C 50,60 53,51 65,48
             C 74,46 84,46 90,48
             C 93,49 94,52 92,55
             C 89,59 81,62 72,62
             C 60,62 51,65 47,75
             C 43,83 40,91 36,92 Z"
          fill="url(#lowerLoopGrad)"
        />

        {/* 3. The Top Majestic Wing of the F */}
        <path
          d="M 36,44
             C 36,36 43,26 58,22
             C 74,18 93,22 105,22
             C 101,26 93,31 82,35
             C 68,39 51,39 36,44 Z"
          fill="url(#topWingGrad)"
        />

        {/* 4. Glassy highlights / Sheen on the upper edge of the top wing */}
        <path
          d="M 36,44
             C 36,37 43,27 58,23
             C 65,21 75,21 82,22
             C 70,24 58,29 48,36
             C 41,40 37,43 36,44 Z"
          fill="url(#sheenOverlay)"
        />
      </svg>
    </motion.div>
  );
}
