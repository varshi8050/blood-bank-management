import { useEffect, useState } from 'react';
import { type BloodGroup } from '../data/mockData';
import { bloodRequest, hospital as hospitalAPI, isValidIndianMobile } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  isLoggedIn: boolean;
  onAddRequest: (r: {
    patientName: string; bloodGroup: BloodGroup; units: number;
    hospital: string; location: string; contact: string;
  }) => void;
}

type SubmitStatus = 'idle' | 'loading' | 'success';
const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function EmergencyRequest({ navigate, showToast, isLoggedIn, onAddRequest }: Props) {
  const [form, setForm] = useState({
    patientName: '',
    bloodGroup: '' as BloodGroup | '',
    units: '',
    hospital: '',
    hospitalId: '',
    location: '',
    contact: '',
    isUrgent: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [requestId, setRequestId] = useState('');
  const [hospitalsList, setHospitalsList] = useState<any[]>([]);

  useEffect(() => {
    hospitalAPI.getAll()
      .then(result => { if (Array.isArray(result)) setHospitalsList(result); })
      .catch(error => console.warn('Could not load hospitals:', error));
  }, []);

  const set = (field: string, value: string | boolean) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(p => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.patientName.trim()) e.patientName = 'Patient name is required';
    if (!form.bloodGroup) e.bloodGroup = 'Blood group is required';
    if (!form.units || parseInt(form.units) < 1) e.units = 'Enter valid units';
    if (!form.hospitalId || !hospitalsList.some(hospital => hospital.id === form.hospitalId)) e.hospital = 'Select a hospital from the database';
    if (!form.location.trim()) e.location = 'Location is required';
    if (!form.contact.trim()) e.contact = 'Indian contact number is required';
    else if (!isValidIndianMobile(form.contact)) e.contact = 'Enter a valid Indian mobile number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setStatus('loading');
    
    try {
      const requestData = {
        patientName: form.patientName,
        bloodGroup: form.bloodGroup as string,
        units: parseInt(form.units),
        contact: form.contact,
        hospital: form.hospital,
        hospitalId: form.hospitalId,
        location: form.location,
        reason: `Emergency request for ${form.patientName} at ${form.hospital}`,
        isEmergency: form.isUrgent,
      };

      const result = await bloodRequest.create(requestData);
      
      if (result.request) {
        const id = result.request.id || 'REQ' + Math.floor(Math.random() * 9000 + 1000);
        setRequestId(id);
        onAddRequest({
          patientName: form.patientName,
          bloodGroup: form.bloodGroup as BloodGroup,
          units: parseInt(form.units),
          hospital: form.hospital,
          location: form.location,
          contact: form.contact,
        });
        setStatus('success');
        showToast('Emergency request submitted successfully!', 'success');
      } else {
        showToast(result.error || 'Failed to submit request', 'error');
        setStatus('idle');
      }
    } catch (error) {
      console.error('Submit error:', error);
      showToast('Emergency request was not saved. Please try again when the server is available.', 'error');
      setStatus('idle');
    }
  };

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-off-white pt-16 flex items-center justify-center px-6 animate-page">
        <div className="max-w-md w-full text-center">
          {/* Success animation */}
          <div className="relative w-32 h-32 mx-auto mb-8">
            <div
              className="absolute inset-0 rounded-full"
              style={{ background: 'rgba(196,30,58,0.08)', animation: 'rippleSuccess 1.2s ease-out 0.3s forwards' }}
            />
            <div
              className="absolute inset-0 rounded-full"
              style={{ background: 'rgba(196,30,58,0.12)', animation: 'rippleSuccess 1.2s ease-out 0.5s forwards' }}
            />
            <div
              className="relative w-32 h-32 rounded-full bg-crimson-gradient flex items-center justify-center shadow-crimson-lg"
              style={{ animation: 'bounceIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.1s both' }}
            >
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <h2
            className="font-display text-3xl font-bold text-charcoal mb-3"
            style={{ animation: 'fadeUp 0.6s ease-out 0.4s both' }}
          >
            Request Submitted!
          </h2>
          <p
            className="text-charcoal/55 mb-6"
            style={{ animation: 'fadeUp 0.6s ease-out 0.5s both' }}
          >
            Your emergency blood request has been received. Our team is actively sourcing <strong className="text-charcoal">{form.units} unit{parseInt(form.units) > 1 ? 's' : ''} of {form.bloodGroup}</strong>.
          </p>

          {/* Request ID */}
          <div
            className="rounded-2xl p-5 mb-6 text-left"
            style={{
              background: 'rgba(196,30,58,0.04)',
              border: '1px solid rgba(196,30,58,0.12)',
              animation: 'fadeUp 0.6s ease-out 0.6s both',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-charcoal/40">Request ID</span>
              <span className="font-mono font-semibold text-crimson text-lg">{requestId}</span>
            </div>
            {[
              ['Patient', form.patientName],
              ['Blood Group', form.bloodGroup],
              ['Units', form.units],
              ['Hospital', form.hospital],
              ['Status', 'Processing'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between py-2 border-t border-black/5">
                <span className="text-sm text-charcoal/50">{label}</span>
                <span className={`text-sm font-medium ${label === 'Status' ? 'text-blue-600' : 'text-charcoal'}`}>{val}</span>
              </div>
            ))}
          </div>

          {/* Status timeline */}
          <div
            className="rounded-2xl p-5 mb-8 text-left"
            style={{
              background: 'white',
              border: '1px solid rgba(0,0,0,0.06)',
              animation: 'fadeUp 0.6s ease-out 0.7s both',
            }}
          >
            <h4 className="text-sm font-semibold text-charcoal mb-4">Request Status</h4>
            {[
              { label: 'Request Received', done: true, active: false },
              { label: 'Matching Donors', done: false, active: true },
              { label: 'Blood Sourced', done: false, active: false },
              { label: 'Ready for Pickup', done: false, active: false },
            ].map(({ label, done, active }, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center ${done ? 'bg-crimson-gradient' : active ? 'border-2 border-crimson' : 'border-2 border-gray-200 bg-white'}`}
                  style={active ? { animation: 'heartbeat 1.2s ease-in-out infinite' } : {}}>
                  {done && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                    <path d="M20 6L9 17l-5-5" strokeLinecap="round" />
                  </svg>}
                  {active && <div className="w-2 h-2 rounded-full bg-crimson" />}
                </div>
                <span className={`text-sm ${done ? 'text-charcoal' : active ? 'text-crimson font-medium' : 'text-charcoal/30'}`}>
                  {label}
                </span>
                {active && <span className="ml-auto text-xs font-mono text-charcoal/40">In progress…</span>}
              </div>
            ))}
          </div>

          <div className="flex gap-3" style={{ animation: 'fadeUp 0.6s ease-out 0.8s both' }}>
            <button
              onClick={() => { setStatus('idle'); setForm({ patientName: '', bloodGroup: '', units: '', hospital: '', hospitalId: '', location: '', contact: '', isUrgent: true }); }}
              className="flex-1 py-3 rounded-xl text-sm font-semibold border border-gray-200 text-charcoal hover:bg-gray-50 transition-colors"
            >
              New Request
            </button>
            <button
              onClick={() => navigate('find')}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm"
            >
              Find More Blood
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-off-white pt-16 animate-page">
      {/* Header */}
      <div
        className="py-12 px-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1A0A0F 0%, #2C0D18 50%, #1A1A1A 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(196,30,58,0.2) 0%, transparent 60%)' }} />
        <div className="relative max-w-3xl mx-auto text-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono tracking-widest uppercase mb-5"
            style={{ background: 'rgba(196,30,58,0.15)', color: '#FF8FA3', border: '1px solid rgba(196,30,58,0.2)' }}
          >
            <span className="w-2 h-2 rounded-full bg-crimson animate-heartbeat" />
            Emergency Services — Priority Response
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white mb-3">
            Emergency Blood Request
          </h1>
          <p className="text-white/50 text-base">
            Critical requests are prioritized. Average response time: <strong className="text-white/80">45 minutes</strong>.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl mx-auto px-6 py-12">
        <div className="bg-white rounded-3xl p-8 shadow-card" style={{ border: '1px solid rgba(0,0,0,0.06)' }}>
          {/* Urgency toggle */}
          <div className="flex items-center justify-between p-4 rounded-2xl mb-8"
            style={{ background: form.isUrgent ? '#FFF1F2' : '#F5F5F7', border: `1.5px solid ${form.isUrgent ? 'rgba(196,30,58,0.2)' : '#E5E5E5'}`, transition: 'all 0.3s' }}>
            <div>
              <h3 className="font-semibold text-charcoal text-sm">Mark as Emergency</h3>
              <p className="text-xs text-charcoal/50 mt-0.5">Priority processing & donor matching</p>
            </div>
            <button
              onClick={() => set('isUrgent', !form.isUrgent)}
              className="relative w-12 h-6 rounded-full transition-all duration-300"
              style={{ background: form.isUrgent ? '#C41E3A' : '#D1D5DB' }}
            >
              <div className="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-300"
                style={{ left: form.isUrgent ? 'calc(100% - 20px)' : '4px' }} />
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Patient Name */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Patient Name <span className="text-crimson">*</span>
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Full name of patient"
                value={form.patientName}
                onChange={e => set('patientName', e.target.value)}
              />
              {errors.patientName && <p className="mt-1.5 text-xs text-crimson">{errors.patientName}</p>}
            </div>

            {/* Blood Group */}
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Blood Group <span className="text-crimson">*</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {bloodGroups.map(bg => (
                  <button
                    key={bg}
                    onClick={() => set('bloodGroup', bg)}
                    className="py-2.5 rounded-xl text-sm font-bold font-display transition-all duration-200"
                    style={{
                      background: form.bloodGroup === bg ? 'linear-gradient(135deg, #C41E3A, #E84363)' : 'rgba(0,0,0,0.04)',
                      color: form.bloodGroup === bg ? 'white' : '#4B4B4B',
                      border: `1.5px solid ${form.bloodGroup === bg ? 'transparent' : '#E5E5E5'}`,
                      transform: form.bloodGroup === bg ? 'scale(1.05)' : 'scale(1)',
                    }}
                  >
                    {bg}
                  </button>
                ))}
              </div>
              {errors.bloodGroup && <p className="mt-1.5 text-xs text-crimson">{errors.bloodGroup}</p>}
            </div>

            {/* Units */}
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Units Required <span className="text-crimson">*</span>
              </label>
              <input
                type="number"
                className="input-field"
                placeholder="Number of units"
                value={form.units}
                onChange={e => set('units', e.target.value)}
                min="1"
              />
              {errors.units && <p className="mt-1.5 text-xs text-crimson">{errors.units}</p>}
            </div>

            {/* Hospital */}
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Hospital / Clinic <span className="text-crimson">*</span>
              </label>
              <select
                className="input-field"
                value={form.hospitalId}
                disabled={hospitalsList.length === 0}
                onChange={e => {
                  const selected = hospitalsList.find(hospital => hospital.id === e.target.value);
                  setForm(p => ({ ...p, hospitalId: e.target.value, hospital: selected?.name || '', location: selected ? `${selected.city}, ${selected.address}` : '' }));
                  setErrors(p => ({ ...p, hospital: '', location: '' }));
                }}
              >
                <option value="">{hospitalsList.length === 0 ? 'Loading hospitals...' : 'Select a hospital'}</option>
                {hospitalsList.map(hospital => <option key={hospital.id} value={hospital.id}>{hospital.name} — {hospital.city}</option>)}
              </select>
              {errors.hospital && <p className="mt-1.5 text-xs text-crimson">{errors.hospital}</p>}
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Location <span className="text-crimson">*</span>
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="City, State"
                value={form.location}
                onChange={e => set('location', e.target.value)}
              />
              {errors.location && <p className="mt-1.5 text-xs text-crimson">{errors.location}</p>}
            </div>

            {/* Contact */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">
                Contact Number <span className="text-crimson">*</span>
              </label>
              <input
                type="tel"
                className="input-field"
                placeholder="+91 98765 43210"
                value={form.contact}
                onChange={e => set('contact', e.target.value)}
              />
              {errors.contact && <p className="mt-1.5 text-xs text-crimson">{errors.contact}</p>}
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={status === 'loading'}
            className="w-full mt-8 py-4 rounded-2xl font-bold text-white text-base transition-all duration-300 relative overflow-hidden"
            style={{
              background: form.isUrgent
                ? 'linear-gradient(135deg, #8B0000, #C41E3A)'
                : 'linear-gradient(135deg, #C41E3A, #E84363)',
              boxShadow: '0 8px 32px rgba(196,30,58,0.35)',
              letterSpacing: '0.02em',
            }}
            onMouseEnter={(e) => {
              if (status !== 'loading') {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-3px)';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 16px 48px rgba(196,30,58,0.5)';
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 32px rgba(196,30,58,0.35)';
            }}
          >
            {status === 'loading' ? (
              <span className="flex items-center justify-center gap-3">
                <svg className="animate-spin-slow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                Processing Request…
              </span>
            ) : (
              <span className="flex items-center justify-center gap-3">
                {form.isUrgent && (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round" />
                    <line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round" />
                  </svg>
                )}
                Request Blood Now
              </span>
            )}
          </button>

          <p className="mt-4 text-center text-xs text-charcoal/40">
            By submitting, you agree to our{' '}
            <span className="text-crimson cursor-pointer">Terms of Service</span>
          </p>
        </div>
      </div>
    </div>
  );
}
