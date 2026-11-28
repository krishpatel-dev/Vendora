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
      {/* Light Theme Abstract 3D Layered Wallpaper (High-Contrast White, Grey & Charcoal/Black Ribbon Mixture) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 50%, #CBD5E1 100%)'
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
            {/* Dark graphite & slate ribbon gradient for bold contrast */}
            <linearGradient id="lightDarkRibbon1" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#1E293B" stopOpacity="0.82" />
              <stop offset="35%" stopColor="#334155" stopOpacity="0.75" />
              <stop offset="70%" stopColor="#64748B" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.45" />
            </linearGradient>

            {/* Midtone silver-grey ribbon gradient */}
            <linearGradient id="lightGreyRibbon2" x1="90%" y1="10%" x2="10%" y2="90%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.65" />
              <stop offset="40%" stopColor="#475569" stopOpacity="0.55" />
              <stop offset="80%" stopColor="#94A3B8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.30" />
            </linearGradient>

            {/* Crisp white/silver folding ribbon */}
            <linearGradient id="lightWhiteRibbon3" x1="30%" y1="0%" x2="70%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#E2E8F0" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.60" />
            </linearGradient>

            <linearGradient id="lightSpecularLine" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#F1F5F9" stopOpacity="0.65" />
              <stop offset="75%" stopColor="#94A3B8" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#1E293B" stopOpacity="0.0" />
            </linearGradient>

            <filter id="lightDeepShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="-12" dy="20" stdDeviation="30" floodColor="#0F172A" floodOpacity="0.28" />
            </filter>

            <filter id="lightAmbientGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="80" />
            </filter>
          </defs>

          {/* Ambient luminous glow centers */}
          <circle cx="1650" cy="200" r="450" fill="#FFFFFF" opacity="0.75" filter="url(#lightAmbientGlow)" />
          <circle cx="200" cy="550" r="400" fill="#64748B" opacity="0.22" filter="url(#lightAmbientGlow)" />
          <circle cx="900" cy="950" r="500" fill="#0F172A" opacity="0.18" filter="url(#lightAmbientGlow)" />

          {/* Bold dark charcoal/slate sweeping ribbon across center & right */}
          <path
            d="M550,-100 C900,120 1300,300 1680,550 C1880,680 2020,850 2150,1050 L2150,-100 Z"
            fill="url(#lightDarkRibbon1)"
            filter="url(#lightDeepShadow)"
          />

          {/* Prominent dark ribbon swooping behind the sidebar (mid-left) */}
          <path
            d="M-200,320 C200,380 650,480 1100,680 C1550,880 1850,1020 2150,1120 L2150,1250 L-200,1250 Z"
            fill="url(#lightGreyRibbon2)"
            filter="url(#lightDeepShadow)"
          />

          {/* Interlocking bright white & silver folding crest */}
          <path
            d="M-150,1100 C300,950 700,720 1150,480 C1550,260 1850,80 2150,-60 L2150,450 C1750,620 1300,820 800,1040 Z"
            fill="url(#lightWhiteRibbon3)"
            filter="url(#lightDeepShadow)"
            opacity="0.9"
          />

          {/* Specular curved highlights along ribbon ridges */}
          <path
            d="M-50,1080 C350,930 750,700 1200,460 C1600,240 1850,60 2050,-40"
            stroke="url(#lightSpecularLine)"
            strokeWidth="4"
            fill="none"
            opacity="0.9"
          />
          <path
            d="M580,-80 C930,140 1330,320 1700,560 C1900,690 2020,840 2150,1020"
            stroke="url(#lightSpecularLine)"
            strokeWidth="3"
            fill="none"
            opacity="0.75"
          />
        </svg>
      </div>

      {/* Dark Theme Abstract 3D Layered Wallpaper (High-Contrast Obsidian, Smoky Slate & Radiant Silver/White Ribbons - Matching Reference Image 2) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'linear-gradient(135deg, #07090C 0%, #0D1016 45%, #141820 100%)'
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
            {/* Radiant silver/white illuminated ribbon gradient */}
            <linearGradient id="darkSilverRibbon1" x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="30%" stopColor="#CBD5E1" stopOpacity="0.70" />
              <stop offset="65%" stopColor="#64748B" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#1E293B" stopOpacity="0.30" />
            </linearGradient>

            {/* Deep charcoal & obsidian base fold */}
            <linearGradient id="darkCharcoalRibbon2" x1="85%" y1="15%" x2="15%" y2="85%">
              <stop offset="0%" stopColor="#334155" stopOpacity="0.80" />
              <stop offset="45%" stopColor="#1E242E" stopOpacity="0.85" />
              <stop offset="85%" stopColor="#0F1318" stopOpacity="0.90" />
              <stop offset="100%" stopColor="#07090C" stopOpacity="0.95" />
            </linearGradient>

            {/* Glowing mid-ribbon passing right behind sidebar */}
            <linearGradient id="darkSidebarRibbon3" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.65" />
              <stop offset="40%" stopColor="#94A3B8" stopOpacity="0.50" />
              <stop offset="75%" stopColor="#475569" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#1E242E" stopOpacity="0.10" />
            </linearGradient>

            {/* Crisp metallic specular edge line */}
            <linearGradient id="darkSpecularEdge" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#E2E8F0" stopOpacity="0.70" />
              <stop offset="70%" stopColor="#94A3B8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.0" />
            </linearGradient>

            <filter id="darkDeepShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="-15" dy="24" stdDeviation="35" floodColor="#000000" floodOpacity="0.75" />
            </filter>

            <filter id="darkAmbientGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="80" />
            </filter>
          </defs>

          {/* Ambient lighting glows */}
          <circle cx="1680" cy="180" r="500" fill="#94A3B8" opacity="0.22" filter="url(#darkAmbientGlow)" />
          <circle cx="150" cy="500" r="450" fill="#CBD5E1" opacity="0.18" filter="url(#darkAmbientGlow)" />
          <circle cx="800" cy="900" r="400" fill="#1E293B" opacity="0.35" filter="url(#darkAmbientGlow)" />

          {/* Sweeping diagonal base curve from bottom-left to top-right */}
          <path
            d="M-200,1200 C300,1080 700,820 1150,560 C1550,340 1850,120 2150,-100 L2150,1200 Z"
            fill="url(#darkCharcoalRibbon2)"
            filter="url(#darkDeepShadow)"
          />

          {/* High-visibility radiant silver ribbon sweeping from top-right across center */}
          <path
            d="M580,-140 C950,80 1350,260 1720,500 C1900,630 2020,800 2150,960 L2150,-140 Z"
            fill="url(#darkSilverRibbon1)"
            filter="url(#darkDeepShadow)"
          />

          {/* Prominent bright silver ribbon passing right behind the sidebar (mid-left) matching Image 2 */}
          <path
            d="M-200,360 C150,420 550,520 950,700 C1350,880 1750,980 2150,1050 L2150,1180 L-200,1180 Z"
            fill="url(#darkSidebarRibbon3)"
            filter="url(#darkDeepShadow)"
          />

          {/* Luminous 3D specular highlight along upper ribbon ridge */}
          <path
            d="M600,-120 C970,100 1370,280 1740,520 C1920,640 2030,810 2150,940"
            stroke="url(#darkSpecularEdge)"
            strokeWidth="3.5"
            fill="none"
            opacity="0.9"
          />

          {/* Luminous 3D specular highlight along central ribbon ridge */}
          <path
            d="M-50,820 C350,680 850,440 1350,250 C1650,150 1850,30 2050,-40"
            stroke="url(#darkSpecularEdge)"
            strokeWidth="3"
            fill="none"
            opacity="0.8"
          />

          {/* Specular crest passing through sidebar zone */}
          <path
            d="M-150,380 C180,440 580,540 980,720 C1360,900 1760,990 2080,1050"
            stroke="url(#darkSpecularEdge)"
            strokeWidth="2.5"
            fill="none"
            opacity="0.75"
          />
        </svg>
      </div>
    </div>
  );
}
