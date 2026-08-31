import { useEffect, useRef, useState } from 'react';

interface Props {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: Props) {
  const [fillPct, setFillPct] = useState(0);
  const [phase, setPhase] = useState<'fill' | 'pulse' | 'exit'>('fill');

  useEffect(() => {
    const duration = 2200;
    let start: number | null = null;
    let raf: number;

    const tick = (ts: number) => {
      if (!start) start = ts;
      const raw = Math.min((ts - start) / duration, 1);
      // Natural fluid filling easing
      const eased = 1 - Math.pow(1 - raw, 2.6);
      setFillPct(eased * 100);
      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setPhase('pulse');
        setTimeout(() => {
          setPhase('exit');
          setTimeout(onComplete, 650);
        }, 500);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  const W = 150, H = 195;
  const cx = 75;
  // Refined tear-drop geometry with natural curvature
  const dropPath = `M ${cx} 12 C ${cx} 12, 16 88, 16 132 C 16 168, 42 186, ${cx} 186 C 108 186, 134 168, 134 132 C 134 88, ${cx} 12, ${cx} 12 Z`;
  const fillY = H - (fillPct / 100) * H;

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-hero overflow-hidden"
      style={{
        transition: phase === 'exit' ? 'opacity 0.65s ease, transform 0.65s ease' : 'none',
        opacity: phase === 'exit' ? 0 : 1,
        transform: phase === 'exit' ? 'scale(1.04)' : 'scale(1)',
        pointerEvents: phase === 'exit' ? 'none' : 'all',
      }}
    >
      {/* Subtle floating blood particles in background */}
      <FloatingBloodParticles />

      {/* Soft natural ambient red glow behind the blood drop (no circular borders/rings) */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 380,
          height: 380,
          background: 'radial-gradient(circle, rgba(196,30,58,0.25) 0%, rgba(139,0,0,0.1) 45%, transparent 70%)',
          filter: 'blur(36px)',
          opacity: 0.35 + (fillPct / 100) * 0.65,
          transform: phase === 'pulse' ? 'scale(1.15)' : 'scale(1)',
          transition: 'transform 0.4s ease, opacity 0.3s ease',
        }}
      />

      {/* 3D Realistic Blood Drop Container */}
      <div
        style={{
          transform: phase === 'pulse' ? 'scale(1.08)' : 'scale(1)',
          transition: 'transform 0.4s cubic-bezier(0.34,1.56,0.64,1)',
          position: 'relative',
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          style={{
            overflow: 'visible',
            filter: phase === 'pulse'
              ? 'drop-shadow(0 10px 30px rgba(232,67,99,0.7)) drop-shadow(0 0 50px rgba(196,30,58,0.4))'
              : `drop-shadow(0 8px 24px rgba(196,30,58,${0.25 + (fillPct / 100) * 0.35}))`,
            transition: 'filter 0.35s ease',
          }}
        >
          <defs>
            {/* Glass envelope background reflection */}
            <radialGradient id="glassBg" cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="60%" stopColor="rgba(50,10,20,0.4)" />
              <stop offset="100%" stopColor="rgba(18,4,8,0.7)" />
            </radialGradient>

            {/* Hyper-realistic 3D Blood Body Gradient */}
            <radialGradient id="realisticLiquidFill" cx="36%" cy="32%" r="75%">
              <stop offset="0%" stopColor="#FFA6B8" />
              <stop offset="18%" stopColor="#F5385D" />
              <stop offset="42%" stopColor="#D91E42" />
              <stop offset="70%" stopColor="#8F0820" />
              <stop offset="92%" stopColor="#500210" />
              <stop offset="100%" stopColor="#2A0008" />
            </radialGradient>

            {/* Subsurface volumetric scattering glow */}
            <radialGradient id="subsurfaceGlow" cx="50%" cy="80%" r="55%">
              <stop offset="0%" stopColor="rgba(255,80,100,0.55)" />
              <stop offset="50%" stopColor="rgba(232,67,99,0.2)" />
              <stop offset="100%" stopColor="rgba(196,30,58,0)" />
            </radialGradient>

            {/* Specular high-gloss highlight */}
            <linearGradient id="glossHighlight" x1="0%" y1="0%" x2="70%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
              <stop offset="35%" stopColor="rgba(255,255,255,0.3)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>

            {/* Secondary rim caustic bounce */}
            <linearGradient id="rimBounce" x1="100%" y1="100%" x2="30%" y2="40%">
              <stop offset="0%" stopColor="rgba(255,160,180,0.4)" />
              <stop offset="50%" stopColor="rgba(255,100,120,0.1)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>

            {/* Meniscus wave gradient */}
            <linearGradient id="meniscusGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255,150,170,0.3)" />
              <stop offset="50%" stopColor="rgba(255,200,215,0.95)" />
              <stop offset="100%" stopColor="rgba(255,150,170,0.3)" />
            </linearGradient>

            <clipPath id="dropLiquidClip">
              <path d={dropPath} />
            </clipPath>
          </defs>

          {/* Soft outer glow bloom (tight, no rings) */}
          <path
            d={dropPath}
            fill="rgba(232,67,99,0.18)"
            transform="scale(1.1) translate(-7.5,-7.5)"
            style={{ filter: 'blur(12px)' }}
          />

          {/* Glass teardrop vessel background */}
          <path
            d={dropPath}
            fill="url(#glassBg)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1.2"
          />

          {/* Liquid content with smooth level filling */}
          <g clipPath="url(#dropLiquidClip)">
            {/* Liquid Fill Block */}
            <rect
              x="0"
              y={fillY}
              width={W}
              height={Math.max(0, H - fillY + 10)}
              fill="url(#realisticLiquidFill)"
              style={{ transition: 'y 0.04s linear, height 0.04s linear' }}
            />

            {/* Subsurface light scatter inside liquid */}
            <path
              d={dropPath}
              fill="url(#subsurfaceGlow)"
              opacity={fillPct > 20 ? 0.9 : fillPct / 25}
            />

            {/* Fluid meniscus / dynamic wave on top of liquid */}
            {fillPct > 4 && fillPct < 98 && (
              <g transform={`translate(0, ${fillY})`}>
                <ellipse
                  cx={cx}
                  cy={0}
                  rx={36 + Math.sin(fillPct * 0.1) * 3}
                  ry={5.5}
                  fill="url(#meniscusGrad)"
                  style={{ filter: 'blur(0.5px)' }}
                />
              </g>
            )}

            {/* Internal ambient micro-light pulsation */}
            <ellipse
              cx={cx + 5}
              cy={142}
              rx={32}
              ry={22}
              fill="rgba(255,120,140,0.15)"
              style={{ filter: 'blur(8px)' }}
            >
              <animate attributeName="opacity" values="0.4;0.9;0.4" dur="2.2s" repeatCount="indefinite" />
            </ellipse>
          </g>

          {/* Realistic 3D Glass & Fluid Reflections (Overlay) */}
          {/* Main primary top-left curve specular reflection */}
          <path
            d={`M ${cx - 18} 34 C ${cx - 45} 80, 26 122, 28 144 C 27 122, ${cx - 36} 85, ${cx - 14} 42 Z`}
            fill="url(#glossHighlight)"
            opacity="0.85"
            style={{ filter: 'blur(0.6px)' }}
          />

          {/* Sharp micro pinpoint gloss at apex */}
          <ellipse
            cx={cx - 10}
            cy={38}
            rx={3}
            ry={7}
            fill="#FFFFFF"
            opacity="0.9"
            transform="rotate(-28, 65, 38)"
          />

          {/* Secondary soft reflection on bottom right */}
          <path
            d={`M ${cx + 38} 128 C ${cx + 46} 145, ${cx + 36} 165, ${cx + 12} 176 C ${cx + 30} 168, ${cx + 42} 150, ${cx + 38} 128 Z`}
            fill="url(#rimBounce)"
            opacity="0.75"
          />

          {/* Glass outer rim light with subtle refraction */}
          <path
            d={dropPath}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
            style={{ filter: 'blur(0.4px)' }}
          />
        </svg>
      </div>

      {/* Brand typography */}
      <div
        className="mt-9 text-center"
        style={{
          opacity: fillPct > 15 ? 1 : 0,
          transform: fillPct > 15 ? 'translateY(0)' : 'translateY(8px)',
          transition: 'opacity 0.6s ease, transform 0.6s ease',
        }}
      >
        <h1
          className="font-display text-4xl font-bold tracking-wider text-white"
          style={{ letterSpacing: '0.08em', textShadow: '0 2px 14px rgba(196,30,58,0.4)' }}
        >
          VitalFlow
        </h1>
        <p className="mt-1.5 font-mono text-[11px] text-white/40 tracking-[0.25em] uppercase">
          Blood Bank Management System
        </p>
      </div>

      {/* Sleek slim progress bar */}
      <div
        className="mt-7 w-36 h-[2px] rounded-full overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.07)' }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${fillPct}%`,
            background: 'linear-gradient(90deg, #8B0000, #C41E3A, #FF6B8B)',
            transition: 'width 0.04s linear',
            boxShadow: '0 0 10px rgba(232,67,99,0.8)',
          }}
        />
      </div>

      {/* Progress percentage */}
      <div
        className="mt-2.5 font-mono text-xs text-white/30"
        style={{ opacity: fillPct > 5 ? 1 : 0, transition: 'opacity 0.3s' }}
      >
        {Math.floor(fillPct)}%
      </div>
    </div>
  );
}

/* Floating subtle micro blood droplets / particles in background */
function FloatingBloodParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 24 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.25 - Math.random() * 0.35,
      r: 1.2 + Math.random() * 2.2,
      alpha: 0.12 + Math.random() * 0.28,
      pulse: Math.random() * Math.PI,
    }));

    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.pulse += 0.025;

        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        const currentAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));

        // Soft glowing particle
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
        grad.addColorStop(0, `rgba(255, 90, 115, ${currentAlpha})`);
        grad.addColorStop(0.5, `rgba(196, 30, 58, ${currentAlpha * 0.6})`);
        grad.addColorStop(1, 'rgba(139, 0, 0, 0)');

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />;
}
