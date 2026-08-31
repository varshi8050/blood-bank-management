import { useState } from 'react';
import type { BloodGroup, User } from '../data/mockData';
import { auth, setTokens, isValidEmailAddress, isValidIndianMobile } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  onLogin: (user: User) => void;
  initialMode?: 'login' | 'signup';
}

const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function Auth({ navigate, showToast, onLogin, initialMode = 'login' }: Props) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  
  // Signup form state
  const [signupForm, setSignupForm] = useState({
    name: '',
    identifier: '',
    bloodGroup: '' as BloodGroup | '',
    password: '',
    confirmPassword: '',
    location: '',
    phone: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Show / Hide password states
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [showSignupConfirmPass, setShowSignupConfirmPass] = useState(false);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Registration success modal state
  const [registeredUser, setRegisteredUser] = useState<User | null>(null);

  // Helper validation for Email or Mobile
  const isValidEmailOrMobile = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return false;
    const isEmail = isValidEmailAddress(trimmed);
    const isPhone = isValidIndianMobile(trimmed);
    return isEmail || isPhone;
  };

  const validateLogin = () => {
    const e: Record<string, string> = {};
    if (!loginForm.identifier.trim()) {
      e.identifier = 'Email or Mobile Number is required';
    } else if (!isValidEmailOrMobile(loginForm.identifier)) {
      e.identifier = 'Please enter a valid Email address or Mobile number';
    }

    if (!loginForm.password) {
      e.password = 'Password is required';
    } else if (loginForm.password.length < 6) {
      e.password = 'Password must be at least 6 characters';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateSignup = () => {
    const e: Record<string, string> = {};
    if (!signupForm.name.trim()) {
      e.name = 'Full Name is required';
    }

    if (!signupForm.identifier.trim()) {
      e.identifier = 'Email or Mobile Number is required';
    } else if (!isValidEmailOrMobile(signupForm.identifier)) {
      e.identifier = 'Please enter a valid Email or Mobile number';
    }

    if (signupForm.identifier.includes('@')) {
      if (!signupForm.phone.trim()) e.phone = 'Indian mobile number is required';
      else if (!isValidIndianMobile(signupForm.phone)) e.phone = 'Enter a valid Indian mobile number';
    }

    if (!signupForm.bloodGroup) {
      e.bloodGroup = 'Please select your blood group';
    }

    if (!signupForm.password) {
      e.password = 'Password is required (min 6 characters)';
    } else if (signupForm.password.length < 6) {
      e.password = 'Password must be at least 6 characters';
    }

    if (!signupForm.confirmPassword) {
      e.confirmPassword = 'Please confirm your password';
    } else if (signupForm.password !== signupForm.confirmPassword) {
      e.confirmPassword = 'Passwords do not match';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Instant password matching check
  const passwordsMatch = signupForm.password && signupForm.confirmPassword && signupForm.password === signupForm.confirmPassword;
  const passwordsMismatch = signupForm.confirmPassword && signupForm.password !== signupForm.confirmPassword;

  const handleLogin = async () => {
    if (!validateLogin()) {
      showToast('Please fix the errors in the login form', 'error');
      return;
    }
    setLoading(true);
    try {
      const result = await auth.login(loginForm.identifier, loginForm.password);
      
      if (result.accessToken) {
        setTokens(result.accessToken, result.refreshToken);
        localStorage.setItem('user', JSON.stringify(result.user));
        
        const user: User = {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          bloodGroup: result.user.bloodGroup as BloodGroup,
          location: result.user.location,
          joinedDate: result.user.joinedDate,
          totalDonations: result.user.totalDonations || 0,
        };
        
        onLogin(user);
        showToast(`Welcome back, ${user.name}!`, 'success');
        navigate('home');
      } else {
        setErrors({ identifier: result.error || 'Login failed' });
        showToast(result.error || 'Invalid credentials', 'error');
      }
    } catch (error) {
      console.error('Login error:', error);
      showToast('Network error. Please check your connection and ensure the backend is running.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!validateSignup()) {
      if (passwordsMismatch) {
        showToast('Passwords do not match. Please ensure both passwords are identical.', 'error');
      } else {
        showToast('Please complete all required registration fields', 'error');
      }
      return;
    }

    setLoading(true);
    try {
      const isEmail = signupForm.identifier.includes('@');
      const userData = {
        name: signupForm.name.trim(),
        email: isEmail ? signupForm.identifier : `${signupForm.name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        password: signupForm.password,
        bloodGroup: signupForm.bloodGroup as string,
        phone: isEmail ? signupForm.phone.trim() : signupForm.identifier.trim(),
        location: signupForm.location.trim() || 'New York, NY',
      };

      const result = await auth.register(userData);
      
      if (result.user) {
        if (result.accessToken) {
          setTokens(result.accessToken, result.refreshToken);
        }
        
        const newUser: User = {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          bloodGroup: result.user.bloodGroup as BloodGroup,
          location: result.user.location,
          joinedDate: result.user.joinedDate,
          totalDonations: result.user.totalDonations || 0,
        };
        
        localStorage.setItem('user', JSON.stringify(newUser));
        setRegisteredUser(newUser);
        showToast('Account created successfully!', 'success');
      } else {
        setErrors({ identifier: result.error || 'Registration failed' });
        showToast(result.error || 'Registration failed', 'error');
      }
    } catch (error) {
      console.error('Signup error:', error);
      showToast('Network error. Please check your connection and ensure the backend is running.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = () => {
    if (!forgotIdentifier.trim() || !isValidEmailOrMobile(forgotIdentifier)) {
      setForgotError('Please enter a valid email or mobile number');
      return;
    }
    setForgotError('');
    setForgotSent(true);
    showToast(`Password reset link & code sent to ${forgotIdentifier}`, 'success');
  };

  const handleCompleteRegistrationLogin = () => {
    if (registeredUser) {
      onLogin(registeredUser);
      showToast(`Account created! Welcome to VitalFlow, ${registeredUser.name.split(' ')[0]}!`, 'success');
      navigate('home');
    }
  };

  const inputClass = (field: string) =>
    `input-field ${errors[field] ? 'border-crimson bg-red-50/20' : ''}`;

  return (
    <div className="min-h-screen bg-off-white pt-20 pb-16 flex items-center justify-center px-4 sm:px-6 animate-page">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-card overflow-hidden border border-black/6">
          {/* Header */}
          <div
            className="relative px-8 pt-9 pb-7 text-center overflow-hidden"
            style={{ background: 'linear-gradient(160deg, #1A0A0F 0%, #2A0B17 100%)' }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundImage: 'radial-gradient(circle at 50% 30%, rgba(196,30,58,0.25) 0%, transparent 65%)' }}
            />
            
            <div className="relative">
              {/* Clean 3D Droplet Brand Icon */}
              <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                <svg viewBox="0 0 44 56" width="38" height="48" style={{ filter: 'drop-shadow(0 4px 14px rgba(196,30,58,0.5))' }}>
                  <defs>
                    <radialGradient id="authDrop" cx="36%" cy="28%" r="68%">
                      <stop offset="0%" stopColor="#FFAEC0" />
                      <stop offset="35%" stopColor="#E84363" />
                      <stop offset="70%" stopColor="#C41E3A" />
                      <stop offset="100%" stopColor="#5C0A1A" />
                    </radialGradient>
                    <linearGradient id="authSpec" x1="0%" y1="0%" x2="70%" y2="100%">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                      <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                    </linearGradient>
                  </defs>
                  <path d="M22 4 C22 4, 5 22, 5 35 C5 45, 12 52, 22 52 C32 52, 39 45, 39 35 C39 22, 22 4, 22 4 Z" fill="url(#authDrop)" />
                  <path d="M19 14 C12 26, 9 36, 11 41 C9 36, 13 26, 19 16 Z" fill="url(#authSpec)" opacity="0.8" />
                  <ellipse cx="14" cy="20" rx="3" ry="5" fill="rgba(255,255,255,0.5)" transform="rotate(-22,14,20)" />
                </svg>
              </div>

              <h1 className="font-display text-2xl font-bold text-white tracking-wide">VitalFlow</h1>
              <p className="text-xs text-white/50 font-mono uppercase tracking-widest mt-0.5">Secure Donor & Patient Portal</p>

              {/* Mode toggle */}
              <div className="mt-5 inline-flex rounded-xl p-1" style={{ background: 'rgba(255,255,255,0.08)' }}>
                {(['login', 'signup'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => { setMode(m); setErrors({}); }}
                    className="px-6 py-2 text-sm font-semibold transition-all duration-200"
                    style={{
                      background: mode === m ? 'linear-gradient(135deg, #C41E3A, #E84363)' : 'transparent',
                      color: mode === m ? 'white' : 'rgba(255,255,255,0.6)',
                      borderRadius: '10px',
                      boxShadow: mode === m ? '0 2px 10px rgba(196,30,58,0.4)' : 'none',
                    }}
                  >
                    {m === 'login' ? 'Sign In' : 'Sign Up'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="px-7 py-7">
            {mode === 'login' ? (
              /* ─── LOGIN FORM ─── */
              <div className="space-y-4">
                {/* Email / Mobile input */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Email or Mobile Number <span className="text-crimson">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      className={inputClass('identifier')}
                      placeholder="you@example.com or +91 98765 43210"
                      value={loginForm.identifier}
                      onChange={e => {
                        setLoginForm(p => ({ ...p, identifier: e.target.value }));
                        setErrors(p => ({ ...p, identifier: '' }));
                      }}
                      onKeyDown={e => e.key === 'Enter' && handleLogin()}
                    />
                  </div>
                  {errors.identifier && <p className="mt-1 text-xs text-crimson font-medium">{errors.identifier}</p>}
                </div>

                {/* Password input with Show/Hide & Forgot Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider">
                      Password <span className="text-crimson">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => { setShowForgotModal(true); setForgotSent(false); setForgotIdentifier(loginForm.identifier); }}
                      className="text-xs text-crimson font-semibold hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showLoginPass ? 'text' : 'password'}
                      className={inputClass('password')}
                      placeholder="Enter your password"
                      value={loginForm.password}
                      onChange={e => {
                        setLoginForm(p => ({ ...p, password: e.target.value }));
                        setErrors(p => ({ ...p, password: '' }));
                      }}
                      onKeyDown={e => e.key === 'Enter' && handleLogin()}
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass(!showLoginPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-charcoal/40 hover:text-charcoal/80 transition-colors"
                      title={showLoginPass ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPass ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-xs text-crimson font-medium">{errors.password}</p>}
                </div>

                {/* Submit button */}
                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={loading}
                  className="w-full py-3.5 mt-3 rounded-2xl font-semibold text-white transition-all duration-300 shadow-crimson-sm hover:shadow-crimson hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  style={{
                    background: loading ? '#D1D5DB' : 'linear-gradient(135deg, #C41E3A, #E84363)',
                  }}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                      </svg>
                      Verifying Credentials…
                    </span>
                  ) : 'Sign In'}
                </button>

              </div>
            ) : (
              /* ─── SIGN UP FORM ─── */
              <div className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Full Name <span className="text-crimson">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputClass('name')}
                    placeholder="Jordan Rivera"
                    value={signupForm.name}
                    onChange={e => {
                      setSignupForm(p => ({ ...p, name: e.target.value }));
                      setErrors(p => ({ ...p, name: '' }));
                    }}
                  />
                  {errors.name && <p className="mt-1 text-xs text-crimson font-medium">{errors.name}</p>}
                </div>

                {/* Email / Mobile */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Email or Mobile Number <span className="text-crimson">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputClass('identifier')}
                    placeholder="you@example.com or +91 98765 43210"
                    value={signupForm.identifier}
                    onChange={e => {
                      setSignupForm(p => ({ ...p, identifier: e.target.value }));
                      setErrors(p => ({ ...p, identifier: '' }));
                    }}
                  />
                  {errors.identifier && <p className="mt-1 text-xs text-crimson font-medium">{errors.identifier}</p>}
                </div>

                {signupForm.identifier.includes('@') && (
                  <div>
                    <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                      Indian Mobile Number <span className="text-crimson">*</span>
                    </label>
                    <input
                      type="tel"
                      className={inputClass('phone')}
                      placeholder="+91 98765 43210"
                      value={signupForm.phone}
                      onChange={e => {
                        setSignupForm(p => ({ ...p, phone: e.target.value }));
                        setErrors(p => ({ ...p, phone: '' }));
                      }}
                    />
                    {errors.phone && <p className="mt-1 text-xs text-crimson font-medium">{errors.phone}</p>}
                  </div>
                )}

                {/* Blood Group Selection */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Blood Group <span className="text-crimson">*</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {bloodGroups.map(bg => (
                      <button
                        type="button"
                        key={bg}
                        onClick={() => {
                          setSignupForm(p => ({ ...p, bloodGroup: bg }));
                          setErrors(p => ({ ...p, bloodGroup: '' }));
                        }}
                        className="py-2 rounded-xl text-sm font-bold font-display transition-all duration-200"
                        style={{
                          background: signupForm.bloodGroup === bg ? 'linear-gradient(135deg, #C41E3A, #E84363)' : 'rgba(0,0,0,0.03)',
                          color: signupForm.bloodGroup === bg ? 'white' : '#4B5563',
                          border: `1.5px solid ${signupForm.bloodGroup === bg ? 'transparent' : '#E5E7EB'}`,
                          boxShadow: signupForm.bloodGroup === bg ? '0 2px 8px rgba(196,30,58,0.3)' : 'none',
                        }}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                  {errors.bloodGroup && <p className="mt-1 text-xs text-crimson font-medium">{errors.bloodGroup}</p>}
                </div>

                {/* Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Password */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                      Password <span className="text-crimson">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showSignupPass ? 'text' : 'password'}
                        className={inputClass('password')}
                        placeholder="Min. 6 chars"
                        value={signupForm.password}
                        onChange={e => {
                          setSignupForm(p => ({ ...p, password: e.target.value }));
                          setErrors(p => ({ ...p, password: '' }));
                        }}
                        style={{ paddingRight: 38 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPass(!showSignupPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-charcoal/40 hover:text-charcoal/80"
                      >
                        {showSignupPass ? (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                        ) : (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                        )}
                      </button>
                    </div>
                    {errors.password && <p className="mt-1 text-xs text-crimson font-medium">{errors.password}</p>}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                      Confirm <span className="text-crimson">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showSignupConfirmPass ? 'text' : 'password'}
                        className={`input-field ${
                          passwordsMismatch
                            ? 'border-crimson bg-red-50/30'
                            : passwordsMatch
                            ? 'border-green-500 bg-green-50/20'
                            : ''
                        }`}
                        placeholder="Re-enter password"
                        value={signupForm.confirmPassword}
                        onChange={e => {
                          setSignupForm(p => ({ ...p, confirmPassword: e.target.value }));
                          setErrors(p => ({ ...p, confirmPassword: '' }));
                        }}
                        style={{ paddingRight: 38 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirmPass(!showSignupConfirmPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-charcoal/40 hover:text-charcoal/80"
                      >
                        {showSignupConfirmPass ? (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                        ) : (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Explicit Password Match / Mismatch Message */}
                {passwordsMismatch && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-crimson text-xs font-semibold animate-fadeIn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                    <span>Passwords do not match</span>
                  </div>
                )}
                {passwordsMatch && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-semibold animate-fadeIn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                    <span>Passwords match</span>
                  </div>
                )}
                {errors.confirmPassword && !passwordsMismatch && (
                  <p className="text-xs text-crimson font-medium">{errors.confirmPassword}</p>
                )}

                {/* Location (City / State) */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Location (City, State)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="New York, NY"
                    value={signupForm.location}
                    onChange={e => setSignupForm(p => ({ ...p, location: e.target.value }))}
                  />
                </div>

                {/* Submit button */}
                <button
                  type="button"
                  onClick={handleSignup}
                  disabled={loading || Boolean(passwordsMismatch)}
                  className="w-full py-3.5 mt-2 rounded-2xl font-semibold text-white transition-all duration-300 shadow-crimson-sm hover:shadow-crimson hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                  style={{
                    background: loading || passwordsMismatch ? '#9CA3AF' : 'linear-gradient(135deg, #C41E3A, #E84363)',
                  }}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                      </svg>
                      Creating Account…
                    </span>
                  ) : 'Complete Registration'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Admin Portal Link */}
        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('admin-login')}
            className="text-xs text-charcoal/40 hover:text-crimson transition-colors font-mono uppercase tracking-widest inline-flex items-center gap-1.5"
          >
            <span>Authorized Personnel</span>
            <span className="text-crimson font-bold">Admin Portal →</span>
          </button>
        </div>
      </div>

      {/* ─── FORGOT PASSWORD MODAL ─── */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowForgotModal(false); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-md animate-bounceIn shadow-2xl border border-black/8 relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-rose-mist text-crimson font-bold">
                  🔑
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-charcoal">Password Recovery</h3>
                  <p className="text-xs text-charcoal/50">Reset your VitalFlow account access</p>
                </div>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all"
              >
                ✕
              </button>
            </div>

            {!forgotSent ? (
              <div className="space-y-4 mt-4">
                <p className="text-xs text-charcoal/70 leading-relaxed">
                  Enter your registered <strong className="text-charcoal">Email address or Mobile number</strong>. We will dispatch a secure 6-digit verification code and password reset link.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Email or Mobile Number
                  </label>
                  <input
                    type="text"
                    className={`input-field ${forgotError ? 'border-crimson' : ''}`}
                    placeholder="you@example.com or +91 98765 43210"
                    value={forgotIdentifier}
                    onChange={e => { setForgotIdentifier(e.target.value); setForgotError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleForgotSubmit()}
                  />
                  {forgotError && <p className="mt-1 text-xs text-crimson font-medium">{forgotError}</p>}
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleForgotSubmit}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all"
                  >
                    Send Reset Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 space-y-4 animate-fadeIn">
                <div className="w-14 h-14 mx-auto rounded-full bg-green-100 text-green-600 flex items-center justify-center text-2xl">
                  ✓
                </div>
                <h4 className="font-display text-lg font-bold text-charcoal">Reset Instructions Sent</h4>
                <p className="text-xs text-charcoal/60 leading-relaxed max-w-xs mx-auto">
                  A verification link &amp; code has been sent to <strong className="text-charcoal">{forgotIdentifier}</strong>. Please check your inbox or SMS.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm"
                  >
                    Back to Sign In
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── POLISHED SIGN UP SUCCESS CELEBRATION MODAL ─── */}
      {registeredUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        >
          <div className="bg-white rounded-3xl p-8 w-full max-w-md animate-bounceIn shadow-2xl border border-crimson/15 text-center relative overflow-hidden">
            {/* Ambient celebration glow */}
            <div
              className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(196,30,58,0.2) 0%, transparent 70%)', filter: 'blur(30px)' }}
            />

            {/* Animated Checkmark Badge */}
            <div className="relative w-20 h-20 mx-auto mb-5">
              <div className="w-20 h-20 rounded-full bg-green-50 border-4 border-green-500/20 flex items-center justify-center text-green-600 text-3xl shadow-lg">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-crimson-gradient text-white text-xs font-bold flex items-center justify-center shadow-md">
                {registeredUser.bloodGroup}
              </div>
            </div>

            <h3 className="font-display text-2xl font-bold text-charcoal">
              Welcome, {registeredUser.name.split(' ')[0]}!
            </h3>
            <p className="mt-2 text-sm text-charcoal/60 leading-relaxed">
              Your VitalFlow donor account is active and verified. You are now part of our life-saving community.
            </p>

            {/* Account Details pill */}
            <div className="my-5 p-4 rounded-2xl bg-off-white border border-gray-200/60 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-charcoal/50">Donor ID:</span>
                <span className="font-mono font-semibold text-charcoal">{registeredUser.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal/50">Blood Group:</span>
                <span className="font-display font-bold text-crimson text-sm">{registeredUser.bloodGroup}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal/50">Contact:</span>
                <span className="font-semibold text-charcoal">{registeredUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal/50">Location:</span>
                <span className="font-semibold text-charcoal">{registeredUser.location}</span>
              </div>
            </div>

            <button
              onClick={handleCompleteRegistrationLogin}
              className="w-full py-3.5 rounded-2xl font-semibold text-white bg-crimson-gradient shadow-crimson hover:shadow-crimson-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            >
              Continue to Dashboard →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
