import { useEffect, useRef, useState, useCallback } from 'react';
import { stats } from '../data/mockData';
import { bloodRequest as bloodRequestAPI, user as userAPI, hospital as hospitalAPI, isValidIndianMobile } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';
interface Props {
  navigate: (page: Page) => void;
  user: { name: string } | null;
}

/* ─── Canvas particle system ──────────────────────────────────── */
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const NUM = 55;
    const particles = Array.from({ length: NUM }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.2 - Math.random() * 0.4,
      r: 1.2 + Math.random() * 2.8,
      alpha: 0.08 + Math.random() * 0.22,
      hue: 340 + Math.floor(Math.random() * 30),
    }));

    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) { p.y = canvas.height + 6; p.x = Math.random() * canvas.width; }
        if (p.x < -6) p.x = canvas.width + 6;
        if (p.x > canvas.width + 6) p.x = -6;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
        grad.addColorStop(0, `hsla(${p.hue}, 80%, 60%, ${p.alpha})`);
        grad.addColorStop(1, `hsla(${p.hue}, 70%, 40%, 0)`);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 1.35, 0, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

/* ─── EKG heartbeat line ──────────────────────────────────────── */
function EKGLine() {
  return (
    <div className="absolute bottom-0 left-0 right-0 overflow-hidden pointer-events-none" style={{ height: 80 }}>
      <svg viewBox="0 0 900 80" preserveAspectRatio="xMidYMid meet" width="100%" height="80">
        {/* EKG path — two cycles */}
        <path
          d="M-50,40 L80,40 L100,40 L115,10 L130,68 L145,5 L158,72 L170,40 L210,40 L228,35 L242,45 L256,40 L310,40 L340,40 L355,10 L370,68 L385,5 L398,72 L410,40 L450,40 L468,35 L482,45 L496,40 L560,40 L580,40 L595,10 L610,68 L625,5 L638,72 L650,40 L690,40 L708,35 L722,45 L736,40 L800,40 L820,40 L835,10 L850,68 L865,5 L878,72 L890,40 L950,40"
          fill="none"
          stroke="rgba(196,30,58,0.25)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1000"
          style={{ animation: 'drawEKG 4s linear infinite' }}
        />
        {/* Glowing copy */}
        <path
          d="M-50,40 L80,40 L100,40 L115,10 L130,68 L145,5 L158,72 L170,40 L210,40 L228,35 L242,45 L256,40 L310,40 L340,40 L355,10 L370,68 L385,5 L398,72 L410,40 L450,40 L468,35 L482,45 L496,40 L560,40 L580,40 L595,10 L610,68 L625,5 L638,72 L650,40 L690,40 L708,35 L722,45 L736,40 L800,40 L820,40 L835,10 L850,68 L865,5 L878,72 L890,40 L950,40"
          fill="none"
          stroke="rgba(232,67,99,0.12)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="1000"
          style={{ animation: 'drawEKG 4s linear 0.1s infinite', filter: 'blur(3px)' }}
        />
      </svg>
    </div>
  );
}

/* ─── Blood vessel network background ────────────────────────── */
function VesselNetwork() {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id="vesselBlur"><feGaussianBlur stdDeviation="1.5"/></filter>
      </defs>
      {[
        { d: "M1100 0 C1050 80, 980 100, 920 180 C860 260, 840 320, 800 420 C760 520, 720 580, 680 700", w: 2, delay: 0 },
        { d: "M920 180 C900 230, 870 260, 830 300 C790 340, 760 370, 720 430", w: 1.2, delay: 0.8 },
        { d: "M800 420 C780 440, 750 450, 720 470 C690 490, 660 510, 630 550", w: 1, delay: 1.5 },
        { d: "M100 800 C150 700, 200 640, 260 560 C320 480, 380 420, 440 340 C500 260, 560 200, 600 100", w: 1.8, delay: 0.5 },
        { d: "M260 560 C290 530, 320 510, 350 490 C380 470, 410 460, 450 440", w: 1, delay: 1.2 },
      ].map(({ d, w, delay }, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="rgba(196,30,58,0.18)"
          strokeWidth={w}
          strokeDasharray="500"
          strokeLinecap="round"
          filter="url(#vesselBlur)"
          style={{ animation: `vesselFlow ${6 + i * 1.5}s linear ${delay}s infinite` }}
        />
      ))}
    </svg>
  );
}


/* ─── Main 3D blood drop ──────────────────────────────────────── */
function BloodDrop3D() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const frameRef = useRef<number>(0);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const normX = e.clientX / window.innerWidth;
      const normY = e.clientY / window.innerHeight;
      targetRef.current = {
        x: -(normY - 0.5) * 22,
        y: (normX - 0.5) * 30,
      };
    };
    window.addEventListener('mousemove', handleMove);

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const animate = () => {
      currentRef.current.x = lerp(currentRef.current.x, targetRef.current.x, 0.06);
      currentRef.current.y = lerp(currentRef.current.y, targetRef.current.y, 0.06);
      setTilt({ ...currentRef.current });
      frameRef.current = requestAnimationFrame(animate);
    };
    frameRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center w-full md:w-auto" style={{ minHeight: '400px', md: { minHeight: '560px' } }}>
      {/* Animated ambient soft glow */}
      <div
        className="absolute rounded-full animate-glow-pulse pointer-events-none"
        style={{
          width: 'clamp(250px, 60vw, 420px)', 
          height: 'clamp(250px, 60vw, 420px)',
          background: 'radial-gradient(circle, rgba(232,67,99,0.25) 0%, rgba(139,0,0,0.1) 45%, transparent 70%)',
          filter: 'blur(28px)',
          top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        }}
      />

      {/* The floating image — 3D tilt wrapper */}
      <div className="animate-float-slow relative z-10" style={{ perspective: '1000px', perspectiveOrigin: '50% 35%' }}>
        <div style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: 'none',
          transformStyle: 'preserve-3d',
        }}>
          <img
            src="/phototune.ai_1787293356-removebg-preview.png"
            alt="Blood Drop"
            className="w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg object-contain drop-shadow-lg"
            style={{
              height: 'auto',
              filter: 'drop-shadow(0 20px 40px rgba(196,30,58,0.3))',
            }}
          />
        </div>
      </div>

      {/* Drop shadow beneath */}
      <div className="absolute pointer-events-none" style={{
        bottom: 14, left: '50%', transform: 'translateX(-50%)',
        width: 'clamp(80px, 25vw, 160px)', 
        height: 'clamp(12px, 5vw, 24px)',
        background: 'radial-gradient(ellipse, rgba(196,30,58,0.45) 0%, transparent 70%)',
        filter: 'blur(8px)',
        animation: 'float 8s ease-in-out infinite',
      }} />
    </div>
  );
}

/* ─── Stat counter card ───────────────────────────────────────── */
function StatCard({ value, label, delay }: { value: string; label: string; delay: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const numericVal = parseInt(value.replace(/\D/g, ''));
  const suffix = value.replace(/[\d,]/g, '');

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const duration = 1400;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setCount(Math.floor(eased * numericVal));
        if (p < 1) requestAnimationFrame(tick);
        else setCount(numericVal);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [numericVal]);

  return (
    <div ref={ref} className="text-center scroll-animate" style={{ transitionDelay: `${delay}ms` }}>
      <div className="font-display text-4xl md:text-5xl font-bold text-gradient leading-none">
        {count.toLocaleString()}{suffix}
      </div>
      <div className="mt-2 text-xs text-white/40 font-mono uppercase tracking-[0.18em]">{label}</div>
    </div>
  );
}

/* ─── Blood type badge card ───────────────────────────────────── */
function BloodTypeCard({ type, units, status, index }: {
  type: string; units: number; status: 'available' | 'low' | 'critical'; index: number;
}) {
  const statusColor = { available: '#16A34A', low: '#D97706', critical: '#DC2626' };
  const pct = Math.min(100, (units / 70) * 100);

  return (
    <div
      className="rounded-2xl p-4 text-center card-hover cursor-pointer scroll-animate bg-white"
      style={{
        border: '1px solid rgba(0,0,0,0.055)',
        boxShadow: '0 2px 14px rgba(0,0,0,0.04)',
        transitionDelay: `${index * 45}ms`,
      }}
    >
      <div className="font-display text-2xl font-bold mb-1" style={{ color: '#C41E3A' }}>{type}</div>
      <div className="font-mono text-sm font-semibold mb-2" style={{ color: statusColor[status] }}>{units}u</div>
      <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${statusColor[status]}, ${statusColor[status]}99)` }} />
      </div>
    </div>
  );
}

/* ─── Main page ───────────────────────────────────────────────── */
export default function Home({ navigate, user }: Props) {
  const [emergencyRequests, setEmergencyRequests] = useState<any[]>([]);
  const [loadingEmergencyRequests, setLoadingEmergencyRequests] = useState(true);
  const [checkingRequestId, setCheckingRequestId] = useState<string | null>(null);
  const [helpRequest, setHelpRequest] = useState<any | null>(null);
  const [helpForm, setHelpForm] = useState({ name: '', phone: '', hospitalId: '' });
  const [helpHospitals, setHelpHospitals] = useState<any[]>([]);
  const [submittingHelp, setSubmittingHelp] = useState(false);

  const handleHelpRequest = async (request: any) => {
    if (!user) {
      navigate('login');
      return;
    }
    setCheckingRequestId(request.id || request.requestNumber);
    try {
      const profile = await userAPI.getProfile();
      if (profile.canDonate === false) {
        const remainingDays = profile.nextEligibleDate
          ? Math.max(1, Math.ceil((new Date(profile.nextEligibleDate).getTime() - Date.now()) / 86400000))
          : 90;
        window.alert(`You can help after your 90-day cooldown. ${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining.`);
        return;
      }
      const hospitals = await hospitalAPI.getAll();
      setHelpHospitals(Array.isArray(hospitals) ? hospitals : []);
      const matchingHospital = Array.isArray(hospitals)
        ? hospitals.find(hospital => hospital.id === request.hospitalId || hospital.name === request.hospital)
        : null;
      setHelpForm({ name: user.name, phone: '', hospitalId: request.hospitalId || matchingHospital?.id || '' });
      setHelpRequest(request);
    } catch (error) {
      console.warn('Could not verify donor eligibility:', error);
      navigate('donate');
    } finally {
      setCheckingRequestId(null);
    }
  };

  const submitHelp = async () => {
    if (!helpRequest || !helpForm.name.trim() || !isValidIndianMobile(helpForm.phone) || !helpForm.hospitalId) return;
    setSubmittingHelp(true);
    try {
      const result = await bloodRequestAPI.offerHelp(helpRequest.id || helpRequest.requestNumber, helpForm);
      if (result.help) {
        window.alert(`Help request sent. Admin can now see that ${result.help.donorName} wants to help ${result.help.patientName}.`);
        setHelpRequest(null);
      } else {
        window.alert(result.error || 'Could not send help request');
      }
    } catch (error) {
      window.alert('Could not send help request. Please try again.');
    } finally {
      setSubmittingHelp(false);
    }
  };

  useEffect(() => {
    // Scroll to top when page loads
    window.scrollTo(0, 0);
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.08 });
    document.querySelectorAll('.scroll-animate').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const refreshRequests = () => {
      setLoadingEmergencyRequests(previous => previous && emergencyRequests.length === 0);
      bloodRequestAPI.getAll({ isEmergency: true })
      .then(result => {
        if (active && Array.isArray(result)) {
          setEmergencyRequests(result.filter(request => request.status === 'pending'));
        }
      })
      .catch(error => console.warn('Could not load emergency requests:', error))
      .finally(() => { if (active) setLoadingEmergencyRequests(false); });
    };
    refreshRequests();
    const refreshTimer = window.setInterval(refreshRequests, 5000);
    return () => { active = false; window.clearInterval(refreshTimer); };
  }, []);

  const bloodData = [
    { type: 'A+', units: 42, status: 'available' as const },
    { type: 'A-', units: 12, status: 'low' as const },
    { type: 'B+', units: 28, status: 'available' as const },
    { type: 'B-', units: 7,  status: 'low' as const },
    { type: 'O+', units: 65, status: 'available' as const },
    { type: 'O-', units: 19, status: 'available' as const },
    { type: 'AB+', units: 8,  status: 'critical' as const },
    { type: 'AB-', units: 3,  status: 'critical' as const },
  ];

  return (
    <div className="animate-page">

      {/* ──────────────────── HERO ──────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden bg-hero">
        {/* Background layer: vessel network */}
        <VesselNetwork />

        {/* Background layer: particle field */}
        <ParticleCanvas />

        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 30%, rgba(0,0,0,0.55) 100%)' }} />

        {/* Grid overlay */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'linear-gradient(rgba(196,30,58,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(196,30,58,0.025) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }} />

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-24 pb-20 grid md:grid-cols-2 gap-10 items-center w-full">
          {/* ─── Left: text ─────────────────────────────────── */}
          <div>
            {/* Live badge */}
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-[0.16em] mb-8"
              style={{ background: 'rgba(196,30,58,0.12)', border: '1px solid rgba(196,30,58,0.22)', color: '#FF8FA3' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-crimson-light animate-heartbeat" />
              Live Blood Network · 42 Cities
            </div>

            <h1 className="font-display text-5xl md:text-[4.5rem] font-bold leading-[1.03] mb-6"
              style={{ letterSpacing: '-0.01em' }}>
              <span className="text-white">Every Drop </span>
              <br />
              <span className="text-gradient">Can Save</span>
              <br />
              <span className="text-white">a Life.</span>
            </h1>

            <p className="text-white/50 text-lg leading-relaxed mb-10 max-w-md" style={{ letterSpacing: '0.01em' }}>
              Connect with blood banks, donors, and hospitals in real time. Find the blood you need, when you need it most.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4 mb-12">
              <MagneticBtn
                onClick={() => navigate('find')}
                variant="primary"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35" strokeLinecap="round"/>
                </svg>
                Find Blood
              </MagneticBtn>

              <MagneticBtn onClick={() => navigate('emergency')} variant="ghost">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round"/>
                  <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round"/>
                </svg>
                Request Blood
              </MagneticBtn>
            </div>

            {/* Social proof */}
            <div className="flex items-center gap-4">
              <div className="flex -space-x-2">
                {['#C41E3A', '#E84363', '#8B0000', '#FF6B6B', '#D43060'].map((c, i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-white"
                    style={{ background: c, borderColor: 'rgba(255,255,255,0.1)', fontSize: 9, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                    {['A+', 'O', 'B+', 'AB', 'O-'][i]}
                  </div>
                ))}
              </div>
              <p className="text-white/40 text-sm">
                <span className="text-white/70 font-semibold">4,230+</span> verified donors active now
              </p>
            </div>
          </div>

          {/* ─── Right: hero visual ─────────────────────────── */}
          <div className="flex justify-center md:justify-end items-center">
            <BloodDrop3D />
          </div>
        </div>

        {/* EKG heartbeat line */}
        <EKGLine />

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-30 z-10">
          <span className="text-white text-[10px] font-mono tracking-[0.2em] uppercase">Scroll</span>
          <div className="w-[1px] h-8 bg-gradient-to-b from-white/50 to-transparent"
            style={{ animation: 'float 2s ease-in-out infinite' }} />
        </div>
      </section>

      {helpRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-charcoal">Help {helpRequest.patientName}</h3>
            <p className="text-sm text-charcoal/55 mt-1 mb-5">Confirm your details. The hospital team will call you to coordinate the donation.</p>
            <div className="space-y-3">
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-charcoal">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-charcoal/45">Patient</span>
                <strong>{helpRequest.patientName}</strong>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-charcoal">
                <span className="block text-[10px] font-mono uppercase tracking-wider text-charcoal/45">Donation hospital</span>
                <strong>{helpHospitals.find(hospital => hospital.id === helpForm.hospitalId)?.name || helpRequest.hospital || 'Assigned hospital'}</strong>
                <span className="block text-xs text-charcoal/50">This hospital is fixed by the patient request.</span>
              </div>
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-charcoal/45 mb-1">Your name</span>
                <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-semibold text-charcoal">{helpForm.name}</div>
              </div>
              <input className="input-field" placeholder="+91 98765 43210" value={helpForm.phone} onChange={e => setHelpForm(p => ({ ...p, phone: e.target.value }))} aria-label="Your Indian mobile number" />
              {helpForm.phone && !isValidIndianMobile(helpForm.phone) && <p className="text-xs text-crimson">Enter a valid Indian mobile number.</p>}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setHelpRequest(null)} className="flex-1 py-3 rounded-xl bg-gray-100 text-sm font-semibold">Cancel</button>
              <button onClick={submitHelp} disabled={submittingHelp || !helpForm.name.trim() || !isValidIndianMobile(helpForm.phone) || !helpForm.hospitalId} className="flex-1 py-3 rounded-xl bg-crimson-gradient text-white text-sm font-semibold disabled:opacity-50">{submittingHelp ? 'Sending...' : 'Send help request'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────── STATS ─────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #140608 0%, #200C14 40%, #1A1A1A 100%)' }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 60%, rgba(196,30,58,0.1) 0%, transparent 55%), radial-gradient(circle at 70% 30%, rgba(196,30,58,0.08) 0%, transparent 55%)' }} />
        <div className="relative max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10">
          <StatCard value={`${stats.liveSaved.toLocaleString()}+`} label="Lives Saved"   delay={0}   />
          <StatCard value={`${stats.activeDonors.toLocaleString()}+`} label="Active Donors" delay={100} />
          <StatCard value={`${stats.bloodBanks}+`}  label="Blood Banks"    delay={200} />
          <StatCard value={`${stats.cities}+`}      label="Cities"         delay={300} />
        </div>
      </section>

      {/* ──────────────────── HOW IT WORKS ─────────────────── */}
      <section className="py-24 px-6 bg-off-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 scroll-animate">
            <span className="font-mono text-xs tracking-[0.2em] uppercase text-crimson mb-3 block">Process</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-charcoal">Simple. Fast. Life-saving.</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-12 left-1/3 right-1/3 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(196,30,58,0.2), transparent)' }} />

            {[
              { step: '01', emoji: '🔍', title: 'Search', desc: 'Enter blood group and location to find live inventory at partner blood banks nearest to you.', bg: 'white', border: 'rgba(196,30,58,0.09)' },
              { step: '02', emoji: '📋', title: 'Request', desc: 'Submit directly to the blood bank. Flag urgent for priority 24/7 processing and donor matching.', bg: '#FFFBF1', border: 'rgba(212,88,13,0.1)' },
              { step: '03', emoji: '❤️', title: 'Receive', desc: 'Real-time request tracking. Get notified via SMS the moment blood is ready for collection.', bg: '#F2FFF5', border: 'rgba(22,163,74,0.1)' },
            ].map(({ step, emoji, title, desc, bg, border }, i) => (
              <div key={step}
                className="relative p-8 rounded-3xl card-hover scroll-animate"
                style={{ background: bg, border: `1px solid ${border}`, transitionDelay: `${i * 100}ms` }}>
                <div className="font-mono text-xs text-charcoal/20 tracking-widest uppercase mb-5">{step}</div>
                <div className="text-4xl mb-5">{emoji}</div>
                <h3 className="font-display text-2xl font-semibold text-charcoal mb-3">{title}</h3>
                <p className="text-charcoal/55 leading-relaxed text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────── EMERGENCY CTA ────────────────── */}
      <section className="relative py-24 px-6 overflow-hidden bg-crimson-gradient">
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(ellipse at 15% 50%, rgba(255,255,255,0.07) 0%, transparent 55%), radial-gradient(ellipse at 85% 50%, rgba(0,0,0,0.12) 0%, transparent 55%)' }} />
        {/* Dot grid */}
        <div className="absolute inset-0 pointer-events-none opacity-20"
          style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

        <div className="relative max-w-4xl mx-auto text-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono tracking-[0.15em] uppercase mb-7"
            style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            <span className="w-2 h-2 rounded-full bg-white animate-heartbeat" />
            Emergency Services — Available 24 / 7
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-5">
            Need Blood Urgently?
          </h2>
          <p className="text-white/65 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
            Our emergency response team prioritizes critical requests. Average donor match time: <strong className="text-white">47 minutes</strong>.
          </p>
          <MagneticBtn onClick={() => navigate('emergency')} variant="white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round"/>
              <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round"/>
            </svg>
            Request Emergency Blood
          </MagneticBtn>
        </div>
      </section>

      {/* ──────────────────── EMERGENCY DONOR CTA ───────────── */}
      <section className="py-16 px-6 bg-off-white">
        <div className="max-w-5xl mx-auto rounded-3xl p-8 md:p-10 bg-white border border-emerald-200 shadow-card flex flex-col md:flex-row items-center justify-between gap-6 scroll-animate">
          <div>
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-emerald-700">Emergency donor response</span>
            <h2 className="font-display text-3xl font-bold text-charcoal mt-2">Someone nearby may need your blood.</h2>
            <p className="text-charcoal/55 text-sm mt-2 max-w-2xl">Register your interest, choose a hospital and appointment time, then our team will call to confirm your visit.</p>
          </div>
          <button onClick={() => navigate('donate')} className="flex-shrink-0 px-6 py-3 rounded-xl font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer">
            {user ? 'Donate in an Emergency' : 'Become an Emergency Donor'}
          </button>
        </div>
      </section>

      {/* ──────────────────── LIVE EMERGENCY REQUESTS ───────── */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="font-mono text-xs tracking-[0.18em] uppercase text-crimson">Community response</span>
              <h2 className="font-display text-3xl font-bold text-charcoal mt-2">Emergency blood requests</h2>
              <p className="text-charcoal/55 text-sm mt-2">Live pending emergency requests from the database. Admin decisions are shown to the requester in Profile.</p>
            </div>
            <button onClick={() => navigate('emergency')} className="text-sm font-semibold text-crimson whitespace-nowrap cursor-pointer">Request blood</button>
          </div>

          {loadingEmergencyRequests ? (
            <div className="grid md:grid-cols-2 gap-4">
              {[1, 2].map(item => <div key={item} className="h-32 rounded-2xl bg-off-white animate-pulse" />)}
            </div>
          ) : emergencyRequests.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-800">No blood requests are currently recorded in the database.</div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {emergencyRequests.map(request => (
                <div key={request.id || request.requestNumber} className="rounded-2xl border border-red-100 bg-red-50/50 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-2xl font-bold text-crimson">{request.bloodGroup}</span>
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${request.isEmergency ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>{request.isEmergency ? 'Urgent' : 'Standard'}</span>
                      </div>
                      <p className="text-sm font-semibold text-charcoal mt-2">{request.units} unit{request.units === 1 ? '' : 's'} needed for {request.patientName}</p>
                      <p className="text-xs text-charcoal/55 mt-1">{request.hospital || 'Partner hospital'} · {request.location || 'Location shared with responders'}</p>
                      <p className="text-xs text-charcoal/45 mt-1">Status: {request.status || 'pending'} {request.contact ? `· Contact: ${request.contact}` : ''}</p>
                    </div>
                    <button
                      onClick={() => handleHelpRequest(request)}
                      disabled={['fulfilled', 'cancelled', 'rejected'].includes(request.status) || checkingRequestId === (request.id || request.requestNumber)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-white bg-crimson-gradient shadow-crimson-sm cursor-pointer whitespace-nowrap disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
                    >
                      {['fulfilled', 'cancelled', 'rejected'].includes(request.status) ? 'Closed' : checkingRequestId === (request.id || request.requestNumber) ? 'Checking...' : 'I can help'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ──────────────────── BLOOD AVAILABILITY ────────────── */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div className="scroll-animate">
              <span className="font-mono text-xs tracking-[0.2em] uppercase text-crimson mb-2 block">Real-time Inventory</span>
              <h2 className="font-display text-3xl font-bold text-charcoal">Blood Availability</h2>
            </div>
            <button onClick={() => navigate('find')}
              className="text-sm font-semibold text-crimson flex items-center gap-1.5 scroll-animate"
              style={{ transitionDelay: '100ms' }}>
              View all
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {bloodData.map(({ type, units, status }, i) => (
              <BloodTypeCard key={type} type={type} units={units} status={status} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────── DONATE PROMPT ─────────────────── */}
      <section className="py-20 px-6 bg-off-white">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-3xl p-10 md:p-14 flex flex-col md:flex-row items-center gap-10 scroll-animate"
            style={{ background: 'linear-gradient(135deg, #1A0A0F 0%, #2C0D18 60%, #1A1A1A 100%)', border: '1px solid rgba(196,30,58,0.15)' }}>
            {/* Text */}
            <div className="flex-1 text-center md:text-left">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-crimson-light mb-3">Join the Network</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">
                Your blood. <span className="text-gradient-warm">Their life.</span>
              </h2>
              <p className="text-white/45 leading-relaxed max-w-md">
                One donation can save up to 3 lives. Takes 45 minutes. Join 4,230+ donors making a difference every week.
              </p>
            </div>
            {/* Stats */}
            <div className="flex gap-6 flex-shrink-0">
              {[['3', 'Lives per donation'], ['45', 'Minutes total'], ['90', 'Day cooldown']].map(([val, label]) => (
                <div key={label} className="text-center">
                  <div className="font-display text-3xl font-bold text-gradient">{val}</div>
                  <div className="text-xs text-white/35 font-mono mt-1 w-16 leading-tight">{label}</div>
                </div>
              ))}
            </div>
            {/* CTA */}
            <button onClick={() => navigate('donate')}
              className="flex-shrink-0 px-7 py-4 rounded-2xl font-bold text-white text-sm bg-crimson-gradient shadow-crimson transition-all duration-300"
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 16px 48px rgba(196,30,58,0.45)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = ''; }}>
              Become a Donor
            </button>
          </div>
        </div>
      </section>

      {/* ──────────────────── FOOTER ────────────────────────── */}
      <footer style={{ background: '#0D0D0D', borderTop: '1px solid rgba(255,255,255,0.05)' }} className="py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 40" width="22" height="28">
              <defs>
                <radialGradient id="fLogo" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#FF6B6B"/>
                  <stop offset="100%" stopColor="#C41E3A"/>
                </radialGradient>
              </defs>
              <path d="M16 2 C16 2,2 16,2 25 C2 33,8.5 38,16 38 C23.5 38,30 33,30 25 C30 16,16 2,16 2 Z" fill="url(#fLogo)"/>
            </svg>
            <span className="font-display font-bold text-lg text-white">VitalFlow</span>
          </div>
          <p className="text-white/20 text-sm font-mono">© 2026 VitalFlow Blood Bank Management System</p>
          <div className="flex gap-5">
            {['Privacy', 'Terms', 'Contact'].map(l => (
              <button key={l} className="text-white/25 text-sm hover:text-white/60 transition-colors font-mono">{l}</button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ─── Magnetic button ─────────────────────────────────────────── */
function MagneticBtn({ children, onClick, variant }: {
  children: React.ReactNode;
  onClick: () => void;
  variant: 'primary' | 'ghost' | 'white';
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const onMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = ref.current!.getBoundingClientRect();
    setPos({
      x: (e.clientX - rect.left - rect.width / 2) * 0.28,
      y: (e.clientY - rect.top - rect.height / 2) * 0.28,
    });
  }, []);

  const onLeave = useCallback(() => setPos({ x: 0, y: 0 }), []);

  const base = 'px-7 py-4 rounded-2xl font-semibold text-base flex items-center gap-2.5 transition-shadow duration-300';

  const styles: Record<string, React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg, #C41E3A, #E84363)',
      color: 'white',
      boxShadow: '0 8px 28px rgba(196,30,58,0.35)',
    },
    ghost: {
      background: 'rgba(255,255,255,0.06)',
      color: 'white',
      border: '1.5px solid rgba(255,255,255,0.14)',
      backdropFilter: 'blur(12px)',
    },
    white: {
      background: 'white',
      color: '#C41E3A',
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
    },
  };

  return (
    <button
      ref={ref}
      onClick={onClick}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={base}
      style={{
        ...styles[variant],
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        transition: 'transform 0.25s cubic-bezier(0.23,1,0.32,1), box-shadow 0.25s ease',
      }}
      onMouseEnter={e => {
        if (variant === 'primary') (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 16px 48px rgba(196,30,58,0.5)';
        if (variant === 'white') (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 16px 60px rgba(0,0,0,0.3)';
      }}
    >
      {children}
    </button>
  );
}
