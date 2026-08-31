import { useState, useEffect } from 'react';
import { type User, type BloodGroup } from '../data/mockData';
import { user as userAPI, donation as donationAPI, bloodRequest as bloodRequestAPI, hospital as hospitalAPI, isValidEmailAddress, isValidIndianMobile } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  user: User;
  navigate: (page: Page) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  onLogout: () => void;
  onUpdateUser?: (user: User) => void;
}

const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function Profile({ user, navigate, showToast, onLogout, onUpdateUser }: Props) {
  const [activeTab, setActiveTab] = useState<'overview' | 'donations' | 'requests'>('overview');
  
  // Live user profile synced from database
  const [liveUser, setLiveUser] = useState<User>(user);
  
  // Real data state from database
  const [donations, setDonations] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loadingDonations, setLoadingDonations] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Edit Profile Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone,
    location: user.location,
    bloodGroup: user.bloodGroup,
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Schedule Donation Modal State
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [scheduleForm, setScheduleForm] = useState({
    hospitalId: '',
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    units: 1,
  });
  const [scheduling, setScheduling] = useState(false);

  // Sync profile, donations, and requests from database on mount
  useEffect(() => {
    let isMounted = true;

    const syncDatabaseData = async () => {
      // 1. Fetch latest user profile from database
      setLoadingProfile(true);
      try {
        const profileRes = await userAPI.getProfile();
        if (profileRes && profileRes.id && isMounted) {
          const syncedUser: User = {
            id: profileRes.id,
            name: profileRes.name,
            email: profileRes.email,
            phone: profileRes.phone,
            location: profileRes.location,
            bloodGroup: profileRes.bloodGroup as BloodGroup,
            joinedDate: profileRes.joinedDate || user.joinedDate,
            totalDonations: profileRes.totalDonations !== undefined ? profileRes.totalDonations : user.totalDonations,
            lastDonation: profileRes.lastDonation || null,
            nextEligibleDate: profileRes.nextEligibleDate || null,
            canDonate: profileRes.canDonate !== false,
          };
          setLiveUser(syncedUser);
          if (onUpdateUser) {
            onUpdateUser(syncedUser);
          }
        }
      } catch (err) {
        console.warn('Profile sync from database error:', err);
      } finally {
        if (isMounted) setLoadingProfile(false);
      }

      // 2. Fetch user's real donation history from database
      setLoadingDonations(true);
      try {
        const donRes = await donationAPI.getHistory();
        if (Array.isArray(donRes) && isMounted) {
          setDonations(donRes);
        }
      } catch (err) {
        console.warn('Donation history fetch error:', err);
      } finally {
        if (isMounted) setLoadingDonations(false);
      }

      // 3. Fetch user's real blood requests from database
      setLoadingRequests(true);
      try {
        const reqRes = await bloodRequestAPI.getAll();
        if (Array.isArray(reqRes) && isMounted) {
          setRequests(reqRes);
        }
      } catch (err) {
        console.warn('Blood requests fetch error:', err);
      } finally {
        if (isMounted) setLoadingRequests(false);
      }

      // 4. Fetch hospitals for schedule dropdown
      try {
        const hosps = await hospitalAPI.getAll();
        if (Array.isArray(hosps) && hosps.length > 0 && isMounted) {
          setHospitalsList(hosps);
          setScheduleForm(p => ({ ...p, hospitalId: hosps[0].id }));
        }
      } catch (err) {
        console.warn('Hospitals fetch error:', err);
      }
    };

    syncDatabaseData();
    const refreshTimer = window.setInterval(syncDatabaseData, 5000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  const tabs: { id: 'overview' | 'donations' | 'requests'; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'donations', label: 'Donations', count: donations.length },
    { id: 'requests', label: 'Requests', count: requests.length },
  ];

  const statusColors: Record<string, { background: string; color: string }> = {
    pending:    { background: '#FEF9C3', color: '#92400E' },
    processing: { background: '#DBEAFE', color: '#1D4ED8' },
    approved:   { background: '#DCFCE7', color: '#166534' },
    rejected:   { background: '#FEE2E2', color: '#991B1B' },
    fulfilled:  { background: '#DCFCE7', color: '#166534' },
    cancelled:  { background: '#F3F4F6', color: '#6B7280' },
    completed:  { background: '#DCFCE7', color: '#166534' },
    scheduled:  { background: '#E0E7FF', color: '#3730A3' },
  };

  const openEditModal = () => {
    setEditForm({
      name: liveUser.name,
      email: liveUser.email,
      phone: liveUser.phone,
      location: liveUser.location,
      bloodGroup: liveUser.bloodGroup,
    });
    setEditErrors({});
    setShowEditModal(true);
  };

  const validateEdit = () => {
    const errs: Record<string, string> = {};
    if (!editForm.name.trim()) errs.name = 'Full Name is required';
    if (!editForm.email.trim()) errs.email = 'Email address is required';
    else if (!isValidEmailAddress(editForm.email)) errs.email = 'Please enter a valid email address';
    if (!editForm.phone.trim()) errs.phone = 'Indian mobile number is required';
    else if (!isValidIndianMobile(editForm.phone)) errs.phone = 'Enter a valid Indian mobile number';
    if (!editForm.location.trim()) errs.location = 'Location is required';
    setEditErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveProfile = async () => {
    if (!validateEdit()) {
      showToast('Please correct the highlighted fields', 'error');
      return;
    }

    setSaving(true);
    
    try {
      // Call backend API to update profile in database
      const result = await userAPI.updateProfile({
        name: editForm.name.trim(),
        bloodGroup: editForm.bloodGroup,
        phone: editForm.phone.trim(),
        location: editForm.location.trim(),
      });

      if (result.user) {
        const updatedUser: User = {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          location: result.user.location,
          bloodGroup: result.user.bloodGroup as BloodGroup,
          joinedDate: result.user.joinedDate || liveUser.joinedDate,
          totalDonations: result.user.totalDonations !== undefined ? result.user.totalDonations : liveUser.totalDonations,
          lastDonation: result.user.lastDonation || null,
          nextEligibleDate: result.user.nextEligibleDate || null,
          canDonate: result.user.canDonate !== false,
        };

        setLiveUser(updatedUser);

        if (onUpdateUser) {
          onUpdateUser(updatedUser);
        }

        setSaving(false);
        setShowEditModal(false);
        showToast('Profile updated successfully in database!', 'success');
      } else {
        showToast(result.error || 'Failed to update profile', 'error');
        setSaving(false);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      // Fallback local update
      const updatedUser: User = {
        ...liveUser,
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        location: editForm.location.trim(),
        bloodGroup: editForm.bloodGroup,
      };

      setLiveUser(updatedUser);
      if (onUpdateUser) {
        onUpdateUser(updatedUser);
      }

      setSaving(false);
      setShowEditModal(false);
      showToast('Profile updated locally (backend offline)', 'info');
    }
  };

  // Schedule Donation submission
  const handleScheduleDonation = async () => {
    setScheduling(true);
    try {
      const res = await donationAPI.schedule({
        hospitalId: scheduleForm.hospitalId || (hospitalsList[0] && hospitalsList[0].id) || '',
        scheduledDate: new Date(scheduleForm.scheduledDate).toISOString(),
        units: Number(scheduleForm.units) || 1,
      });

      if (res.donation) {
        setDonations(prev => [res.donation, ...prev]);
        setShowScheduleModal(false);
        setActiveTab('donations');
        showToast('Donation appointment scheduled and saved to database!', 'success');
      } else {
        showToast(res.error || 'Failed to schedule donation', 'error');
      }
    } catch (err) {
      console.error('Schedule error:', err);
      showToast('Network error while scheduling appointment', 'error');
    } finally {
      setScheduling(false);
    }
  };

  const completedDonationsCount = donations.filter(d => d.status === 'completed').length;

  const nextEligibleDate = liveUser.nextEligibleDate ? new Date(liveUser.nextEligibleDate) : null;
  const cooldownActive = liveUser.canDonate === false && nextEligibleDate;
  const cooldownDays = cooldownActive && nextEligibleDate
    ? Math.max(0, Math.ceil((nextEligibleDate.getTime() - Date.now()) / 86400000))
    : 0;

  return (
    <div className="min-h-screen bg-off-white pt-16 animate-page">
      {/* Hero card */}
      <div
        className="relative overflow-hidden py-12 px-6"
        style={{ background: 'linear-gradient(160deg, #1A0A0F 0%, #2C0D18 60%, #1A1A1A 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 70% 30%, rgba(196,30,58,0.2) 0%, transparent 55%)' }}
        />

        <div className="relative max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Avatar & Info */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div
                  className="w-24 h-24 rounded-3xl flex items-center justify-center text-white text-3xl font-bold font-display shadow-crimson"
                  style={{ background: 'linear-gradient(135deg, #8B0000, #C41E3A, #E84363)' }}
                >
                  {liveUser.name.split(' ').map(n => n[0]).join('').slice(0, 2) || 'U'}
                </div>
                <div
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md"
                  style={{ background: 'linear-gradient(135deg, #C41E3A, #E84363)', border: '2px solid #1A0A0F' }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="white" stroke="none">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </div>
              </div>

              {/* Info */}
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-1.5">
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-white tracking-wide">{liveUser.name}</h1>
                  <span className="blood-badge text-sm shadow-sm">{liveUser.bloodGroup}</span>
                  {loadingProfile && (
                    <span className="text-[11px] font-mono text-white/50 animate-pulse flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Syncing database…
                    </span>
                  )}
                </div>
                <p className="text-white/60 text-sm mb-3 flex flex-wrap items-center gap-2">
                  <span>{liveUser.email}</span>
                  <span>•</span>
                  <span>{liveUser.phone}</span>
                  <span>•</span>
                  <span>{liveUser.location}</span>
                </p>
                <div className="flex flex-wrap gap-6">
                  {[
                    { label: 'Donations', val: completedDonationsCount },
                    { label: 'Lives Saved', val: completedDonationsCount * 3 },
                    { label: 'Member Since', val: liveUser.joinedDate ? new Date(liveUser.joinedDate).getFullYear().toString() : new Date().getFullYear().toString() },
                  ].map(({ label, val }) => (
                    <div key={label}>
                      <div className="font-display text-2xl font-bold text-white">{val}</div>
                      <div className="text-[11px] text-white/40 font-mono uppercase tracking-wider mt-0.5">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <button
                onClick={openEditModal}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 cursor-pointer shadow-sm hover:bg-white/15"
                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Edit Profile</span>
              </button>

              <button
                onClick={() => setShowScheduleModal(true)}
                className="flex-1 md:flex-none px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm transition-all duration-200 hover:shadow-crimson hover:-translate-y-0.5 cursor-pointer"
              >
                Donate Now
              </button>
              
              <button
                onClick={() => { onLogout(); navigate('home'); showToast('Logged out successfully', 'info'); }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer hover:bg-white/10"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="sticky top-16 z-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 flex gap-1">
          {tabs.map(({ id, label, count }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className="flex items-center gap-2 px-5 py-4 text-sm font-medium transition-all duration-200 border-b-2 cursor-pointer"
              style={{
                color: activeTab === id ? '#C41E3A' : '#6B7280',
                borderColor: activeTab === id ? '#C41E3A' : 'transparent',
                fontWeight: activeTab === id ? 600 : 500,
              }}
            >
              <span>{label}</span>
              {count !== undefined && (
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-mono font-bold"
                  style={{
                    background: activeTab === id ? 'rgba(196,30,58,0.12)' : '#F3F4F6',
                    color: activeTab === id ? '#C41E3A' : '#6B7280',
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-9">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Profile & Impact Cards Grid */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Personal Details Card */}
              <div className="bg-white rounded-3xl p-6 shadow-card border border-black/6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-display text-lg font-semibold text-charcoal">Personal Details (Database)</h3>
                  <button
                    onClick={openEditModal}
                    className="text-xs font-semibold text-crimson hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Edit Info</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
                <div className="space-y-3.5">
                  {[
                    { label: 'Full Name', val: liveUser.name, icon: '👤' },
                    { label: 'Email', val: liveUser.email, icon: '📧' },
                    { label: 'Phone / Mobile', val: liveUser.phone, icon: '📱' },
                    { label: 'Location', val: liveUser.location, icon: '📍' },
                    { label: 'Blood Group', val: liveUser.bloodGroup, icon: '🩸', highlight: true },
                  ].map(({ label, val, icon, highlight }) => (
                    <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{icon}</span>
                        <span className="text-sm text-charcoal/50">{label}</span>
                      </div>
                      <span className={`text-sm font-medium ${highlight ? 'font-display font-bold text-crimson text-base' : 'text-charcoal'}`}>
                        {val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Impact card */}
              <div className="bg-white rounded-3xl p-6 shadow-card border border-black/6">
                <h3 className="font-display text-lg font-semibold text-charcoal mb-5">Your Life-Saving Impact</h3>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl text-center" style={{ background: 'linear-gradient(135deg, #FFF1F2, #FFF8F8)', border: '1px solid rgba(196,30,58,0.1)' }}>
                    <div className="font-display text-5xl font-bold text-crimson mb-1">{completedDonationsCount}</div>
                    <div className="text-xs text-charcoal/50 font-mono uppercase tracking-widest">Total Completed Donations</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl text-center bg-green-50 border border-green-200/60">
                      <div className="font-display text-2xl font-bold text-green-700">{completedDonationsCount * 3}</div>
                      <div className="text-xs text-green-700/70 font-mono mt-0.5">Lives Saved</div>
                    </div>
                    <div className="p-3.5 rounded-2xl text-center bg-blue-50 border border-blue-200/60">
                      <div className="font-display text-2xl font-bold text-blue-700">{completedDonationsCount * 475}</div>
                      <div className="text-xs text-blue-700/70 font-mono mt-0.5">mL Donated</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={`rounded-3xl p-5 border ${cooldownActive ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${cooldownActive ? 'bg-amber-200 text-amber-800' : 'bg-emerald-200 text-emerald-800'}`}>{cooldownActive ? '90' : '✓'}</div>
                <div>
                  <h3 className="font-display font-semibold text-charcoal">{cooldownActive ? 'Donation cooldown active' : 'You are eligible to donate'}</h3>
                  <p className="text-sm text-charcoal/60 mt-1">
                    {cooldownActive
                      ? `${cooldownDays} day${cooldownDays === 1 ? '' : 's'} remaining. You can schedule again on ${nextEligibleDate?.toLocaleDateString()}.`
                      : 'A 90-day cooldown starts after each completed donation.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Badges & Achievements */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-black/6">
              <h3 className="font-display text-lg font-semibold text-charcoal mb-4">Milestone Badges</h3>
              <div className="flex flex-wrap gap-3">
                {[
                  { icon: '🥇', label: 'First Donation', earned: completedDonationsCount >= 1 },
                  { icon: '🌟', label: '3 Donations', earned: completedDonationsCount >= 3 },
                  { icon: '💎', label: '5 Donations', earned: completedDonationsCount >= 5 },
                  { icon: '🏆', label: '10 Donations', earned: completedDonationsCount >= 10 },
                  { icon: '❤️', label: 'Emergency Ready', earned: true },
                  { icon: '🌍', label: 'Community Champion', earned: true },
                ].map(({ icon, label, earned }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-all"
                    style={{
                      background: earned ? 'linear-gradient(135deg, #FFF1F2, #FFE4EA)' : '#F5F5F7',
                      border: `1px solid ${earned ? 'rgba(196,30,58,0.2)' : '#E5E5E5'}`,
                      opacity: earned ? 1 : 0.5,
                    }}
                  >
                    <span className="text-lg" style={{ filter: earned ? 'none' : 'grayscale(1)' }}>{icon}</span>
                    <span className={`text-xs font-semibold ${earned ? 'text-charcoal' : 'text-charcoal/40'}`}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Donations tab */}
        {activeTab === 'donations' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-charcoal">Donation History</h2>
                <p className="text-xs text-charcoal/50">Recorded donations from your account in the database</p>
              </div>
              <button
                onClick={() => setShowScheduleModal(true)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson cursor-pointer transition-all"
              >
                + Schedule Donation
              </button>
            </div>

            {loadingDonations ? (
              <div className="space-y-3">
                {[1, 2].map(i => (
                  <div key={i} className="bg-white rounded-2xl p-5 border border-black/6 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : donations.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-black/6">
                <div className="text-5xl mb-4">🩸</div>
                <h3 className="font-display text-xl font-semibold text-charcoal mb-2">No donations recorded yet</h3>
                <p className="text-charcoal/50 text-sm mb-6 max-w-sm mx-auto">
                  Your donation appointments and history will be saved directly to the database once scheduled.
                </p>
                <button
                  onClick={() => setShowScheduleModal(true)}
                  className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient cursor-pointer shadow-crimson-sm hover:shadow-crimson transition-all"
                >
                  Schedule a Donation
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-crimson/30 to-transparent" />
                <div className="space-y-4">
                  {donations.map((don) => (
                    <div key={don.id || don.donationNumber} className="relative pl-20">
                      <div
                        className="absolute left-6 top-6 w-4 h-4 rounded-full border-2 bg-white shadow-sm"
                        style={{ borderColor: '#C41E3A' }}
                      >
                        <div className="absolute inset-1 rounded-full bg-crimson" />
                      </div>

                      <div className="bg-white rounded-2xl p-5 shadow-card border border-black/6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-charcoal text-sm">
                                {don.hospital || don.location || 'Partner Blood Center'}
                              </span>
                              {don.donationNumber && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-gray-100 text-charcoal/70">
                                  {don.donationNumber}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-charcoal/50 font-mono">
                              {don.date ? new Date(don.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Scheduled'}
                              {' · '}{don.units || 1} unit whole blood
                            </div>
                          </div>
                          <span
                            className="px-3 py-1 rounded-full text-xs font-semibold capitalize"
                            style={statusColors[don.status] || statusColors.completed}
                          >
                            {don.status || 'scheduled'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Requests tab */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-charcoal">My Blood Requests</h2>
                <p className="text-xs text-charcoal/50">Emergency and routine requests submitted by your account</p>
              </div>
              <button
                onClick={() => navigate('emergency')}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-crimson bg-crimson/10 border border-crimson/20 hover:bg-crimson/15 cursor-pointer transition-colors"
              >
                + Create Emergency Request
              </button>
            </div>

            {loadingRequests ? (
              <div className="space-y-3">
                {[1, 2].map(i => (
                  <div key={i} className="bg-white rounded-2xl p-5 border border-black/6 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-black/6">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="font-display text-xl font-semibold text-charcoal mb-2">No blood requests submitted</h3>
                <p className="text-charcoal/50 text-sm mb-6 max-w-sm mx-auto">
                  When you submit emergency or standard requests for blood, they will appear here with live tracking.
                </p>
                <button
                  onClick={() => navigate('emergency')}
                  className="px-6 py-3 rounded-xl text-sm font-semibold text-crimson bg-crimson/10 border border-crimson/30 hover:bg-crimson/20 transition-all cursor-pointer"
                >
                  Create Emergency Request
                </button>
              </div>
            ) : (
              requests.map(req => (
                <div key={req.id || req.requestNumber} className="bg-white rounded-2xl p-5 shadow-card border border-black/6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shadow-sm"
                        style={{ background: 'linear-gradient(135deg, #C41E3A, #E84363)' }}
                      >
                        {req.bloodGroup}
                      </div>
                      <div>
                        <div className="font-semibold text-charcoal text-sm">{req.patientName}</div>
                        <div className="text-xs text-charcoal/40 font-mono">{req.requestNumber || req.id}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {req.isEmergency && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
                          URGENT
                        </span>
                      )}
                      <span
                        className="px-3 py-1 rounded-full text-xs font-semibold capitalize"
                        style={statusColors[req.status] || statusColors.pending}
                      >
                        {req.status}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-charcoal/60 bg-off-white/80 p-3 rounded-xl">
                    <div><span className="block text-charcoal/40 mb-0.5">Units Required</span>{req.units} units</div>
                    <div><span className="block text-charcoal/40 mb-0.5">Hospital / Center</span>{req.hospital || 'Assigned Center'}</div>
                    <div><span className="block text-charcoal/40 mb-0.5">Date</span>{req.date ? new Date(req.date).toLocaleDateString() : 'Recent'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ─── SCHEDULE DONATION MODAL ─── */}
      {showScheduleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget && !scheduling) setShowScheduleModal(false); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg animate-bounceIn shadow-2xl border border-black/8 relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-mist text-crimson flex items-center justify-center text-lg font-bold">
                  🩸
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-charcoal">Schedule Blood Donation</h3>
                  <p className="text-xs text-charcoal/50">Save appointment directly into the database</p>
                </div>
              </div>
              <button
                type="button"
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
                  Select Blood Center / Hospital <span className="text-crimson">*</span>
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

              {/* Date and Units */}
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
                    <option value={1}>1 Unit (475 mL)</option>
                    <option value={2}>2 Units (Power Red)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-6 mt-6 border-t border-gray-100">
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
                onClick={handleScheduleDonation}
                disabled={scheduling}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {scheduling ? (
                  <>
                    <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                    </svg>
                    <span>Saving to Database…</span>
                  </>
                ) : (
                  <span>Confirm Appointment</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── EDIT PERSONAL INFORMATION MODAL ─── */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget && !saving) setShowEditModal(false); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg animate-bounceIn shadow-2xl border border-black/8 relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-mist text-crimson flex items-center justify-center font-bold text-lg">
                  ✏️
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-charcoal">Edit Personal Information</h3>
                  <p className="text-xs text-charcoal/50">Update and sync your profile directly to the database</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={saving}
                className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-crimson">*</span>
                </label>
                <input
                  type="text"
                  className={`input-field ${editErrors.name ? 'border-crimson bg-red-50/20' : ''}`}
                  placeholder="Your Full Name"
                  value={editForm.name}
                  onChange={e => { setEditForm(p => ({ ...p, name: e.target.value })); setEditErrors(p => ({ ...p, name: '' })); }}
                />
                {editErrors.name && <p className="mt-1 text-xs text-crimson font-medium">{editErrors.name}</p>}
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Email Address <span className="text-crimson">*</span>
                  </label>
                  <input
                    type="email"
                    className={`input-field ${editErrors.email ? 'border-crimson bg-red-50/20' : ''}`}
                    placeholder="you@example.com"
                    value={editForm.email}
                    onChange={e => { setEditForm(p => ({ ...p, email: e.target.value })); setEditErrors(p => ({ ...p, email: '' })); }}
                  />
                  {editErrors.email && <p className="mt-1 text-xs text-crimson font-medium">{editErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                    Phone / Mobile <span className="text-crimson">*</span>
                  </label>
                  <input
                    type="tel"
                    className={`input-field ${editErrors.phone ? 'border-crimson bg-red-50/20' : ''}`}
                    placeholder="+91 98765 43210"
                    value={editForm.phone}
                    onChange={e => { setEditForm(p => ({ ...p, phone: e.target.value })); setEditErrors(p => ({ ...p, phone: '' })); }}
                  />
                  {editErrors.phone && <p className="mt-1 text-xs text-crimson font-medium">{editErrors.phone}</p>}
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                  Location (City, State) <span className="text-crimson">*</span>
                </label>
                <input
                  type="text"
                  className={`input-field ${editErrors.location ? 'border-crimson bg-red-50/20' : ''}`}
                  placeholder="New York, NY"
                  value={editForm.location}
                  onChange={e => { setEditForm(p => ({ ...p, location: e.target.value })); setEditErrors(p => ({ ...p, location: '' })); }}
                />
                {editErrors.location && <p className="mt-1 text-xs text-crimson font-medium">{editErrors.location}</p>}
              </div>

              {/* Blood Group */}
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1.5">
                  Blood Group
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {bloodGroups.map(bg => (
                    <button
                      type="button"
                      key={bg}
                      onClick={() => setEditForm(p => ({ ...p, bloodGroup: bg }))}
                      className="py-2 rounded-xl text-sm font-bold font-display transition-all cursor-pointer"
                      style={{
                        background: editForm.bloodGroup === bg ? 'linear-gradient(135deg, #C41E3A, #E84363)' : 'rgba(0,0,0,0.03)',
                        color: editForm.bloodGroup === bg ? 'white' : '#4B5563',
                        border: `1.5px solid ${editForm.bloodGroup === bg ? 'transparent' : '#E5E7EB'}`,
                      }}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 pt-6 mt-6 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={saving}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saving}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                    </svg>
                    <span>Saving to Database…</span>
                  </>
                ) : (
                  <span>Save to Database</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
