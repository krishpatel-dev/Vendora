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
      {/* Light Theme: Soft Misty Atmosphere (Light Base with Organic Charcoal & Black Fog Clouds) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          backgroundColor: '#F5F7FA'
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
            {/* Soft Fog Gradients - Light Theme (Dark Clouds) */}
            <radialGradient id="lightFogTopRight" cx="75%" cy="20%" r="65%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.45" />
              <stop offset="35%" stopColor="#334155" stopOpacity="0.32" />
              <stop offset="70%" stopColor="#64748B" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#F5F7FA" stopOpacity="0.0" />
            </radialGradient>

            <radialGradient id="lightFogSidebar" cx="20%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#1E293B" stopOpacity="0.40" />
              <stop offset="40%" stopColor="#475569" stopOpacity="0.25" />
              <stop offset="75%" stopColor="#94A3B8" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#F5F7FA" stopOpacity="0.0" />
            </radialGradient>

            <radialGradient id="lightFogBottom" cx="50%" cy="85%" r="60%">
              <stop offset="0%" stopColor="#0B0F17" stopOpacity="0.38" />
              <stop offset="45%" stopColor="#334155" stopOpacity="0.22" />
              <stop offset="80%" stopColor="#64748B" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#F5F7FA" stopOpacity="0.0" />
            </radialGradient>

            <linearGradient id="lightMistDiagonal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.30" />
              <stop offset="30%" stopColor="#334155" stopOpacity="0.20" />
              <stop offset="60%" stopColor="#64748B" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#F5F7FA" stopOpacity="0.0" />
            </linearGradient>

            <radialGradient id="lightGlowWhite" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
              <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </radialGradient>

            {/* Deep Fog Dispersion Blur Filters */}
            <filter id="lightHeavyFog" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="95" />
            </filter>
            <filter id="lightMidFog" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="65" />
            </filter>
          </defs>

          {/* Luminous bright white fog pockets */}
          <circle cx="1600" cy="180" r="420" fill="url(#lightGlowWhite)" filter="url(#lightHeavyFog)" />
          <circle cx="950" cy="450" r="380" fill="url(#lightGlowWhite)" filter="url(#lightHeavyFog)" />

          {/* Organic cloudy billow across upper right */}
          <path
            d="M800,-150 C1100,50 1400,120 1700,320 C1950,480 2050,750 2150,950 L2150,-150 Z"
            fill="url(#lightFogTopRight)"
            filter="url(#lightHeavyFog)"
          />

          {/* Billowing foggy cloud passing behind the sidebar (mid-left) */}
          <path
            d="M-200,280 C150,340 500,420 850,620 C1200,820 1600,920 2150,980 L2150,1250 L-200,1250 Z"
            fill="url(#lightFogSidebar)"
            filter="url(#lightHeavyFog)"
          />

          {/* Lower organic misty wave */}
          <ellipse cx="1000" cy="980" rx="900" ry="450" fill="url(#lightFogBottom)" filter="url(#lightHeavyFog)" />

          {/* Diagonal atmospheric cloud band */}
          <path
            d="M-100,1100 C350,900 750,650 1200,420 C1650,200 1900,50 2150,-80 L2150,300 C1700,520 1250,780 750,1050 Z"
            fill="url(#lightMistDiagonal)"
            filter="url(#lightMidFog)"
          />
        </svg>
      </div>

      {/* Dark Theme: Soft Misty Atmosphere (Dark Base with Organic White & Silver Fog Clouds - Exact Inverse) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundColor: '#090B0E'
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
            {/* Soft Fog Gradients - Dark Theme (White/Silver Clouds - Exact Equal Opposite) */}
            <radialGradient id="darkFogTopRight" cx="75%" cy="20%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="35%" stopColor="#CBD5E1" stopOpacity="0.32" />
              <stop offset="70%" stopColor="#64748B" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#090B0E" stopOpacity="0.0" />
            </radialGradient>

            <radialGradient id="darkFogSidebar" cx="20%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.40" />
              <stop offset="40%" stopColor="#94A3B8" stopOpacity="0.25" />
              <stop offset="75%" stopColor="#475569" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#090B0E" stopOpacity="0.0" />
            </radialGradient>

            <radialGradient id="darkFogBottom" cx="50%" cy="85%" r="60%">
              <stop offset="0%" stopColor="#F1F5F9" stopOpacity="0.38" />
              <stop offset="45%" stopColor="#94A3B8" stopOpacity="0.22" />
              <stop offset="80%" stopColor="#475569" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#090B0E" stopOpacity="0.0" />
            </radialGradient>

            <linearGradient id="darkMistDiagonal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.30" />
              <stop offset="30%" stopColor="#CBD5E1" stopOpacity="0.20" />
              <stop offset="60%" stopColor="#64748B" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#090B0E" stopOpacity="0.0" />
            </linearGradient>

            <radialGradient id="darkVoidBlack" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.75" />
              <stop offset="60%" stopColor="#000000" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
            </radialGradient>

            {/* Deep Fog Dispersion Blur Filters */}
            <filter id="darkHeavyFog" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="95" />
            </filter>
            <filter id="darkMidFog" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="65" />
            </filter>
          </defs>

          {/* Deep dark void pockets for atmospheric depth */}
          <circle cx="1600" cy="180" r="420" fill="url(#darkVoidBlack)" filter="url(#darkHeavyFog)" />
          <circle cx="950" cy="450" r="380" fill="url(#darkVoidBlack)" filter="url(#darkHeavyFog)" />

          {/* Organic cloudy billow across upper right (Exact same path as light theme) */}
          <path
            d="M800,-150 C1100,50 1400,120 1700,320 C1950,480 2050,750 2150,950 L2150,-150 Z"
            fill="url(#darkFogTopRight)"
            filter="url(#darkHeavyFog)"
          />

          {/* Billowing foggy cloud passing behind the sidebar (Exact same path as light theme) */}
          <path
            d="M-200,280 C150,340 500,420 850,620 C1200,820 1600,920 2150,980 L2150,1250 L-200,1250 Z"
            fill="url(#darkFogSidebar)"
            filter="url(#darkHeavyFog)"
          />

          {/* Lower organic misty wave (Exact same ellipse as light theme) */}
          <ellipse cx="1000" cy="980" rx="900" ry="450" fill="url(#darkFogBottom)" filter="url(#darkHeavyFog)" />

          {/* Diagonal atmospheric cloud band (Exact same path as light theme) */}
          <path
            d="M-100,1100 C350,900 750,650 1200,420 C1650,200 1900,50 2150,-80 L2150,300 C1700,520 1250,780 750,1050 Z"
            fill="url(#darkMistDiagonal)"
            filter="url(#darkMidFog)"
          />
        </svg>
      </div>
    </div>
  );
}
