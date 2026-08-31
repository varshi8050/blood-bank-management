import { useEffect } from 'react';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';
interface Props { navigate: (page: Page) => void; }

export default function About({ navigate }: Props) {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('.scroll-animate').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-off-white pt-16 animate-page">
      {/* Hero */}
      <section
        className="py-24 px-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0D0D0D 0%, #1A0A0F 50%, #1A1A1A 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 40%, rgba(196,30,58,0.18) 0%, transparent 55%)' }} />
        <div className="relative max-w-4xl mx-auto text-center">
          <h1 className="font-display text-5xl md:text-6xl font-bold text-white mb-6">
            About <span className="text-gradient">VitalFlow</span>
          </h1>
          <p className="text-white/55 text-lg max-w-2xl mx-auto leading-relaxed">
            We're on a mission to eliminate blood shortages by connecting donors, patients, and blood banks through intelligent, real-time technology.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div className="scroll-animate">
            <span className="font-mono text-xs tracking-widest uppercase text-crimson mb-3 block">Our Mission</span>
            <h2 className="font-display text-4xl font-bold text-charcoal mb-5 leading-tight">
              No patient should wait for the blood they need.
            </h2>
            <p className="text-charcoal/60 leading-relaxed mb-5">
              VitalFlow was founded in 2024 after a critical shortage of O-negative blood delayed surgeries at three major hospitals simultaneously. We knew there had to be a better way.
            </p>
            <p className="text-charcoal/60 leading-relaxed">
              Today, we operate a real-time network spanning 86 blood banks across 42 cities, processing over 2,400 requests every month with an average fulfillment time of 47 minutes.
            </p>
          </div>

          {/* Visual grid */}
          <div className="grid grid-cols-2 gap-4 scroll-animate">
            {[
              { val: '18,420+', label: 'Lives Saved', color: '#FFF1F2', border: 'rgba(196,30,58,0.12)', text: '#C41E3A' },
              { val: '4,230+', label: 'Active Donors', color: '#F0FDF4', border: 'rgba(22,163,74,0.12)', text: '#16A34A' },
              { val: '86', label: 'Partner Banks', color: '#EFF6FF', border: 'rgba(37,99,235,0.12)', text: '#2563EB' },
              { val: '47 min', label: 'Avg. Fulfillment', color: '#FFFBEB', border: 'rgba(217,119,6,0.12)', text: '#D97706' },
            ].map(({ val, label, color, border, text }, i) => (
              <div
                key={label}
                className="rounded-3xl p-6 text-center card-hover"
                style={{ background: color, border: `1px solid ${border}`, transitionDelay: `${i * 80}ms` }}
              >
                <div className="font-display text-3xl font-bold mb-1" style={{ color: text }}>{val}</div>
                <div className="text-xs text-charcoal/50 font-mono uppercase tracking-wider">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12 scroll-animate">
            <h2 className="font-display text-3xl font-bold text-charcoal">What Drives Us</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: '⚡', title: 'Speed', desc: 'Every second counts in an emergency. Our system processes requests and notifies donors in under 60 seconds.' },
              { icon: '🔒', title: 'Trust', desc: 'End-to-end verified donors, HIPAA-compliant data handling, and transparent request tracking.' },
              { icon: '🌍', title: 'Reach', desc: 'From major cities to rural hospitals, we\'re building the most extensive blood network in the country.' },
            ].map(({ icon, title, desc }, i) => (
              <div
                key={title}
                className="p-8 rounded-3xl card-hover scroll-animate"
                style={{ background: '#FAFAFA', border: '1px solid rgba(0,0,0,0.06)', transitionDelay: `${i * 100}ms` }}
              >
                <div className="text-4xl mb-5">{icon}</div>
                <h3 className="font-display text-xl font-bold text-charcoal mb-3">{title}</h3>
                <p className="text-charcoal/55 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="py-20 px-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #8B0000 0%, #C41E3A 50%, #E84363 100%)' }}
      >
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="font-display text-4xl font-bold text-white mb-5">Ready to save a life?</h2>
          <p className="text-white/60 mb-8">Join thousands of donors making a difference every day.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <button onClick={() => navigate('donate')}
              className="px-8 py-4 rounded-2xl font-bold text-crimson text-base bg-white shadow-lg transition-all duration-300 hover:-translate-y-1">
              Become a Donor
            </button>
            <button onClick={() => navigate('find')}
              className="px-8 py-4 rounded-2xl font-bold text-white text-base border-2 border-white/30 transition-all duration-300 hover:bg-white/10">
              Find Blood
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
