'use client';

import React from 'react';
import { useApp } from '@/lib/context/AppContext';

export function WallpaperBackground() {
  const { theme } = useApp();
  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Light Theme Abstract 3D Layered Wallpaper (White, Silver & Cool Grey Curves - Matching Reference Image 2) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2F6 40%, #E2E8F0 100%)'
        }}
      >
        <svg
          className="w-full h-full object-cover"
          viewBox="0 0 1920 1080"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="lightRibbon1" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="40%" stopColor="#E6ECF2" stopOpacity="0.85" />
              <stop offset="80%" stopColor="#D5DFE8" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#C4CFDB" stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id="lightRibbon2" x1="90%" y1="10%" x2="10%" y2="90%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#DFE7EE" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#CBD6E0" stopOpacity="0.5" />
            </linearGradient>

            <linearGradient id="lightRibbon3" x1="50%" y1="0%" x2="100%" y2="80%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#E4ECF3" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#D0DBE5" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="lightSpecular" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
              <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.4" />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </linearGradient>

            <filter id="lightDropShadow" x="-10%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="-10" dy="15" stdDeviation="25" floodColor="#94A3B8" floodOpacity="0.18" />
            </filter>

            <filter id="lightGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="60" />
            </filter>
          </defs>

          {/* Ambient soft glow upper right */}
          <circle cx="1650" cy="180" r="450" fill="#FFFFFF" opacity="0.6" filter="url(#lightGlow)" />
          <circle cx="200" cy="900" r="400" fill="#E2E8F0" opacity="0.5" filter="url(#lightGlow)" />

          {/* Sweeping diagonal base curve from bottom-left to top-right */}
          <path
            d="M-200,1200 C300,1100 700,850 1150,600 C1550,380 1850,150 2150,-100 L2150,1200 Z"
            fill="url(#lightRibbon1)"
            filter="url(#lightDropShadow)"
          />

          {/* Upper right layered folding ribbon */}
          <path
            d="M600,-150 C950,50 1350,220 1700,450 C1880,570 2000,750 2150,900 L2150,-150 Z"
            fill="url(#lightRibbon2)"
            filter="url(#lightDropShadow)"
            opacity="0.85"
          />

          {/* Interlocking central diagonal fold */}
          <path
            d="M-150,800 C250,750 650,550 1100,380 C1550,210 1850,50 2150,-50 L2150,500 C1750,650 1300,820 800,1020 Z"
            fill="url(#lightRibbon3)"
            opacity="0.75"
          />

          {/* Crisp 3D specular highlight along ribbon ridge */}
          <path
            d="M-50,780 C350,650 850,420 1350,240 C1650,140 1850,30 2050,-40"
            stroke="url(#lightSpecular)"
            strokeWidth="3.5"
            fill="none"
            opacity="0.85"
          />

          {/* Secondary specular rim highlight on upper fold */}
          <path
            d="M650,-100 C1000,100 1400,280 1750,500 C1900,600 2020,740 2150,860"
            stroke="url(#lightSpecular)"
            strokeWidth="2.5"
            fill="none"
            opacity="0.7"
          />
        </svg>
      </div>

      {/* Dark Theme Abstract 3D Layered Wallpaper (Obsidian, Charcoal & Smoky Slate Curves - Matching Reference Image 3) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'linear-gradient(135deg, #07090C 0%, #0E1117 40%, #151921 100%)'
        }}
      >
        <svg
          className="w-full h-full object-cover"
          viewBox="0 0 1920 1080"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="darkRibbon1" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#222934" stopOpacity="0.9" />
              <stop offset="40%" stopColor="#181D25" stopOpacity="0.85" />
              <stop offset="80%" stopColor="#11151B" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#0B0D11" stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id="darkRibbon2" x1="90%" y1="10%" x2="10%" y2="90%">
              <stop offset="0%" stopColor="#2C3442" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#1E242E" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#12161D" stopOpacity="0.5" />
            </linearGradient>

            <linearGradient id="darkRibbon3" x1="50%" y1="0%" x2="100%" y2="80%">
              <stop offset="0%" stopColor="#353F4F" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#232A35" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#141820" stopOpacity="0.35" />
            </linearGradient>

            <linearGradient id="darkSpecular" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#718096" stopOpacity="0.65" />
              <stop offset="30%" stopColor="#4A5568" stopOpacity="0.35" />
              <stop offset="70%" stopColor="#2D3748" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#1A202C" stopOpacity="0.0" />
            </linearGradient>

            <filter id="darkDropShadow" x="-10%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="-10" dy="15" stdDeviation="30" floodColor="#000000" floodOpacity="0.6" />
            </filter>

            <filter id="darkGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="70" />
            </filter>
          </defs>

          {/* Ambient subtle glow upper right and bottom left */}
          <circle cx="1650" cy="180" r="500" fill="#1E2633" opacity="0.35" filter="url(#darkGlow)" />
          <circle cx="200" cy="900" r="450" fill="#141A23" opacity="0.4" filter="url(#darkGlow)" />

          {/* Sweeping diagonal base curve from bottom-left to top-right */}
          <path
            d="M-200,1200 C300,1100 700,850 1150,600 C1550,380 1850,150 2150,-100 L2150,1200 Z"
            fill="url(#darkRibbon1)"
            filter="url(#darkDropShadow)"
          />

          {/* Upper right layered folding ribbon */}
          <path
            d="M600,-150 C950,50 1350,220 1700,450 C1880,570 2000,750 2150,900 L2150,-150 Z"
            fill="url(#darkRibbon2)"
            filter="url(#darkDropShadow)"
            opacity="0.9"
          />

          {/* Interlocking central diagonal fold */}
          <path
            d="M-150,800 C250,750 650,550 1100,380 C1550,210 1850,50 2150,-50 L2150,500 C1750,650 1300,820 800,1020 Z"
            fill="url(#darkRibbon3)"
            opacity="0.8"
          />

          {/* Crisp 3D specular highlight along ribbon ridge */}
          <path
            d="M-50,780 C350,650 850,420 1350,240 C1650,140 1850,30 2050,-40"
            stroke="url(#darkSpecular)"
            strokeWidth="3"
            fill="none"
            opacity="0.75"
          />

          {/* Secondary specular rim highlight on upper fold */}
          <path
            d="M650,-100 C1000,100 1400,280 1750,500 C1900,600 2020,740 2150,860"
            stroke="url(#darkSpecular)"
            strokeWidth="2"
            fill="none"
            opacity="0.6"
          />
        </svg>
      </div>
    </div>
  );
}
