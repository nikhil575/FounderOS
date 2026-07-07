import React, { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export default function CustomCursor() {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isMobile, setIsMobile] = useState(true);

  // Smooth position tracking with spring physics for luxurious fluid motion
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  const springConfig = { damping: 32, stiffness: 400, mass: 0.55 };
  const cursorXSpring = useSpring(cursorX, springConfig);
  const cursorYSpring = useSpring(cursorY, springConfig);

  const [rotation, setRotation] = useState(0);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const lastAngle = useRef(0);
  // Mirror `isVisible` so the pointer-listener effect can read the current
  // visibility without depending on the state — that keeps the effect from
  // tearing down and re-binding every global listener on each visibility flip.
  const visibleRef = useRef(false);

  // Detect mobile/touch once and keep it current on resize. Kept separate from
  // the pointer-listener effect so the resize handler isn't re-bound repeatedly.
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.matchMedia('(max-width: 768px)').matches ||
                     ('ontouchstart' in window) ||
                     (navigator.maxTouchPoints > 0);
      setIsMobile(mobile);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Bind the global pointer listeners once per device class. Runs only when
  // `isMobile` changes (rare), never on mouse move or visibility change.
  useEffect(() => {
    if (isMobile) return;

    // Apply the global cursor hide utility
    document.documentElement.classList.add('custom-cursor-active');

    const handleMouseMove = (e: MouseEvent) => {
      const { clientX: x, clientY: y } = e;

      // Update motion value positions
      cursorX.set(x);
      cursorY.set(y);

      if (!visibleRef.current) {
        visibleRef.current = true;
        setIsVisible(true);
      }

      // Calculate vector delta to determine motion angle
      const dx = x - lastMousePos.current.x;
      const dy = y - lastMousePos.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 1.5) {
        // Calculate angle (relative to downward-pointing chevron = 0 degree offset)
        // Math.atan2(dy, dx) gives radians relative to positive x-axis.
        // We subtract 90 degrees (in degrees) to match the downward pointing SVG base.
        let targetAngle = Math.atan2(dy, dx) * (180 / Math.PI) - 90;

        // Perform wrapping angle shortest-path calculation so it turns 360 degrees continuously and smoothly
        let difference = targetAngle - lastAngle.current;
        while (difference < -180) difference += 360;
        while (difference > 180) difference -= 360;

        const newAngle = lastAngle.current + difference;
        setRotation(newAngle);
        lastAngle.current = newAngle;
      }

      lastMousePos.current = { x, y };
    };

    const handleMouseLeave = () => { visibleRef.current = false; setIsVisible(false); };
    const handleMouseEnter = () => { visibleRef.current = true; setIsVisible(true); };

    const handleMouseDown = () => {
      setIsPressed(true);
      // Perform a satisfying 360 degree barrel roll spin on click!
      setRotation(prev => prev + 360);
    };
    
    const handleMouseUp = () => setIsPressed(false);

    // Track when hovering over interactive elements to trigger specialized effects
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const isClickable = 
        target.tagName === 'BUTTON' || 
        target.tagName === 'A' || 
        target.closest('button') || 
        target.closest('a') || 
        target.closest('li') && target.closest('li')?.classList.contains('cursor-pointer') ||
        target.getAttribute('role') === 'button' ||
        target.classList.contains('cursor-pointer');

      setIsHovered(!!isClickable);
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mouseover', handleMouseOver);
      document.documentElement.classList.remove('custom-cursor-active');
    };
  }, [isMobile]);

  if (isMobile || !isVisible) return null;

  return (
    <motion.div
      style={{
        translateX: cursorXSpring,
        translateY: cursorYSpring,
        x: '-50%',
        y: '-50%',
      }}
      className="fixed top-0 left-0 pointer-events-none z-[9999] will-change-transform"
    >
      <motion.div
        animate={{
          scale: isPressed ? 0.85 : isHovered ? 1.25 : 1,
          rotate: rotation,
        }}
        transition={{
          type: 'spring',
          stiffness: 350,
          damping: 25,
          mass: 0.5,
        }}
        className="relative flex items-center justify-center"
      >
        {/* Crisp Pure-Black Vector Chevron Cursor */}
        <svg 
          width="24" 
          height="24" 
          viewBox="0 0 24 24" 
          fill="none" 
          shapeRendering="geometricPrecision"
          className="text-black select-none"
        >
          <path 
            d="M12 19L4 5l8 4 8-4z" 
            fill="currentColor" 
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}

