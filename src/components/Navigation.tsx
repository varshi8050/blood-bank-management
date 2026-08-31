import { useState, useEffect, useRef } from 'react';
import type { User } from '../data/mockData';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  currentPage: Page;
  navigate: (page: Page) => void;
  user: User | null;
  onLogout: () => void;
  onGoBack?: () => void;
  showBackButton?: boolean;
}

export default function Navigation({ currentPage, navigate, user, onLogout, onGoBack, showBackButton }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const sy = window.scrollY;
      setScrolled(sy > 30);
      const maxScroll = document.body.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? (sy / maxScroll) * 100 : 0);
      lastScrollY.current = sy;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [currentPage]);

  const onHero = currentPage === 'home';
  const navLinks: { label: string; page: Page }[] = [
    { label: 'Home', page: 'home' },
    { label: 'Find Blood', page: 'find' },
    { label: 'Request Blood', page: 'emergency' },
    { label: 'Donate', page: 'donate' },
    { label: 'About', page: 'about' },
  ];

  const light = onHero && !scrolled;

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50"
        style={{
          background: scrolled || !onHero
            ? 'rgba(255,255,255,0.94)'
            : 'transparent',
          backdropFilter: scrolled || !onHero ? 'blur(24px)' : 'none',
          WebkitBackdropFilter: scrolled || !onHero ? 'blur(24px)' : 'none',
          borderBottom: scrolled || !onHero ? '1px solid rgba(196,30,58,0.07)' : 'none',
          boxShadow: scrolled ? '0 2px 24px rgba(0,0,0,0.07)' : 'none',
          transition: 'background 0.35s ease, backdrop-filter 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Back Button (conditionally shown) */}
          {showBackButton && onGoBack && currentPage !== 'home' && (
            <button
              onClick={onGoBack}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:bg-crimson/10"
              style={{ color: light ? 'rgba(255,255,255,0.82)' : '#C41E3A' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              <span>Back</span>
            </button>
          )}
          
          {/* Logo */}
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 group"
          >
            <svg viewBox="0 0 34 44" width="26" height="34"
              style={{ filter: 'drop-shadow(0 2px 8px rgba(196,30,58,0.35))', transition: 'filter 0.3s' }}>
              <defs>
                <radialGradient id="navLogo" cx="34%" cy="26%" r="68%">
                  <stop offset="0%" stopColor="#FF8FA3"/>
                  <stop offset="40%" stopColor="#C41E3A"/>
                  <stop offset="100%" stopColor="#5C0A1A"/>
                </radialGradient>
              </defs>
              <path d="M17 2 C17 2, 2 17, 2 27 C 2 36, 9 42, 17 42 C 25 42, 32 36, 32 27 C 32 17, 17 2, 17 2 Z" fill="url(#navLogo)"/>
              <ellipse cx="11" cy="14" rx="4" ry="5.5" fill="rgba(255,255,255,0.28)" transform="rotate(-22,11,14)"/>
            </svg>
            <span
              className="font-display font-bold text-xl"
              style={{ color: light ? 'white' : '#1A1A1A', letterSpacing: '0.02em', transition: 'color 0.3s' }}
            >
              VitalFlow
            </span>
          </button>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-0.5">
            {navLinks.map(({ label, page }) => {
              const active = currentPage === page;
              return (
                <button
                  key={page}
                  onClick={() => navigate(page)}
                  className="relative px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200"
                  style={{
                    color: active ? '#C41E3A' : light ? 'rgba(255,255,255,0.82)' : '#5A5A5A',
                    background: active ? 'rgba(196,30,58,0.08)' : 'transparent',
                  }}
                  onMouseEnter={e => {
                    if (!active) (e.currentTarget as HTMLButtonElement).style.color = '#C41E3A';
                  }}
                  onMouseLeave={e => {
                    if (!active) (e.currentTarget as HTMLButtonElement).style.color = light ? 'rgba(255,255,255,0.82)' : '#5A5A5A';
                  }}
                >
                  {label}
                  {active && (
                    <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-crimson" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Auth area */}
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <button
                  onClick={() => navigate('profile')}
                  className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl transition-all duration-200"
                  style={{
                    background: currentPage === 'profile' ? 'rgba(196,30,58,0.07)' : 'transparent',
                    color: light ? 'white' : '#1A1A1A',
                  }}
                >
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold bg-crimson-gradient">
                    {user.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <span className="text-sm font-medium">{user.name.split(' ')[0]}</span>
                  <span
                    className="font-display font-bold text-xs px-1.5 py-0.5 rounded-md"
                    style={{ background: 'rgba(196,30,58,0.1)', color: '#C41E3A' }}
                  >
                    {user.bloodGroup}
                  </span>
                </button>
                <button
                  onClick={onLogout}
                  className="px-4 py-2 text-sm font-medium rounded-xl border transition-all duration-200"
                  style={{
                    color: light ? 'rgba(255,255,255,0.7)' : '#C41E3A',
                    borderColor: light ? 'rgba(255,255,255,0.22)' : 'rgba(196,30,58,0.25)',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(196,30,58,0.07)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate('login')}
                className="relative px-5 py-2.5 rounded-xl text-sm font-semibold text-white overflow-hidden group"
                style={{
                  background: 'linear-gradient(135deg, #C41E3A, #E84363)',
                  boxShadow: '0 4px 16px rgba(196,30,58,0.3)',
                  letterSpacing: '0.02em',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)';
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(196,30,58,0.4)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 16px rgba(196,30,58,0.3)';
                }}
              >
                Login / Sign Up
              </button>
            )}
          </div>

          {/* Mobile burger */}
          <button
            className="md:hidden w-10 h-10 flex flex-col items-center justify-center gap-1.5"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="block rounded-full transition-all duration-300"
                style={{
                  width: 22, height: 1.5,
                  background: light ? 'rgba(255,255,255,0.8)' : '#1A1A1A',
                  transform: menuOpen
                    ? i === 0 ? 'rotate(45deg) translate(4px, 4px)'
                    : i === 2 ? 'rotate(-45deg) translate(4px, -4px)'
                    : 'scaleX(0)'
                    : 'none',
                }}
              />
            ))}
          </button>
        </div>

        {/* Mobile menu */}
        <div
          className="md:hidden overflow-hidden"
          style={{
            maxHeight: menuOpen ? '360px' : '0',
            background: 'rgba(255,255,255,0.97)',
            backdropFilter: 'blur(24px)',
            borderBottom: menuOpen ? '1px solid rgba(196,30,58,0.07)' : 'none',
            transition: 'max-height 0.35s cubic-bezier(0.4,0,0.2,1)',
          }}
        >
          <div className="px-6 py-4 flex flex-col gap-1">
            {navLinks.map(({ label, page }) => (
              <button key={page} onClick={() => navigate(page)}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200"
                style={{
                  color: currentPage === page ? '#C41E3A' : '#5A5A5A',
                  background: currentPage === page ? 'rgba(196,30,58,0.06)' : 'transparent',
                }}>
                {label}
              </button>
            ))}
            <div className="mt-2 pt-2 border-t border-gray-100">
              {user ? (
                <div className="flex items-center justify-between px-3 py-2">
                  <button onClick={() => navigate('profile')} className="flex items-center gap-2 text-sm font-medium text-charcoal">
                    <div className="w-7 h-7 rounded-full bg-crimson-gradient flex items-center justify-center text-white text-xs font-bold">
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    {user.name}
                  </button>
                  <button onClick={onLogout} className="text-sm text-crimson font-semibold">Logout</button>
                </div>
              ) : (
                <button onClick={() => navigate('login')}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient">
                  Login / Sign Up
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Scroll progress bar */}
      <div className="fixed top-0 left-0 z-[51] h-[2px] pointer-events-none"
        style={{
          width: `${scrollProgress}%`,
          background: 'linear-gradient(90deg, #8B0000, #C41E3A, #E84363)',
          transition: 'width 0.1s linear',
          boxShadow: '0 0 6px rgba(196,30,58,0.5)',
          display: scrolled ? 'block' : 'none',
        }}
      />
    </>
  );
}
