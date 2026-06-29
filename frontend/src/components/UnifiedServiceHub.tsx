import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useSpring } from 'motion/react';
import { 
  Rocket, 
  Smartphone, 
  Star, 
  Target, 
  Key, 
  Brain, 
  TrendingUp, 
  Layers, 
  Sparkles, 
  ChevronRight 
} from 'lucide-react';

interface FeatureCard {
  id: 'workspace' | 'intelligence';
  tag: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  activeColor: string;
  gradient: string;
  associatedModules: string[];
}

interface SatelliteModule {
  id: string;
  label: string;
  icon: React.ReactNode;
  x: number; // 3D offset relative to center
  y: number;
  color: string;
  glowColor: string;
}

export default function UnifiedServiceHub() {
  const [activeTab, setActiveTab] = useState<'workspace' | 'intelligence'>('workspace');
  const stageRef = useRef<HTMLDivElement>(null);

  const [windowWidth, setWindowWidth] = useState(1200);

  React.useEffect(() => {
    setWindowWidth(window.innerWidth);
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;
  const scaleMultiplier = isMobile ? 0.70 : (isTablet ? 0.85 : 1.0);

  // High-performance spring configs for instant response without cursor lag
  const rotateX = useSpring(0, { stiffness: 120, damping: 28 });
  const rotateY = useSpring(0, { stiffness: 120, damping: 28 });
  const rectRef = useRef<DOMRect | null>(null);

  const handleMouseEnter = () => {
    if (stageRef.current) {
      rectRef.current = stageRef.current.getBoundingClientRect();
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    let rect = rectRef.current;
    if (!rect) {
      if (!stageRef.current) return;
      rect = stageRef.current.getBoundingClientRect();
      rectRef.current = rect;
    }
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;
    
    // Scale movement to keep tilt highly refined and comfortable (Apple style)
    rotateX.set(-mouseY / 22);
    rotateY.set(mouseX / 26);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    rectRef.current = null;
  };

  // Two high-impact feature cards on the left
  const featureCards: FeatureCard[] = [
    {
      id: 'workspace',
      tag: 'WORKSPACE',
      title: 'One Platform For Everything',
      description: 'Launch, manage, optimize and grow every app from one workspace.',
      icon: <Layers className="w-5 h-5" />,
      activeColor: '#8b5cf6', // Violet
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
      associatedModules: ['launch', 'manage', 'metadata']
    },
    {
      id: 'intelligence',
      tag: 'AI INTELLIGENCE',
      title: 'Actionable Insights',
      description: 'AI-powered keyword, review, competitor and growth recommendations.',
      icon: <Sparkles className="w-5 h-5" />,
      activeColor: '#6366f1', // Indigo
      gradient: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
      associatedModules: ['reviews', 'competitors', 'keywords', 'growth']
    }
  ];

  // Restored 7 Surrounding connected capability modules around the center
  const satelliteModules: SatelliteModule[] = [
    {
      id: 'launch',
      label: 'Launch Studio',
      icon: <Rocket className="w-3 h-3" />,
      x: -150,
      y: -115,
      color: '#8b5cf6',
      glowColor: 'rgba(139, 92, 246, 0.45)'
    },
    {
      id: 'manage',
      label: 'App Management',
      icon: <Smartphone className="w-3 h-3" />,
      x: 150,
      y: -115,
      color: '#6366f1',
      glowColor: 'rgba(99, 102, 241, 0.45)'
    },
    {
      id: 'reviews',
      label: 'Review Intelligence',
      icon: <Star className="w-3 h-3" />,
      x: -195,
      y: 0,
      color: '#eab308',
      glowColor: 'rgba(234, 179, 8, 0.4)'
    },
    {
      id: 'competitors',
      label: 'Competitor Intelligence',
      icon: <Target className="w-3 h-3" />,
      x: 195,
      y: 0,
      color: '#3b82f6',
      glowColor: 'rgba(59, 130, 246, 0.4)'
    },
    {
      id: 'keywords',
      label: 'Keyword Intelligence',
      icon: <Key className="w-3 h-3" />,
      x: -145,
      y: 115,
      color: '#a855f7',
      glowColor: 'rgba(168, 85, 247, 0.4)'
    },
    {
      id: 'metadata',
      label: 'Metadata Optimization',
      icon: <Brain className="w-3 h-3" />,
      x: 0,
      y: -165,
      color: '#d946ef',
      glowColor: 'rgba(217, 70, 239, 0.4)'
    },
    {
      id: 'growth',
      label: 'Growth Intelligence',
      icon: <TrendingUp className="w-3 h-3" />,
      x: 145,
      y: 115,
      color: '#10b981',
      glowColor: 'rgba(16, 185, 129, 0.4)'
    }
  ];

  const currentTabInfo = featureCards.find(c => c.id === activeTab) || featureCards[0];

  return (
    <div className="glass-card p-6 md:p-12 rounded-[3.5rem] bg-gradient-to-br from-white/95 via-purple-50/10 to-slate-50/90 border border-white/80 shadow-[0_25px_60px_-15px_rgba(139,92,246,0.05)] relative overflow-hidden">
      {/* Soft elegant ambient background glowing gradient layers */}
      <div className="absolute top-[-25%] left-[-15%] w-[60%] h-[60%] bg-gradient-to-tr from-purple-400/10 to-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-25%] right-[-15%] w-[60%] h-[60%] bg-gradient-to-bl from-pink-400/8 to-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Embedded CSS for premium hardware-accelerated fluid motion without cursor lag */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -100;
          }
        }
        @keyframes float-slow-1 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-4px) translateX(2px) rotate(0.5deg); }
        }
        @keyframes float-slow-2 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-6px) translateX(-2px) rotate(-0.5deg); }
        }
        @keyframes float-slow-3 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-5px) translateX(3px) rotate(0.8deg); }
        }
        @keyframes float-slow-4 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-3px) translateX(-3px) rotate(-0.8deg); }
        }
        @keyframes float-slow-5 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-5px) translateX(1px) rotate(0.3deg); }
        }
        @keyframes float-slow-6 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-6px) translateX(2px) rotate(-0.4deg); }
        }
        @keyframes float-slow-7 {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          50% { transform: translateY(-4px) translateX(-2px) rotate(0.6deg); }
        }
        @keyframes breathing-glow {
          0%, 100% { transform: scale(1); opacity: 0.25; }
          50% { transform: scale(1.1); opacity: 0.45; }
        }
        @keyframes particle-drift {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          50% { opacity: 0.4; }
          100% { transform: translateY(-35px) translateX(15px); opacity: 0; }
        }
        .animate-float-1 { animation: float-slow-1 7s ease-in-out infinite; }
        .animate-float-2 { animation: float-slow-2 8s ease-in-out infinite; }
        .animate-float-3 { animation: float-slow-3 9s ease-in-out infinite; }
        .animate-float-4 { animation: float-slow-4 7.5s ease-in-out infinite; }
        .animate-float-5 { animation: float-slow-5 8.5s ease-in-out infinite; }
        .animate-float-6 { animation: float-slow-6 9.5s ease-in-out infinite; }
        .animate-float-7 { animation: float-slow-7 6.5s ease-in-out infinite; }
        .animate-breathing { animation: breathing-glow 6s ease-in-out infinite; }
        .will-change-transform { will-change: transform; }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center relative z-10">
        
        {/* Left Column: Wording, Heading & premium cards */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full space-y-8">
          <div>
            {/* Ultra-premium glass pill tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/15 text-purple-700 mb-6 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
              <span className="text-[10px] uppercase font-mono font-black tracking-[0.18em]">Unified Commander</span>
            </div>
            
            {/* Title with requested text and gradients */}
            <h2 className="font-headline text-3xl sm:text-4xl font-black text-slate-900 tracking-normal leading-none mb-3">
              One Platform.<br />Every App Solution.
            </h2>
            <div className="text-xl sm:text-2xl font-black bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-500 bg-clip-text text-transparent mb-4">
              Launch. Manage. Grow.
            </div>
            
            {/* Beautiful requested description */}
            <p className="text-sm sm:text-base text-slate-500 font-semibold leading-relaxed">
              FounderOS is the all-in-one AI workspace for app and game founders. Launch your app, manage every project, optimize ASO, monitor competitors, analyze reviews, discover keywords, track performance, and accelerate growth, all from one intelligent platform.
            </p>
          </div>

          {/* Premium Vertical Hub Selector */}
          <div className="space-y-4">
            {featureCards.map((card) => {
              const isActive = card.id === activeTab;
              return (
                <motion.div
                  key={card.id}
                  onClick={() => setActiveTab(card.id)}
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  className={`p-5 rounded-[1.75rem] border transition-all duration-300 cursor-pointer relative overflow-hidden ${
                    isActive
                      ? 'bg-white border-slate-950 border-1.5 shadow-[0_12px_32px_rgba(139,92,246,0.06)]'
                      : 'bg-white/40 border-slate-200/40 hover:bg-white/80 hover:border-purple-200/30'
                  }`}
                >
                  <div className="flex items-center gap-4 relative z-10">
                    {/* Glowing highlight anchor */}
                    {isActive && (
                      <motion.div 
                        layoutId="hub-active-accent"
                        className="absolute left-[-20px] top-0 bottom-0 w-[4px] rounded-r-md"
                        style={{ background: card.gradient }}
                      />
                    )}

                    {/* Luxurious glass frame around icons */}
                    <div 
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 border ${
                        isActive 
                          ? 'bg-purple-600 text-white border-transparent' 
                          : 'bg-white text-slate-400 border-slate-200/50'
                      }`}
                      style={{
                        boxShadow: isActive ? '0 8px 20px rgba(139,92,246,0.18)' : ''
                      }}
                    >
                      {card.icon}
                    </div>

                    {/* Feature card content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono font-black tracking-widest text-slate-400 uppercase">
                          {card.tag}
                        </span>
                      </div>
                      <h4 className={`text-base font-black truncate mt-0.5 transition-colors duration-300 ${isActive ? 'text-slate-950' : 'text-slate-700'}`}>
                        {card.title}
                      </h4>
                      <p className="text-xs text-slate-450 font-medium whitespace-normal mt-0.5 leading-relaxed">
                        {card.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <span className={`material-symbols-outlined text-base transition-all duration-300 ${isActive ? 'translate-x-1 text-purple-600 font-bold' : 'text-slate-300'}`}>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-purple-600 transition-colors" />
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Premium High-Gloss Frosted Purple 3D Stage with Looping Background Animation */}
        <div 
          ref={stageRef}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="hidden lg:flex lg:col-span-7 h-[460px] sm:h-[520px] rounded-[3rem] bg-[#0c051a] border border-purple-500/25 shadow-[0_30px_70px_-15px_rgba(139,92,246,0.15)] relative overflow-hidden items-center justify-center p-8 group/stage"
          style={{ perspective: '1200px' }}
        >
          {/* Cybernetic geometric details & Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.08),transparent_75%)] pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(139,92,246,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.035)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40 pointer-events-none" />

          {/* Premium Soft Breathing Glow Behind Centerpiece */}
          <div className="absolute w-72 h-72 rounded-full bg-purple-650/15 blur-[95px] animate-breathing pointer-events-none" />

          {/* Looping Premium Ambient Purple Gradient Blobs */}
          <motion.div 
            animate={{ 
              scale: [1, 1.25, 0.9, 1],
              x: [-30, 25, -15, -30],
              y: [-15, 20, -20, -15],
            }}
            transition={{ 
              duration: 12, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
            className="absolute top-10 left-10 w-64 h-64 rounded-full bg-purple-600/15 blur-[75px] pointer-events-none"
          />
          <motion.div 
            animate={{ 
              scale: [1.15, 0.9, 1.2, 1.15],
              x: [40, -30, 15, 40],
              y: [25, -15, 20, 25],
            }}
            transition={{ 
              duration: 14, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
            className="absolute bottom-10 right-10 w-72 h-72 rounded-full bg-indigo-600/15 blur-[85px] pointer-events-none"
          />

          {/* Ambient Premium Floating Particles */}
          {[...Array(12)].map((_, i) => (
            <div 
              key={i}
              className="absolute rounded-full pointer-events-none"
              style={{
                width: `${Math.random() * 3 + 1.5}px`,
                height: `${Math.random() * 3 + 1.5}px`,
                background: i % 3 === 0 ? '#8b5cf6' : i % 3 === 1 ? '#d946ef' : '#6366f1',
                top: `${Math.random() * 80 + 10}%`,
                left: `${Math.random() * 80 + 10}%`,
                opacity: 0.3,
                animation: `particle-drift ${Math.random() * 6 + 7}s linear infinite`,
                animationDelay: `${Math.random() * 4}s`,
              }}
            />
          ))}

          {/* Concentric orbital rings */}
          <div className="absolute w-[360px] h-[360px] rounded-full border border-purple-500/10 opacity-35 pointer-events-none animate-[spin_55s_linear_infinite]" />
          <div className="absolute w-[280px] h-[280px] rounded-full border border-dashed border-purple-400/10 opacity-25 pointer-events-none animate-[spin_35s_linear_infinite_reverse]" />

          {/* 3D perspective system */}
          <motion.div 
            style={{ 
              transformStyle: 'preserve-3d',
              rotateX,
              rotateY,
              perspective: '1200px'
            }}
            className="relative w-full h-full flex items-center justify-center pointer-events-auto will-change-transform"
          >
            {/* Iridescent background aura that changes color based on active mode */}
            <div 
              className="absolute w-64 h-64 rounded-full blur-[90px] opacity-25 transition-all duration-700 ease-out pointer-events-none"
              style={{
                background: currentTabInfo.gradient,
              }}
            />

            {/* Glowing Network Laser Paths (SVG) - Perfectly centered and sized 400x400 to prevent cutting */}
            <svg 
              viewBox="0 0 400 400" 
              className="absolute w-[400px] h-[400px] pointer-events-none z-0 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              <defs>
                <linearGradient id="laserGrad" x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
                  <stop offset="50%" stopColor="#d946ef" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.55" />
                </linearGradient>
              </defs>
              
              {satelliteModules.map((mod) => {
                const isActiveModule = currentTabInfo.associatedModules.includes(mod.id);
                return (
                  <g key={mod.id}>
                    {/* Core connecting laser vector line using precise, safe vector coordinates */}
                    <line
                      x1={200}
                      y1={200}
                      x2={200 + mod.x * scaleMultiplier + (mod.x === 0 ? 0.05 : 0)}
                      y2={200 + mod.y * scaleMultiplier + (mod.y === 0 ? 0.05 : 0)}
                      stroke="url(#laserGrad)"
                      strokeWidth={isActiveModule ? 2.25 : 1.25}
                      className="transition-all duration-500"
                      strokeDasharray={isActiveModule ? "4, 8" : "3, 10"}
                      style={{
                        opacity: isActiveModule ? 0.85 : 0.45,
                        strokeDashoffset: isActiveModule ? -20 : 0,
                        animation: "dash 12s linear infinite"
                      }}
                    />
                  </g>
                );
              })}
            </svg>

            {/* VERY SLOW ROTATING DOTTED ORBIT around FounderOS AI Core */}
            <div 
              className="absolute rounded-full border border-dashed border-purple-500/20 pointer-events-none"
              style={{
                width: '160px',
                height: '160px',
                animation: 'spin 140s linear infinite',
              }}
            />

            {/* LARGE CENTRAL LIQUID-GLASS CORE (FounderOS AI Centerpiece - Premium Brain) */}
            <motion.div
              style={{ 
                transformStyle: 'preserve-3d',
                translateZ: 75
              }}
              animate={{ 
                y: [0, -6, 0],
                rotateY: [0, 5, 0]
              }}
              transition={{ 
                y: { duration: 5.5, ease: "easeInOut", repeat: Infinity },
                rotateY: { duration: 11, ease: "easeInOut", repeat: Infinity }
              }}
              className="absolute w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] rounded-[1.8rem] sm:rounded-[2.2rem] bg-white/10 backdrop-blur-[42px] border border-white/20 shadow-[0_30px_60px_rgba(139,92,246,0.35),inset_0_0_25px_rgba(255,255,255,0.2)] flex flex-col items-center justify-center z-10 will-change-transform"
            >
              {/* Glossy inner metallic logo core with deep purple glow */}
              <div 
                className="w-[98px] h-[98px] sm:w-[116px] sm:h-[116px] rounded-full flex flex-col items-center justify-center relative shadow-inner p-2 sm:p-2.5"
                style={{ 
                  background: `radial-gradient(circle at center, rgba(139,92,246,0.35) 0%, rgba(255,255,255,0.05) 80%)`,
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  boxShadow: '0 0 35px rgba(139, 92, 246, 0.5), inset 0 0 15px rgba(255,255,255,0.2)'
                }}
              >
                {/* Soft breathing light element */}
                <div className="absolute inset-0 rounded-full bg-purple-500/15 blur-xs animate-pulse pointer-events-none" />

                <div className="text-white font-black tracking-normal text-center text-[10.5px] sm:text-[12.5px] font-sans leading-tight drop-shadow-[0_2px_10px_rgba(139,92,246,0.65)] select-none">
                  FounderOS AI
                </div>
                {/* Unified Intelligence Engine subtitle */}
                <span className="text-[5.8px] sm:text-[6.8px] font-sans font-semibold text-purple-200 tracking-wide uppercase opacity-95 mt-1 select-none text-center px-1 leading-normal">
                  Unified Intelligence Engine
                </span>

                {/* Highly premium liquid light refraction dot inside core */}
                <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white/90 blur-xs opacity-80" />
                <div className="absolute bottom-1.5 left-2.5 w-1 h-1 rounded-full bg-purple-400/60 animate-pulse" />
              </div>

              {/* Glowing decorative micro orbital lines inside central Core */}
              <div className="absolute inset-[-4px] rounded-[2rem] sm:rounded-[2.4rem] border border-dashed border-purple-400/25 animate-[spin_16s_linear_infinite]" />
              <div className="absolute inset-[-8px] rounded-[2.2rem] sm:rounded-[2.6rem] border border-indigo-500/15 animate-[spin_24s_linear_infinite_reverse]" />
            </motion.div>

            {/* INTERACTIVE FLOATING SATELLITE TILES (The 7 capability modules with smooth individual loop animations) */}
            {satelliteModules.map((mod, index) => {
              const isActiveModule = currentTabInfo.associatedModules.includes(mod.id);
              
              return (
                <motion.div
                  key={mod.id}
                  style={{ 
                    transformStyle: 'preserve-3d'
                  }}
                  animate={{ 
                    x: mod.x * scaleMultiplier,
                    y: [(mod.y * scaleMultiplier) - 3, (mod.y * scaleMultiplier) + 3, (mod.y * scaleMultiplier) - 3],
                    z: isActiveModule ? 65 : 15,
                    scale: isActiveModule ? 1.05 : 0.82
                  }}
                  transition={{ 
                    y: {
                      duration: 4.5 + (index % 3) * 0.8,
                      repeat: Infinity,
                      ease: "easeInOut"
                    },
                    x: { type: 'spring', stiffness: 140, damping: 18 },
                    z: { type: 'spring', stiffness: 140, damping: 18 },
                    scale: { type: 'spring', stiffness: 140, damping: 18 }
                  }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none cursor-pointer will-change-transform z-10"
                  onClick={() => {
                    if (mod.id === 'launch' || mod.id === 'manage' || mod.id === 'metadata') {
                      setActiveTab('workspace');
                    } else {
                      setActiveTab('intelligence');
                    }
                  }}
                >
                  <div 
                    className={`${
                      isMobile
                        ? 'w-auto max-w-fit h-[19px] px-1.5 rounded-md gap-0.5'
                        : 'w-auto max-w-fit h-[25px] sm:h-[26px] px-2.5 rounded-lg gap-1'
                    } border flex items-center transition-all duration-300 ${
                      isActiveModule 
                        ? 'bg-white/10 backdrop-blur-md border-purple-400/25 shadow-[0_12px_28px_rgba(139,92,246,0.2),inset_0_1px_2px_rgba(255,255,255,0.08)] text-white z-20 opacity-100' 
                        : 'bg-white/3 backdrop-blur-xs border-white/5 text-purple-200/45 shadow-none z-0 opacity-40 hover:opacity-75 hover:bg-white/6'
                    }`}
                  >
                    {/* Glossy miniature icon frame with vibrant color */}
                    <div 
                      className={`${
                        isMobile ? 'w-3 h-3 rounded-xs' : 'w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-md'
                      } flex items-center justify-center transition-all duration-300 border shadow-xs shrink-0`}
                      style={{
                        backgroundColor: isActiveModule ? `${mod.color}20` : 'rgba(255,255,255,0.02)',
                        borderColor: isActiveModule ? `${mod.color}35` : 'rgba(255,255,255,0.05)',
                        color: isActiveModule ? mod.color : 'rgba(255,255,255,0.35)'
                      }}
                    >
                      {mod.icon}
                    </div>

                    {/* Refracted label text - clear letter spacing, precise font-size, Title Case for clean elite layout */}
                    <span className={`${
                      isMobile ? 'text-[5.8px]' : 'text-[7.2px] sm:text-[8.2px]'
                    } font-sans tracking-normal font-semibold transition-colors whitespace-nowrap overflow-visible flex-1 ${
                      isActiveModule ? 'text-white font-bold' : 'text-purple-200/60'
                    }`}>
                      {mod.label}
                    </span>

                    {/* Micro glass refraction highlight edge */}
                    {isActiveModule && (
                      <div 
                        className={`absolute inset-0 ${isMobile ? 'rounded-lg' : 'rounded-xl'} border border-transparent pointer-events-none transition-all duration-500`}
                        style={{
                          boxShadow: `0 0 14px ${mod.glowColor}, inset 0 0 1px rgba(255,255,255,0.2)`
                        }}
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}

            {/* Apple Vision Pro/Stripe/Linear styled Live Status Indicator at the bottom */}
            <motion.div
              style={{ 
                transformStyle: 'preserve-3d',
                translateZ: 125
              }}
              className="absolute bottom-2 bg-white/10 backdrop-blur-md border border-white/10 px-4 py-2 rounded-2xl flex items-center gap-3 shadow-[0_15px_35px_-5px_rgba(139,92,246,0.15)] z-30 select-none animate-float-1"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-500"></span>
              </span>
              <span className="text-xs font-sans font-medium text-purple-200 tracking-wide select-none">
                Everything your app needs in one place
              </span>
            </motion.div>

          </motion.div>

        </div>

        {/* Mobile & Tablet Alternative: High-Performance, Butter-Smooth 2D Grid Representation */}
        <div className="lg:hidden lg:col-span-7 w-full bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-slate-200/50 p-6 sm:p-8 shadow-3xs">
          <div className="flex items-center gap-2 mb-6">
            <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse"></span>
            <span className="text-[10px] uppercase font-mono font-extrabold text-slate-500 tracking-wider">
              {activeTab === 'workspace' ? 'Workspace Hub Modules' : 'AI Suite Capabilities'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {satelliteModules
              .filter(mod => currentTabInfo.associatedModules.includes(mod.id))
              .map((mod) => (
                <motion.div
                  key={mod.id}
                  whileHover={{ y: -3, scale: 1.025 }}
                  whileTap={{ scale: 0.985 }}
                  className="p-5 rounded-2xl bg-white border border-slate-150/60 shadow-3xs hover:border-purple-200 transition-all duration-200 flex items-center gap-4 group"
                >
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                    style={{ background: `linear-gradient(135deg, ${mod.color} 0%, ${mod.color}dd 100%)` }}
                  >
                    {mod.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-black text-slate-800 group-hover:text-purple-650 transition-colors truncate">
                      {mod.label}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-tight">
                      {mod.id === 'launch' && 'Simulate, run pre-launch compliance checks.'}
                      {mod.id === 'manage' && 'Monitor health, store ratings and review logs.'}
                      {mod.id === 'reviews' && 'Extract intelligence and thematic sentiment ratios.'}
                      {mod.id === 'competitors' && 'Compare performance indexes and radar lists.'}
                      {mod.id === 'keywords' && 'Analyze traffic potential and metadata targets.'}
                      {mod.id === 'metadata' && 'Generate copywriter listings and titles.'}
                      {mod.id === 'growth' && 'Map metrics against key product milestones.'}
                    </p>
                  </div>
                </motion.div>
              ))}
          </div>
        </div>

      </div>
    </div>
  );
}
