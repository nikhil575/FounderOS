import React from 'react';

interface PremiumAppIconProps {
  name: string;
  iconSymbol: string;
  className?: string;
}

export default function PremiumAppIcon({ name, iconSymbol, className = 'w-11 h-11' }: PremiumAppIconProps) {
  const normName = name.toLowerCase();

  const isHealthyMe = normName.includes('healthy');
  const isLifesum = normName.includes('lifesum');
  const isFitAi = normName.includes('fitai') || normName.includes('workout') || normName.includes('planner');
  const isPocketRpg = normName.includes('pocket') || normName.includes('rpg') || normName.includes('guild') || normName.includes('hero');
  const isGameName = !isPocketRpg && (normName.includes('dash') || normName.includes('quest') || normName.includes('runner') || normName.includes('cyber') || normName.includes('game') || normName.includes('synth'));

  // 1. HEALTHYME APP STORE LOGO - Professional Heart & Diagnosis Grid
  if (isHealthyMe) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center text-white transition-all duration-500 rounded-2xl ${className} bg-gradient-to-br from-rose-500 via-rose-600 to-orange-400 group-hover:scale-105 group-hover:rotate-[-2deg]`}
        style={{
          boxShadow: `
            0 10px 24px -4px rgba(244, 63, 94, 0.45),
            inset 0 2.5px 4px rgba(255, 255, 255, 0.5),
            inset 0 -2.5px 4px rgba(0, 0, 0, 0.2)
          `,
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full text-white" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#ffe4e6" />
            </linearGradient>
            <linearGradient id="glowPulse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#fff" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          {/* Concentric rings represent fitness diagnostic rays */}
          <circle cx="50" cy="50" r="35" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="50" cy="50" r="28" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          
          {/* Subtle heartbeat medical spline trace */}
          <path 
            d="M 15,50 H 35 L 40,32 L 46,68 L 52,44 L 56,54 L 60,50 H 85" 
            stroke="url(#glowPulse)" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />

          {/* Premium overlapping heart geometry logo shape */}
          <g className="group-hover:scale-110 transition-transform duration-300 origin-center">
            {/* Glossy heart petal 1 */}
            <path 
              d="M 50,68 C 50,68 28,52 28,38 C 28,28 36,22 45,22 C 50,22 50,28 50,28 C 50,28 50,22 55,22 C 64,22 72,28 72,38 C 72,52 50,68 50,68 Z" 
              fill="url(#heartGrad)" 
              style={{ filter: 'drop-shadow(0 4px 8px rgba(190, 24, 74, 0.4))' }}
            />
            {/* Inner dynamic athletic cross icon */}
            <path d="M 45,38 H 55 M 50,33 V 43" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* App store glass reflective layer */}
          <path d="M 0,0 L 100,0 L 100,45 L 0,76 Z" fill="rgba(255,255,255,0.18)" pointerEvents="none" />
        </svg>
        <div className="absolute inset-px rounded-[14px] border border-white/20 pointer-events-none" />
      </div>
    );
  }

  // 2. POCKET RPG: HERO GUILD - Authentic Medieval Combat Shield & Sword Logo
  // (Precisely matches the attached high-fidelity design from Play Store)
  if (isPocketRpg) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center transition-all duration-500 rounded-2xl ${className} bg-[#060608] hover:scale-105 hover:rotate-[1deg]`}
        style={{
          boxShadow: `
            0 14px 34px -4px rgba(220, 150, 40, 0.5),
            0 2px 18px rgba(0, 0, 0, 0.9),
            inset 0 3px 6px rgba(255, 220, 150, 0.25)
          `,
          border: '1.5px solid rgba(139, 92, 26, 0.5)'
        }}
      >
        <div className="absolute inset-0 bg-radial-gradient" style={{ background: 'radial-gradient(circle at 50% 50%, #291a0c 0%, #060608 85%)' }} />

        {/* Ambient hot sparks and embers in background */}
        <div className="absolute inset-x-0 bottom-0 top-[20%] opacity-40 pointer-events-none">
          <div className="absolute w-1 h-1 bg-amber-400 rounded-full blur-[0.5px] top-[10%] left-[25%] animate-pulse" />
          <div className="absolute w-1.5 h-1.5 bg-orange-500 rounded-full blur-[0.5px] top-[40%] right-[18%] animate-bounce" />
          <div className="absolute w-1 h-1 bg-yellow-400 rounded-full blur-[0.5px] bottom-[25%] left-[45%] animate-pulse" />
          <div className="absolute w-2 h-2 bg-red-600 rounded-full blur-[1px] bottom-[10%] right-[35%] animate-bounce" />
        </div>

        <svg viewBox="0 0 100 100" className="w-full h-full text-white z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {/* Rich authentic metallic golds */}
            <linearGradient id="goldRelief" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffeeaa" />
              <stop offset="25%" stopColor="#d99726" />
              <stop offset="50%" stopColor="#a16207" />
              <stop offset="75%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#713f12" />
            </linearGradient>

            {/* Solid shield dark steel backplates */}
            <linearGradient id="shieldBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#374151" />
              <stop offset="40%" stopColor="#1f2937" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>

            {/* Bright polished silver/concrete metallics */}
            <linearGradient id="silverPlate" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f3f4f6" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>

            {/* Glowing cyan magical power stone */}
            <linearGradient id="gemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>

            {/* Black inserts for the metallic RPG letters */}
            <linearGradient id="rpgInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e1b18" />
              <stop offset="100%" stopColor="#0a0502" />
            </linearGradient>
            
            {/* Soft shadow filter representing premium status */}
            <filter id="epicShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.95" />
            </filter>
            <filter id="neonBlueGlow">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Group handling all weapon and crest components */}
          <g className="group-hover:scale-[1.03] transition-transform duration-500 origin-center" filter="url(#epicShadow)">
            
            {/* SWORD (Behind Shield) */}
            {/* Sword Pommel & Grip */}
            <path d="M 50,4 L 54,9 L 50,14 L 46,9 Z" fill="url(#goldRelief)" stroke="#451a03" strokeWidth="0.8" />
            {/* Spiral grip wraps */}
            <rect x="48" y="14" width="4" height="11" rx="1.5" fill="#1e1b18" stroke="url(#goldRelief)" strokeWidth="0.5" />
            
            {/* Sword Majestic Crossguard */}
            <path 
              d="M 33,23 
                 C 37,23 44,21 44,24 
                 L 45,26 L 50,28 L 55,26 L 56,24 
                 C 56,21 63,23 67,23 
                 C 68,25 61,29 55,29 
                 L 50,33 L 45,29 
                 C 39,29 32,25 33,23 Z" 
              fill="url(#goldRelief)" 
              stroke="#451a03" 
              strokeWidth="0.8" 
            />
            {/* Embedded Cyan Magic Gem in Crossguard */}
            <polygon points="50,22 53,25 50,28 47,25" fill="url(#gemGrad)" stroke="#ffffff" strokeWidth="0.5" filter="url(#neonBlueGlow)" />

            {/* Sword Blade (Lower extremity tip extending at bottom) */}
            <path d="M 48,78 L 52,78 L 50,89 Z" fill="url(#silverPlate)" stroke="#111827" strokeWidth="0.8" />
            <line x1="50" y1="78" x2="50" y2="87" stroke="#94a3b8" strokeWidth="0.5" />

            {/* EPIC BATTLE SHIELD BASE (Aggressive geometry like the reference image) */}
            <path 
              d="M 50,19 
                 L 75,22 L 79,42 L 72,66 
                 C 65,77 54,82 50,84 
                 C 46,82 35,77 28,66 
                 L 21,42 L 25,22 Z" 
              fill="url(#shieldBaseGrad)" 
              stroke="url(#goldRelief)" 
              strokeWidth="1.8" 
              strokeLinejoin="round" 
            />

            {/* Detailed textured background crest markings inside Shield */}
            <path d="M 50,20 V 82" stroke="#4b5563" strokeWidth="1" strokeDasharray="3 2" />
            <path d="M 28,26 L 72,26 M 26,38 L 74,38" stroke="#1f2937" strokeWidth="1.5" opacity="0.6" />

            {/* Sharp Winged Iron Guards on Left & Right sides of the crest */}
            {/* Left wing ornament */}
            <path 
              d="M 20,38 
                 L 14,35 L 12,46 L 16,52 
                 L 23,45" 
              fill="url(#silverPlate)" 
              stroke="#1e293b" 
              strokeWidth="1" 
              strokeLinejoin="round" 
            />
            <path d="M 14,35 L 20,41" stroke="#475569" strokeWidth="1" />
            {/* Right wing ornament */}
            <path 
              d="M 80,38 
                 L 86,35 L 88,46 L 84,52 
                 L 77,45" 
              fill="url(#silverPlate)" 
              stroke="#1e293b" 
              strokeWidth="1" 
              strokeLinejoin="round" 
            />
            <path d="M 86,35 L 80,41" stroke="#475569" strokeWidth="1" />

            {/* TEXT EMBLEMS LAYERING (Recreates physical metallic letter effects) */}
            
            {/* 1. "POCKET" Silver relief text block */}
            <g transform="translate(0, 1)">
              {/* Thick dark back shadow */}
              <text x="50" y="47" textAnchor="middle" fill="#000" stroke="#000" strokeWidth="4" className="font-extrabold select-none" style={{ fontSize: '12.5px', letterSpacing: '4px', fontFamily: '"Impact", "Arial Black", sans-serif' }}>
                POCKET
              </text>
              {/* Main silver gradient fill */}
              <text x="50" y="47" textAnchor="middle" fill="url(#silverPlate)" stroke="#334155" strokeWidth="1" className="font-extrabold select-none" style={{ fontSize: '12.5px', letterSpacing: '4px', fontFamily: '"Impact", "Arial Black", sans-serif' }}>
                POCKET
              </text>
            </g>

            {/* 2. "RPG" Golden-Brass 3D beveled block letters */}
            <g transform="translate(0, 1)">
              {/* Massive back underlay block shadow */}
              <text x="50" y="69" textAnchor="middle" fill="#000" stroke="#000" strokeWidth="6" className="font-black select-none" style={{ fontSize: '23px', letterSpacing: '1px', fontWeight: '950', fontFamily: '"Impact", "Arial Black", sans-serif' }}>
                RPG
              </text>
              {/* Outer gold block border */}
              <text x="50" y="69" textAnchor="middle" fill="url(#goldRelief)" stroke="#451a03" strokeWidth="2.5" strokeLinejoin="round" className="font-black select-none" style={{ fontSize: '23px', letterSpacing: '1px', fontWeight: '950', fontFamily: '"Impact", "Arial Black", sans-serif' }}>
                RPG
              </text>
              {/* Inner dark metal central core for dual contrast look */}
              <text x="49.8" y="68.2" textAnchor="middle" fill="url(#rpgInner)" className="font-black select-none" style={{ fontSize: '21.5px', letterSpacing: '1px', fontWeight: '950', fontFamily: '"Impact", "Arial Black", sans-serif' }}>
                RPG
              </text>
            </g>

            {/* 3. "HERO GUILD" letterings arranged at the lower brass section */}
            <g transform="translate(0, 2)">
              {/* Solid high-contrast back outline */}
              <text x="50" y="78" textAnchor="middle" fill="#000" stroke="#000" strokeWidth="2" className="font-bold select-none" style={{ fontSize: '5.2px', letterSpacing: '3.6px', fontWeight: '900', fontFamily: 'sans-serif' }}>
                HERO GUILD
              </text>
              {/* High-visibility golden main fill */}
              <text x="50" y="78" textAnchor="middle" fill="#fbbf24" className="font-bold select-none" style={{ fontSize: '5.2px', letterSpacing: '3.6px', fontWeight: '900', fontFamily: 'sans-serif' }}>
                HERO GUILD
              </text>
            </g>

          </g>

          {/* Golden star highlights representing rare magical items */}
          <polygon points="27,15 29,17 27,19 25,17" fill="#fef08a" className="animate-ping" style={{ animationDuration: '3s' }} />
          <polygon points="73,14 74.5,15.5 73,17 71.5,15.5" fill="#fef08a" className="animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.8s' }} />
          <polygon points="51,2 51.5,4 51,6 50.5,4" fill="#22d3ee" className="animate-pulse" />

          {/* Refractive high-polish top sheen curve */}
          <path d="M 0,0 L 100,0 L 100,32 C 60,42 40,25 0,38 Z" fill="rgba(255,255,255,0.11)" pointerEvents="none" />
        </svg>

        {/* Real physical glass metallic outer border */}
        <div className="absolute inset-px rounded-[14px] border border-white/10 pointer-events-none" />
      </div>
    );
  }

  // 3. FITAI: WORKOUT PLANNER - Ultra-Creative Luxury High-End AI Fitness Coach Logo
  // (State-of-the-art designer layout fusing AI connectivity nodes with energetic active wellness lines)
  if (isFitAi) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center transition-all duration-500 rounded-2xl ${className} bg-[#0b0c16] hover:scale-105 hover:rotate-[-1deg]`}
        style={{
          boxShadow: `
            0 12px 28px -4px rgba(79, 70, 229, 0.45),
            0 2px 12px rgba(244, 63, 94, 0.25),
            inset 0 2.5px 5px rgba(255, 255, 255, 0.15)
          `,
          border: '1.5px solid rgba(79, 70, 229, 0.35)'
        }}
      >
        {/* Abstract luxury energetic cyber background */}
        <div className="absolute inset-0 bg-radial-gradient opacity-80" style={{ background: 'radial-gradient(circle at 50% 30%, #1c1530 0%, #0b0c16 85%)' }} />

        {/* Floating background fitness progress circles representing loops */}
        <div className="absolute w-[80%] h-[80%] rounded-full border border-indigo-500/10 pointer-events-none animate-[spin_25s_linear_infinite]" />
        <div className="absolute w-[60%] h-[60%] rounded-full border border-rose-500/10 pointer-events-none animate-[spin_15s_linear_infinite_reverse]" />

        {/* Neural AI networking connectors overlay */}
        <svg viewBox="0 0 100 100" className="w-full h-full text-white z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {/* Hot energetic gradients for power & workout streaks */}
            <linearGradient id="cyberThunder" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f43f5e" /> {/* Rose 500 */}
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#f97316" /> {/* Orange 500 */}
            </linearGradient>

            <linearGradient id="aiPrism" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" /> {/* Indigo 500 */}
              <stop offset="50%" stopColor="#8b5cf6" /> {/* Violet 500 */}
              <stop offset="100%" stopColor="#ec4899" /> {/* Pink 500 */}
            </linearGradient>

            <linearGradient id="glassTopSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
              <stop offset="40%" stopColor="#ffffff" stopOpacity="0.05" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </linearGradient>

            {/* Glow for high intensity athletic lighting */}
            <filter id="athleticGlow">
              <feGaussianBlur stdDeviation="2.2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* AI Neural connections matrix dots */}
          <g opacity="0.25">
            <line x1="20" y1="20" x2="35" y2="45" stroke="#818cf8" strokeWidth="0.5" />
            <line x1="80" y1="20" x2="65" y2="45" stroke="#818cf8" strokeWidth="0.5" />
            <line x1="50" y1="75" x2="35" y2="45" stroke="#f43f5e" strokeWidth="0.5" />
            <line x1="50" y1="75" x2="65" y2="45" stroke="#f43f5e" strokeWidth="0.5" />
            <line x1="35" y1="45" x2="65" y2="45" stroke="#f43f5e" strokeWidth="0.5" />

            <circle cx="20" cy="20" r="1.5" fill="#818cf8" />
            <circle cx="80" cy="20" r="1.5" fill="#818cf8" />
            <circle cx="35" cy="45" r="2" fill="#818cf8" />
            <circle cx="65" cy="45" r="2" fill="#818cf8" />
            <circle cx="50" cy="75" r="2" fill="#f43f5e" className="animate-ping" />
          </g>

          {/* CORE GEOMETRIC WELLNESS LOGO SHAPE */}
          <g className="group-hover:scale-107 transition-transform duration-300 origin-center" filter="url(#athleticGlow)">
            {/* Left Indigo-violet abstract muscular bio wave line */}
            <path 
              d="M 33,65 C 33,65 24,50 30,32 C 34,22 46,16 50,16 C 50,16 41,26 42,42 C 43,54 50,65 50,65 Z" 
              fill="url(#aiPrism)" 
              opacity="0.9"
            />
            {/* Right Rose-Orange energetic dynamic thunder line */}
            <path 
              d="M 67,65 C 67,65 76,50 70,32 C 66,22 54,16 50,16 C 50,16 59,26 58,42 C 57,54 50,65 50,65 Z" 
              fill="url(#cyberThunder)" 
              opacity="0.95"
            />

            {/* Inner dynamic core athletic spark representing peak power */}
            <path 
              d="M 50,23 L 53,38 L 47,43 L 52,58 L 46,62 L 49,47 L 44,43 Z" 
              fill="#ffffff" 
              style={{ filter: 'drop-shadow(0 2px 4px rgba(244, 63, 94, 0.6))' }} 
            />
          </g>

          {/* Diagnostic telemetry points around the margins */}
          <text x="8" y="93" fill="#6366f1" opacity="0.4" style={{ fontSize: '4.5px', fontFamily: 'monospace', fontWeight: 'bold' }}>AI_ACTIVE</text>
          <text x="74" y="93" fill="#f43f5e" opacity="0.4" style={{ fontSize: '4.5px', fontFamily: 'monospace', fontWeight: 'bold' }}>SYS_100%</text>

          {/* Beautiful curved glass reflection layer */}
          <path d="M 0,0 L 100,0 L 100,38 C 60,48 40,30 0,42 Z" fill="url(#glassTopSheen)" pointerEvents="none" />
        </svg>

        {/* Metallic glossy framing */}
        <div className="absolute inset-px rounded-[14px] border border-white/10 pointer-events-none" />
      </div>
    );
  }

  // 4. LIFESUM APP STORE LOGO - Professional Overlapping Leaf & Fresh Apple Aesthetic
  if (isLifesum) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center text-white transition-all duration-500 rounded-2xl ${className} bg-white group-hover:scale-105 group-hover:rotate-[2deg]`}
        style={{
          boxShadow: `
            0 10px 24px -4px rgba(16, 185, 129, 0.22),
            inset 0 3px 6px rgba(255, 255, 255, 1),
            inset 0 -2.5px 4px rgba(0, 0, 0, 0.06)
          `,
          border: '1.5px solid rgba(240, 240, 240, 0.9)'
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {/* Lifesum Fresh Lime to Forest Green Gradients */}
            <linearGradient id="lifesumGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a3e635" /> {/* Lime 400 */}
              <stop offset="100%" stopColor="#10b981" /> {/* Emerald 500 */}
            </linearGradient>
            <linearGradient id="lifesumGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4ade80" /> {/* Green 400 */}
              <stop offset="100%" stopColor="#047857" /> {/* Emerald 700 */}
            </linearGradient>
            <linearGradient id="appleSheen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Organic circular background health progress tracks */}
          <circle cx="50" cy="53" r="32" stroke="#f0fdf4" strokeWidth="6" />
          <circle cx="50" cy="53" r="32" stroke="#dcfce7" strokeWidth="3" strokeDasharray="65 100" strokeLinecap="round" />

          {/* Realistic Layered Leaf of Lifesum signature icon */}
          <g className="group-hover:animate-yoga-float transition-all duration-500 origin-center">
            {/* Background petal deep green leaf */}
            <path 
              d="M 50,22 C 34,22 28,38 31,52 C 35,66 50,78 50,78 C 50,78 65,66 69,52 C 72,38 66,22 50,22 Z" 
              fill="url(#lifesumGrad2)" 
              opacity="0.85"
            />
            {/* Foreground overlapping energetic lime leaf segment */}
            <path 
              d="M 50,22 C 40,22 34,32 35,46 C 36,58 50,72 50,72 C 50,72 55,62 58,52 C 61,40 58,22 50,22 Z" 
              fill="url(#lifesumGrad1)" 
              style={{ filter: 'drop-shadow(0 4px 8px rgba(16, 185, 129, 0.35))' }}
            />
            
            {/* Organic white central health tracking vein star */}
            <path d="M 50,30 V 48 L 44,53 M 50,44 L 54,48" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Sleek Play Store Apple-style curved gloss mask */}
          <path d="M 0,0 L 100,0 L 100,42 C 60,55 30,35 0,42 Z" fill="url(#appleSheen)" opacity="0.35" pointerEvents="none" />
        </svg>
        <div className="absolute inset-px rounded-[14px] border border-white/60 pointer-events-none" />
      </div>
    );
  }

  // 5. SYNTH DASH VECTOR GRAPHICS LOGO - Real high-fidelity sports retrowave runner
  if (isGameName) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center text-white transition-all duration-500 rounded-2xl ${className} bg-[#020617] group-hover:scale-107 group-hover:rotate-[3deg]`}
        style={{
          boxShadow: `
            0 12px 28px -4px rgba(236, 72, 153, 0.55),
            0 2px 14px rgba(6, 182, 212, 0.38),
            inset 0 2px 5px rgba(255, 255, 255, 0.15)
          `,
        }}
      >
        <div className="absolute inset-0.5 rounded-[14px] overflow-hidden flex items-center justify-center bg-[#010410]">
          <svg viewBox="0 0 100 100" className="w-full h-full text-white" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              {/* Vibrant Synth Dash Retrowave Sun Gradient */}
              <linearGradient id="synthSunGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" /> {/* Cyan */}
                <stop offset="35%" stopColor="#06b6d4" /> {/* Deep Cyber Blue */}
                <stop offset="68%" stopColor="#d946ef" /> {/* Neon Fuchsia */}
                <stop offset="100%" stopColor="#ec4899" /> {/* Hot Pink */}
              </linearGradient>
              
              {/* Gloss highlight gradient */}
              <linearGradient id="retroSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
                <stop offset="45%" stopColor="rgba(255,255,255,0.05)" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>

            {/* Glowing Retrowave Sun with speed cut slices */}
            <g className="group-hover:scale-105 transition-transform duration-500 origin-center">
              {/* Ambient neon back shadow */}
              <circle cx="50" cy="46" r="29" fill="url(#synthSunGrad)" opacity="0.85" style={{ filter: 'blur(1.5px)' }} />
              <circle cx="50" cy="46" r="28" fill="url(#synthSunGrad)" />

              {/* Horizontal slices cutting precisely like the uploaded logo */}
              <rect x="15" y="30" width="70" height="2" fill="#010410" />
              <rect x="15" y="36" width="70" height="2.5" fill="#010410" />
              <rect x="15" y="43" width="70" height="3" fill="#010410" />
              <rect x="15" y="51" width="70" height="3.6" fill="#010410" />
              <rect x="15" y="60" width="70" height="4.2" fill="#010410" />
            </g>

            {/* Retro speed motion wind lines */}
            <path d="M 5,42 H 28" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <path d="M 8,50 H 34" stroke="#d946ef" strokeWidth="2.0" strokeLinecap="round" opacity="0.5" />
            <path d="M 12,58 H 31" stroke="#ec4899" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
            <path d="M 14,34 H 25" stroke="#22d3ee" strokeWidth="1.0" strokeLinecap="round" opacity="0.3" />

            {/* Dynamic Running Athlete Silhouette */}
            <g className="group-hover:animate-game-tilt transition-all duration-300 transform origin-center">
              {/* Thrust back-leg motion glow */}
              <path d="M 34,56 L 24,64 L 21,67 L 26,67 L 36,58 Z" fill="#ec4899" opacity="0.7" />

              {/* Precise vector paths for athletic sprinting posture */}
              <path 
                d="M 43,30 
                   C 45,26 49,25 51,27 
                   C 53,29 55,32 53,35 
                   C 52,37 49,39 47,39 
                   C 45,39 41,41 39,44 
                   L 33,51 L 35,56 
                   L 45,64 C 46,65 48,63 49,62 
                   L 41,54 L 47,46 
                   L 56,40 C 59,38 62,41 63,43 
                   L 66,47 L 69,46 
                   L 64,39 C 61,35 57,34 52,36 
                   L 47,40 L 44,34 Z" 
                fill="#010410" 
                stroke="#20dbf5" 
                strokeWidth="1.5"
                strokeLinejoin="round"
              />

              {/* Energy suit muscle vector details */}
              <path d="M 45,40 L 50,37 L 46,44 Z" fill="#d946ef" />
              <path d="M 37,48 L 42,43 L 35,51 Z" fill="#22d3ee" />

              {/* Bright Cyan Glowing Visor strip */}
              <path 
                d="M 53,30 L 57,32 L 55,34 L 51,32 Z" 
                fill="#00ffff" 
                style={{ filter: 'drop-shadow(0 0 3px #00ffff)' }}
              />

              {/* Front pumping muscular athletic arm */}
              <path d="M 51,36 L 59,36 L 63,41" stroke="#010410" strokeWidth="3" strokeLinecap="round" />
              <path d="M 51,36 L 59,36 L 63,41" stroke="#22d3ee" strokeWidth="1.2" strokeLinecap="round" />
            </g>

            {/* Glowing speed lightning particles */}
            <circle cx="68" cy="30" r="1" fill="#22d3ee" className="animate-ping" />
            <circle cx="75" cy="55" r="1.2" fill="#d946ef" className="animate-ping" style={{ animationDelay: '0.5s' }} />

            {/* Beautiful real physical glass reflection */}
            <path d="M 0,0 L 100,0 L 100,45 L 0,82 Z" fill="url(#retroSheen)" pointerEvents="none" />
          </svg>
        </div>
        <div className="absolute inset-px rounded-[14px] border border-white/10 pointer-events-none" />
      </div>
    );
  }

  // DEFAULT/GENERIC FALLBACK
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center text-white transition-all duration-300 rounded-2xl ${className} bg-gradient-to-tr from-indigo-600 to-violet-700 group-hover:scale-105`}
      style={{
        boxShadow: `
          0 8px 20px -4px rgba(79, 70, 229, 0.4),
          inset 0 1.5px 3px rgba(255, 255, 255, 0.4),
          inset 0 -1.5px 3px rgba(0, 0, 0, 0.15)
        `,
      }}
    >
      <div 
        className="absolute inset-0 pointer-events-none mix-blend-overlay bg-gradient-to-b from-white/30 via-transparent to-black/20"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 40%, 0 75%)' }}
      />
      <div className="absolute inset-px rounded-[14px] border border-white/15 pointer-events-none" />

      {/* Modern fallback glyph */}
      <div className="z-10 group-hover:scale-110 transition-transform flex items-center justify-center text-white">
        <svg viewBox="0 0 24 24" size={20} className="w-5 h-5 stroke-[2.5]" stroke="currentColor" fill="none">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
        </svg>
      </div>
    </div>
  );
}
