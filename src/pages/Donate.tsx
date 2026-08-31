import { useState, useEffect } from 'react';
import { donation as donationAPI, hospital as hospitalAPI, user as userAPI } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  isLoggedIn: boolean;
}

export default function Donate({ navigate, showToast, isLoggedIn }: Props) {
  const [activeStep, setActiveStep] = useState(0);
  const [eligibilityAnswers, setEligibilityAnswers] = useState<Record<number, boolean>>({});
  const [eligibilityDone, setEligibilityDone] = useState(false);
  const [eligible, setEligible] = useState<boolean | null>(null);

  // Schedule Donation Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [scheduleForm, setScheduleForm] = useState({
    hospitalId: '',
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    units: 1,
  });
  const [scheduling, setScheduling] = useState(false);
  const [scheduledSuccess, setScheduledSuccess] = useState<any | null>(null);
  const [donorEligibility, setDonorEligibility] = useState<{ canDonate: boolean; nextEligibleDate?: string | null; remainingDays?: number } | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('.scroll-animate').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [eligibilityDone]);

  useEffect(() => {
    // Load verified hospitals for the dropdown
    hospitalAPI.getAll().then(res => {
      if (Array.isArray(res) && res.length > 0) {
        setHospitalsList(res);
        setScheduleForm(p => ({ ...p, hospitalId: res[0].id }));
      }
    }).catch(err => console.warn('Could not load hospitals:', err));
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      setDonorEligibility(null);
      return;
    }
    setCheckingEligibility(true);
    userAPI.getProfile()
      .then(profile => {
        setDonorEligibility({
          canDonate: profile.canDonate !== false,
          nextEligibleDate: profile.nextEligibleDate,
          remainingDays: profile.nextEligibleDate
            ? Math.max(0, Math.ceil((new Date(profile.nextEligibleDate).getTime() - Date.now()) / 86400000))
            : undefined,
        });
      })
      .catch(error => console.warn('Could not check donation eligibility:', error))
      .finally(() => setCheckingEligibility(false));
  }, [isLoggedIn]);

  const steps = [
    {
      number: '01',
      title: 'Register',
      subtitle: 'Create your profile',
      desc: 'Sign up and complete your donor profile with blood type and medical history. Takes less than 3 minutes.',
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
    {
      number: '02',
      title: 'Donate',
      subtitle: 'Give at a partner center',
      desc: 'Visit any of our partner blood banks. The whole process takes about 45 minutes including a health check.',
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 2L5 9l3 1-5 12 5-3 1 3 3-8 3 2z" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      number: '03',
      title: 'Save a Life',
      subtitle: 'Your impact, tracked',
      desc: 'Each donation can save up to 3 lives. Track your impact, earn badges, and build your donation history.',
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
    },
  ];

  const eligibilityQuestions = [
    'Are you between 18 and 65 years old?',
    'Do you weigh at least 110 lbs (50 kg)?',
    'Have you not donated blood in the last 90 days?',
    'Are you in good health today?',
    'Have you had no recent tattoos or piercings (last 3 months)?',
  ];

  const handleEligibilityAnswer = (idx: number, val: boolean) => {
    const updated = { ...eligibilityAnswers, [idx]: val };
    setEligibilityAnswers(updated);
    if (Object.keys(updated).length === eligibilityQuestions.length) {
      setEligibilityDone(true);
      setEligible(Object.values(updated).every(Boolean));
    }
  };

  const handleOpenSchedule = () => {
    if (!isLoggedIn) {
      showToast('Please sign in to schedule a donation appointment', 'info');
      navigate('login');
      return;
    }
    if (checkingEligibility) {
      showToast('Checking your donation eligibility…', 'info');
      return;
    }
    if (donorEligibility?.canDonate === false) {
      showToast(`You can donate again in ${donorEligibility.remainingDays || 1} days`, 'error');
      return;
    }
    setScheduledSuccess(null);
    setShowScheduleModal(true);
  };

  const handleScheduleSubmit = async () => {
    if (donorEligibility?.canDonate === false) {
      showToast(`You can donate again in ${donorEligibility.remainingDays || 1} days`, 'error');
      return;
    }
    if (!scheduleForm.hospitalId && hospitalsList.length > 0) {
      scheduleForm.hospitalId = hospitalsList[0].id;
    }

    setScheduling(true);
    try {
      const res = await donationAPI.schedule({
        hospitalId: scheduleForm.hospitalId,
        scheduledDate: new Date(scheduleForm.scheduledDate).toISOString(),
        units: Number(scheduleForm.units) || 1,
      });

      if (res.donation) {
        setScheduledSuccess(res.donation);
        showToast('Donation appointment scheduled and saved to database!', 'success');
      } else {
        showToast(res.error || 'Failed to schedule donation', 'error');
      }
    } catch (err) {
      console.error('Schedule donation error:', err);
      showToast('Network error while scheduling donation', 'error');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="min-h-screen bg-off-white pt-16 animate-page">
      {/* Hero */}
      <section
        className="py-20 px-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #1A0A0F 0%, #2C0D18 50%, #1A1A1A 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 60% 40%, rgba(196,30,58,0.15) 0%, transparent 60%)' }} />
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono tracking-widest uppercase mb-6"
            style={{ background: 'rgba(196,30,58,0.12)', color: '#FF8FA3', border: '1px solid rgba(196,30,58,0.2)' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="#FF8FA3" stroke="none">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            Become a Donor
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-bold text-white mb-5">
            Your Blood. <span className="text-gradient">Their Life.</span>
          </h1>
          <p className="text-white/50 text-lg max-w-xl mx-auto mb-10">
            One donation. Three lives saved. Schedule your appointment online, receive a confirmation call, and track your impact directly in the database.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={handleOpenSchedule}
              className="px-10 py-4 rounded-2xl font-bold text-white text-base bg-crimson-gradient shadow-crimson transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-crimson-lg"
            >
              📅 Schedule a Donation
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('eligibility-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-8 py-4 rounded-2xl font-semibold text-white/90 text-base bg-white/10 hover:bg-white/15 border border-white/20 transition-all cursor-pointer"
            >
              Check Eligibility
            </button>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 scroll-animate">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-charcoal">How to Donate</h2>
            <p className="mt-3 text-charcoal/50 text-sm">Simple three-step process</p>
          </div>

          {/* Step progress line */}
          <div className="relative">
            <div className="hidden md:block absolute top-10 left-1/2 -translate-x-1/2 w-2/3 h-0.5 bg-gradient-to-r from-transparent via-rose-pale to-transparent" />

            <div className="grid md:grid-cols-3 gap-10">
              {steps.map(({ number, title, subtitle, desc, icon }, i) => (
                <div
                  key={number}
                  className="relative scroll-animate cursor-pointer"
                  style={{ transitionDelay: `${i * 120}ms` }}
                  onClick={() => setActiveStep(i)}
                >
                  {/* Step dot */}
                  <div className="flex justify-center mb-8">
                    <div
                      className="relative w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-300"
                      style={{
                        background: activeStep === i
                          ? 'linear-gradient(135deg, #C41E3A, #E84363)'
                          : activeStep > i
                            ? 'linear-gradient(135deg, #16A34A, #22C55E)'
                            : 'white',
                        color: activeStep >= i ? 'white' : '#9CA3AF',
                        boxShadow: activeStep === i ? '0 12px 40px rgba(196,30,58,0.3)' : '0 4px 16px rgba(0,0,0,0.08)',
                        transform: activeStep === i ? 'scale(1.1)' : 'scale(1)',
                      }}
                    >
                      {activeStep > i ? (
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M20 6L9 17l-5-5" strokeLinecap="round" />
                        </svg>
                      ) : icon}
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="font-mono text-xs text-charcoal/25 tracking-widest uppercase mb-2">{number}</div>
                    <h3 className="font-display text-2xl font-bold text-charcoal mb-1">{title}</h3>
                    <p className="text-crimson text-xs font-semibold tracking-wider uppercase mb-3">{subtitle}</p>
                    <p className="text-charcoal/55 text-sm leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Eligibility Check */}
      <section id="eligibility-section" className="py-16 px-6 bg-white">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10 scroll-animate">
            <h2 className="font-display text-3xl font-bold text-charcoal">Check Your Eligibility</h2>
            <p className="mt-2 text-charcoal/50 text-sm">Answer 5 quick questions to find out if you can donate today.</p>
          </div>

          {!eligibilityDone ? (
            <div className="space-y-4">
              {eligibilityQuestions.map((q, i) => (
                <div
                  key={i}
                  className="rounded-2xl p-5 scroll-animate"
                  style={{
                    background: eligibilityAnswers[i] !== undefined
                      ? eligibilityAnswers[i] ? '#F0FDF4' : '#FFF1F2'
                      : 'white',
                    border: `1px solid ${eligibilityAnswers[i] !== undefined ? eligibilityAnswers[i] ? '#86EFAC' : 'rgba(196,30,58,0.2)' : 'rgba(0,0,0,0.06)'}`,
                    transition: 'all 0.3s',
                    transitionDelay: `${i * 60}ms`,
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium text-charcoal flex-1">
                      <span className="font-mono text-xs text-charcoal/30 mr-2">{String(i + 1).padStart(2, '0')}</span>
                      {q}
                    </p>
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleEligibilityAnswer(i, true)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer"
                        style={{
                          background: eligibilityAnswers[i] === true ? '#16A34A' : 'rgba(22,163,74,0.08)',
                          color: eligibilityAnswers[i] === true ? 'white' : '#16A34A',
                          border: `1.5px solid ${eligibilityAnswers[i] === true ? '#16A34A' : 'rgba(22,163,74,0.2)'}`,
                        }}
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => handleEligibilityAnswer(i, false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer"
                        style={{
                          background: eligibilityAnswers[i] === false ? '#C41E3A' : 'rgba(196,30,58,0.06)',
                          color: eligibilityAnswers[i] === false ? 'white' : '#C41E3A',
                          border: `1.5px solid ${eligibilityAnswers[i] === false ? '#C41E3A' : 'rgba(196,30,58,0.15)'}`,
                        }}
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="rounded-3xl p-10 text-center animate-bounceIn"
              style={{
                background: eligible ? 'linear-gradient(135deg, #F0FDF4, #DCFCE7)' : '#FFF1F2',
                border: `1.5px solid ${eligible ? '#86EFAC' : 'rgba(196,30,58,0.2)'}`,
              }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: eligible ? '#16A34A' : '#C41E3A' }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  {eligible
                    ? <path d="M20 6L9 17l-5-5" strokeLinecap="round" />
                    : <><line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" /><line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" /></>
                  }
                </svg>
              </div>
              <h3 className="font-display text-2xl font-bold mb-2" style={{ color: eligible ? '#166534' : '#9F1239' }}>
                {eligible ? 'You are Eligible to Donate!' : 'Not Eligible Right Now'}
              </h3>
              <p className="text-sm mb-6" style={{ color: eligible ? '#15803D' : '#9F1239', opacity: 0.8 }}>
                {eligible
                  ? 'Great news! You meet the criteria. Choose a partner center and schedule your donation.'
                  : 'You don\'t meet all criteria at this time. You may become eligible in the future.'}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => { setEligibilityAnswers({}); setEligibilityDone(false); setEligible(null); }}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border text-charcoal cursor-pointer"
                  style={{ borderColor: '#E5E5E5', background: 'white' }}
                >
                  Retake
                </button>
                {eligible && (
                  <button
                    onClick={handleOpenSchedule}
                    className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson cursor-pointer transition-all"
                  >
                    📅 Schedule Now
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── SCHEDULE DONATION MODAL ─── */}
      {showScheduleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget && !scheduling) setShowScheduleModal(false); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg animate-bounceIn shadow-2xl border border-black/8 relative">
            {!scheduledSuccess ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-rose-mist text-crimson flex items-center justify-center text-lg font-bold">
                      🩸
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-charcoal">Schedule Blood Donation</h3>
                      <p className="text-xs text-charcoal/50">Appointment saved directly to database</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowScheduleModal(false)}
                    disabled={scheduling}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Select Hospital */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                      Select Blood Donation Center / Hospital <span className="text-crimson">*</span>
                    </label>
                    <select
                      className="input-field py-2.5 text-sm cursor-pointer"
                      value={scheduleForm.hospitalId}
                      onChange={e => setScheduleForm(p => ({ ...p, hospitalId: e.target.value }))}
                    >
                      {hospitalsList.length === 0 ? (
                        <option value="">Memorial Medical Center (New York)</option>
                      ) : (
                        hospitalsList.map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} — {h.city} ({h.address})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* Scheduled Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                        Appointment Date <span className="text-crimson">*</span>
                      </label>
                      <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        className="input-field py-2 text-sm"
                        value={scheduleForm.scheduledDate}
                        onChange={e => setScheduleForm(p => ({ ...p, scheduledDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                        Units to Donate
                      </label>
                      <select
                        className="input-field py-2 text-sm cursor-pointer"
                        value={scheduleForm.units}
                        onChange={e => setScheduleForm(p => ({ ...p, units: Number(e.target.value) }))}
                      >
                        <option value={1}>1 Unit (475 mL Whole Blood)</option>
                        <option value={2}>2 Units (Power Red)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-rose-mist/40 border border-crimson/10 text-xs text-charcoal/70">
                    <p className="font-semibold text-crimson mb-0.5">Quick Health Reminder:</p>
                    <p>Drink plenty of water and eat a healthy iron-rich meal prior to your appointment.</p>
                  </div>
                  {donorEligibility?.canDonate === false && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      You are in the mandatory 90-day cooldown. You can schedule again on {donorEligibility.nextEligibleDate ? new Date(donorEligibility.nextEligibleDate).toLocaleDateString() : 'your next eligible date'}.
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-6 mt-5 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    disabled={scheduling}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleScheduleSubmit}
                    disabled={scheduling}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {scheduling ? (
                      <>
                        <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                        </svg>
                        <span>Confirming…</span>
                      </>
                    ) : (
                      <span>Confirm Appointment</span>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-3xl mx-auto shadow-sm">
                  ✓
                </div>
                <h3 className="font-display text-2xl font-bold text-charcoal">Donation Scheduled!</h3>
                <p className="text-sm text-charcoal/60 max-w-sm mx-auto">
                  Your appointment has been registered and synced in the database.
                </p>

                <div className="p-4 rounded-2xl bg-off-white border border-black/6 text-left text-xs space-y-2 max-w-xs mx-auto">
                  <div className="flex justify-between">
                    <span className="text-charcoal/50">Tracking Number:</span>
                    <span className="font-mono font-bold text-charcoal">{scheduledSuccess.donationNumber || scheduledSuccess.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-charcoal/50">Date:</span>
                    <span className="font-semibold text-charcoal">{new Date(scheduledSuccess.scheduledDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-charcoal/50">Status:</span>
                    <span className="font-semibold text-indigo-600 capitalize">{scheduledSuccess.status}</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowScheduleModal(false)}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      setShowScheduleModal(false);
                      navigate('profile');
                    }}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer"
                  >
                    View in Profile →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
