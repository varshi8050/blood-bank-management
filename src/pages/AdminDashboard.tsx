import { useState, useMemo, useEffect } from 'react';
import {
  type BloodInventory,
  type BloodRequest,
  type BloodGroup,
  type Donor,
} from '../data/mockData';
import { admin, inventory as inventoryAPI, bloodRequest as bloodRequestAPI, donation as donationAPI, isValidEmailAddress, isValidIndianMobile } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  onAdminLogout: () => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function AdminDashboard({
  navigate,
  onAdminLogout,
  showToast,
}: Props) {
  const [activeTab, setActiveTab] = useState<'inventory' | 'requests' | 'donations' | 'donors'>('inventory');
  
  // Inventory state
  const [inventory, setInventory] = useState<BloodInventory[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<BloodInventory | null>(null);
  const [newItem, setNewItem] = useState({ bloodGroup: '' as BloodGroup | '', units: '', hospital: '', city: '', location: '' });

  // Donors management state
  const [donorsList, setDonorsList] = useState<Donor[]>([]);
  const [donorSearch, setDonorSearch] = useState('');
  const [donorGroupFilter, setDonorGroupFilter] = useState<'ALL' | BloodGroup>('ALL');
  const [donorStatusFilter, setDonorStatusFilter] = useState<'ALL' | 'eligible' | 'cooldown'>('ALL');
  const [showAddDonorModal, setShowAddDonorModal] = useState(false);
  const [newDonor, setNewDonor] = useState({
    name: '',
    bloodGroup: 'O+' as BloodGroup,
    email: '',
    phone: '',
    location: '',
    totalDonations: '1',
  });

  // Emergency contact modal state
  const [emergencyModalDonor, setEmergencyModalDonor] = useState<Donor | null>(null);
  const [emergencyActionType, setEmergencyActionType] = useState<'call' | 'email' | null>(null);
  const [emergencyHospital, setEmergencyHospital] = useState('Memorial Medical Center');
  const [emergencyUnits, setEmergencyUnits] = useState('2');
  const [dispatching, setDispatching] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({
    totalUsers: 0,
    totalDonations: 0,
    totalRequests: 0,
    fulfilledRequests: 0,
    totalHospitals: 0,
    emergencyRequests: 0,
  });

  // Requests state synced with backend database
  const [requestsList, setRequestsList] = useState<BloodRequest[]>([]);
  const [donationsList, setDonationsList] = useState<any[]>([]);

  // Load data on mount
  useEffect(() => {
    const loadData = async (notify = true) => {
      try {
        setLoading(true);
        
        // Load admin stats
        const stats = await admin.getStats();
        setStatsData(stats);
        
        // Load inventory
        const inventoryData = await inventoryAPI.getAll();
        const mappedInventory: BloodInventory[] = inventoryData.map((item: any) => ({
          id: item.id,
          bloodGroup: item.bloodGroup as BloodGroup,
          units: item.units,
          hospital: item.hospitalName || 'Hospital',
          city: item.city || 'Unknown',
          location: item.location || item.city || 'Unknown',
          status: item.units >= 10 ? 'available' : item.units >= 5 ? 'low' : 'critical',
          lastUpdated: new Date(item.lastUpdated).toLocaleDateString(),
        }));
        setInventory(mappedInventory);

        // Load blood requests from database
        try {
          const liveReqs = await bloodRequestAPI.getAll();
          if (Array.isArray(liveReqs)) {
            const mappedReqs: BloodRequest[] = liveReqs.map((r: any) => ({
              id: r.requestNumber || r.id,
              patientName: r.patientName,
              bloodGroup: r.bloodGroup as BloodGroup,
              units: r.units,
              hospital: r.hospital || 'Memorial Medical Center',
              location: r.location || 'New York, NY',
              contact: r.contact || '+1 (555) 000-0000',
              status: r.status as BloodRequest['status'],
              isEmergency: Boolean(r.isEmergency),
              date: r.date ? new Date(r.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              userId: r.userId,
              helpers: r.helpers || [],
            }));
            setRequestsList(mappedReqs);
          }
        } catch (rErr) {
          console.warn('Could not load blood requests for admin:', rErr);
        }

        try {
          const liveDonations = await donationAPI.getAll();
          if (Array.isArray(liveDonations)) setDonationsList(liveDonations);
        } catch (dErr) {
          console.warn('Could not load donations for admin:', dErr);
        }

        // Load donors/users from database
        try {
          const usersData = await admin.getUsers(1, 50);
          if (usersData && Array.isArray(usersData.users) && usersData.users.length > 0) {
            const mappedDonors: Donor[] = usersData.users.map((u: any) => ({
              id: u.id,
              name: u.name,
              bloodGroup: u.bloodGroup as BloodGroup,
              email: u.email,
              phone: u.phone || '+1 (555) 000-0000',
              location: u.location || 'New York, NY',
              lastDonation: u.lastDonation || '',
              totalDonations: u.totalDonations || 0,
              status: u.isActive && u.medicalClearance && u.canDonate !== false ? 'eligible' : 'cooldown',
              isAvailable: Boolean(u.isActive),
              age: u.age || 28,
              gender: u.gender || 'Donor',
              medicalClearance: Boolean(u.medicalClearance),
            }));
            setDonorsList(mappedDonors);
          }
        } catch (uErr) {
          console.warn('Could not load users list for admin:', uErr);
        }
        
        if (notify) showToast('Admin dashboard loaded successfully', 'success');
      } catch (error) {
        console.error('Failed to load admin data:', error);
        showToast('Failed to load data from backend. Using cached data.', 'error');
        // Keep mock data as fallback
      } finally {
        setLoading(false);
      }
    };

    loadData();
    const refreshTimer = window.setInterval(() => loadData(false), 5000);
    return () => window.clearInterval(refreshTimer);
  }, [showToast]);

  const tabs: { id: 'inventory' | 'requests' | 'donations' | 'donors'; label: string; count?: number }[] = [
    { id: 'inventory', label: 'Blood Inventory', count: inventory.length },
    { id: 'requests', label: 'Blood Requests', count: requestsList.length },
    { id: 'donations', label: 'Donation Appointments', count: donationsList.length },
    { id: 'donors', label: 'Donor Information & Emergency', count: donorsList.length },
  ];

  const totalUnits = inventory.reduce((s, i) => s + i.units, 0);
  const criticalCount = inventory.filter(i => i.status === 'critical').length;
  const pendingRequests = requestsList.filter(r => r.status === 'pending' || r.status === 'processing').length;
  const availableDonorsCount = donorsList.filter(d => d.status === 'eligible').length;

  // Use stats from API if available
  const displayStats = {
    totalUnits: statsData.totalDonations || totalUnits,
    criticalCount: criticalCount,
    pendingRequests: statsData.emergencyRequests || pendingRequests,
    availableDonorsCount: statsData.totalUsers || availableDonorsCount,
  };

  // Filtered Donors
  const filteredDonors = useMemo(() => {
    return donorsList.filter(d => {
      const matchSearch =
        d.name.toLowerCase().includes(donorSearch.toLowerCase()) ||
        d.location.toLowerCase().includes(donorSearch.toLowerCase()) ||
        d.email.toLowerCase().includes(donorSearch.toLowerCase()) ||
        d.phone.includes(donorSearch) ||
        d.bloodGroup.toLowerCase().includes(donorSearch.toLowerCase());
      
      const matchGroup = donorGroupFilter === 'ALL' || d.bloodGroup === donorGroupFilter;
      const matchStatus = donorStatusFilter === 'ALL' || d.status === donorStatusFilter;

      return matchSearch && matchGroup && matchStatus;
    });
  }, [donorsList, donorSearch, donorGroupFilter, donorStatusFilter]);

  // Inventory handlers
  const handleDeleteInventory = async (id: string) => {
    setInventory(p => p.filter(i => i.id !== id));
    try {
      await inventoryAPI.delete(id);
      showToast('Inventory item removed from database', 'info');
    } catch (err) {
      console.warn('Backend delete error:', err);
      showToast('Inventory item removed locally', 'info');
    }
  };

  const handleAddOrUpdateInventory = async () => {
    if (!newItem.bloodGroup || !newItem.units || !newItem.hospital || !newItem.city) {
      showToast('Please fill in all required fields', 'error');
      return;
    }
    const units = parseInt(newItem.units);
    const status: BloodInventory['status'] = units < 5 ? 'critical' : units < 15 ? 'low' : 'available';

    if (editingItem) {
      setInventory(p =>
        p.map(i =>
          i.id === editingItem.id
            ? {
                ...i,
                bloodGroup: newItem.bloodGroup as BloodGroup,
                units,
                hospital: newItem.hospital,
                city: newItem.city,
                location: newItem.location || newItem.hospital,
                status,
                lastUpdated: 'Just now',
              }
            : i
        )
      );
      try {
        await inventoryAPI.update(editingItem.id, units);
        showToast('Inventory updated in database', 'success');
      } catch (err) {
        console.warn('Backend update error:', err);
        showToast('Inventory updated locally', 'info');
      }
    } else {
      const tempId = 'INV' + Date.now();
      setInventory(p => [
        ...p,
        {
          id: tempId,
          bloodGroup: newItem.bloodGroup as BloodGroup,
          units,
          hospital: newItem.hospital,
          city: newItem.city,
          location: newItem.location || newItem.hospital,
          status,
          lastUpdated: 'Just now',
        },
      ]);
      try {
        const created = await inventoryAPI.create({
          bloodGroup: newItem.bloodGroup,
          units,
        });
        if (created && created.inventory) {
          setInventory(p => p.map(i => i.id === tempId ? { ...i, id: created.inventory.id } : i));
        }
        showToast('New stock item saved to database', 'success');
      } catch (err) {
        console.warn('Backend create error:', err);
        showToast('New stock item added locally', 'success');
      }
    }
    setShowAddModal(false);
    setEditingItem(null);
    setNewItem({ bloodGroup: '', units: '', hospital: '', city: '', location: '' });
  };

  const openEdit = (item: BloodInventory) => {
    setEditingItem(item);
    setNewItem({
      bloodGroup: item.bloodGroup,
      units: String(item.units),
      hospital: item.hospital,
      city: item.city,
      location: item.location,
    });
    setShowAddModal(true);
  };

  // Donor handlers
  const handleToggleDonorStatus = (id: string) => {
    setDonorsList(p =>
      p.map(d => {
        if (d.id === id) {
          const nextStatus = d.status === 'eligible' ? 'cooldown' : 'eligible';
          showToast(`${d.name} status updated to ${nextStatus === 'eligible' ? 'Available' : 'Cooldown'}`, 'info');
          return { ...d, status: nextStatus, isAvailable: nextStatus === 'eligible' };
        }
        return d;
      })
    );
  };

  const handleAddDonor = () => {
    if (!newDonor.name.trim() || !newDonor.email.trim() || !newDonor.phone.trim() || !newDonor.location.trim()) {
      showToast('Please fill in all donor details', 'error');
      return;
    }
    if (!isValidEmailAddress(newDonor.email) || !isValidIndianMobile(newDonor.phone)) {
      showToast('Enter a valid email and Indian mobile number', 'error');
      return;
    }

    const donor: Donor = {
      id: 'D' + Math.floor(Math.random() * 9000 + 1000),
      name: newDonor.name.trim(),
      bloodGroup: newDonor.bloodGroup,
      email: newDonor.email.trim(),
      phone: newDonor.phone.trim(),
      location: newDonor.location.trim(),
      totalDonations: parseInt(newDonor.totalDonations) || 1,
      lastDonation: new Date().toISOString().split('T')[0],
      status: 'eligible',
      isAvailable: true,
      age: 28,
      gender: 'Donor',
      medicalClearance: true,
    };

    setDonorsList(p => [donor, ...p]);
    setShowAddDonorModal(false);
    setNewDonor({ name: '', bloodGroup: 'O+', email: '', phone: '', location: '', totalDonations: '1' });
    showToast(`Donor ${donor.name} registered successfully`, 'success');
  };

  // Emergency contact triggers
  const openEmergencyModal = (donor: Donor, type: 'call' | 'email') => {
    setEmergencyModalDonor(donor);
    setEmergencyActionType(type);
  };

  const handleSendEmergencyAlert = () => {
    if (!emergencyModalDonor) return;
    setDispatching(true);
    setTimeout(() => {
      setDispatching(false);
      const donor = emergencyModalDonor;
      setEmergencyModalDonor(null);
      setEmergencyActionType(null);

      if (emergencyActionType === 'call') {
        showToast(`Emergency Call initiated for ${donor.name} (${donor.phone})`, 'success');
        window.open(`tel:${donor.phone}`, '_self');
      } else {
        showToast(`Emergency Email dispatch prepared for ${donor.name} (${donor.email})`, 'success');
        const subject = encodeURIComponent(`URGENT: Emergency Blood Request (${donor.bloodGroup}) - VitalFlow`);
        const body = encodeURIComponent(
          `Dear ${donor.name},\n\nThis is an urgent emergency blood request from VitalFlow Blood Bank.\n\nHospital: ${emergencyHospital}\nBlood Group Needed: ${donor.bloodGroup}\nUnits: ${emergencyUnits}\n\nPlease contact us immediately if you are available to donate.\n\nVitalFlow Emergency Dispatch Desk`
        );
        window.open(`mailto:${donor.email}?subject=${subject}&body=${body}`, '_blank');
      }
    }, 800);
  };

  const statusColors: Record<string, { bg: string; text: string; dot: string }> = {
    available:  { bg: '#DCFCE7', text: '#166534', dot: '#16A34A' },
    low:        { bg: '#FEF9C3', text: '#92400E', dot: '#D97706' },
    critical:   { bg: '#FEE2E2', text: '#991B1B', dot: '#DC2626' },
    pending:    { bg: '#FEF9C3', text: '#92400E', dot: '#D97706' },
    processing: { bg: '#DBEAFE', text: '#1D4ED8', dot: '#2563EB' },
    scheduled:  { bg: '#E0E7FF', text: '#3730A3', dot: '#4F46E5' },
    approved:   { bg: '#DCFCE7', text: '#166534', dot: '#16A34A' },
    rejected:   { bg: '#FEE2E2', text: '#991B1B', dot: '#DC2626' },
    fulfilled:  { bg: '#DCFCE7', text: '#166534', dot: '#16A34A' },
    cancelled:  { bg: '#F3F4F6', text: '#6B7280', dot: '#9CA3AF' },
  };

  return (
    <div className="min-h-screen bg-off-white animate-page">
      {/* Admin top bar */}
      <div
        className="h-16 px-6 flex items-center justify-between shadow-sm sticky top-0 z-20"
        style={{ background: '#140608', borderBottom: '1px solid rgba(196,30,58,0.2)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-crimson animate-heartbeat" />
          <span className="font-display font-bold text-white text-lg tracking-wide">VitalFlow</span>
          <span className="text-white/40 text-sm font-mono">/ Admin Management</span>
        </div>
        <div className="flex items-center gap-3.5">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold"
            style={{ background: 'rgba(196,30,58,0.18)', color: '#FF8FA3', border: '1px solid rgba(196,30,58,0.35)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-crimson animate-ping" />
            AUTHORIZED ADMIN
          </div>
          <button
            onClick={() => { onAdminLogout(); navigate('home'); showToast('Admin session closed', 'info'); }}
            className="px-4 py-2 rounded-xl text-xs font-semibold transition-all hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Key Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Units', val: displayStats.totalUnits, sub: 'in repository', icon: '🩸', color: '#FFF1F2', text: '#C41E3A' },
            { label: 'Critical Stock', val: displayStats.criticalCount, sub: 'blood types', icon: '⚠️', color: '#FFF8F0', text: '#D97706' },
            { label: 'Active Requests', val: displayStats.pendingRequests, sub: 'urgent / pending', icon: '📋', color: '#EFF6FF', text: '#2563EB' },
            { label: 'Available Donors', val: displayStats.availableDonorsCount, sub: `of ${donorsList.length} total`, icon: '❤️', color: '#F0FDF4', text: '#16A34A' },
          ].map(({ label, val, sub, icon, color, text }) => (
            <div
              key={label}
              className="rounded-3xl p-5 shadow-card border transition-transform hover:-translate-y-0.5"
              style={{ background: color, borderColor: `${text}25` }}
            >
              <div className="text-2xl mb-1.5">{icon}</div>
              <div className="font-display text-3xl font-bold" style={{ color: text }}>{val}</div>
              <div className="text-xs text-charcoal/60 mt-1 font-mono uppercase tracking-wider font-semibold">{label}</div>
              <div className="text-xs text-charcoal/40 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        {/* Tabbed Card Container */}
        <div className="bg-white rounded-3xl overflow-hidden shadow-card border border-black/6">
          {/* Tabs bar */}
          <div className="flex flex-wrap border-b border-gray-100 px-6 bg-gray-50/50">
            {tabs.map(({ id, label, count }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className="flex items-center gap-2.5 px-5 py-4 text-sm font-semibold border-b-2 transition-all cursor-pointer"
                style={{
                  color: activeTab === id ? '#C41E3A' : '#6B7280',
                  borderColor: activeTab === id ? '#C41E3A' : 'transparent',
                }}
              >
                {label}
                {count !== undefined && (
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-mono font-bold"
                    style={{
                      background: activeTab === id ? 'rgba(196,30,58,0.12)' : '#E5E7EB',
                      color: activeTab === id ? '#C41E3A' : '#4B5563',
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* ════════════════════════════════════════════════════════════════ */}
            {/* 1. BLOOD INVENTORY TAB                                          */}
            {/* ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'inventory' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-charcoal">Blood Bank Inventory</h2>
                    <p className="text-xs text-charcoal/50">Real-time inventory levels by hospital and location</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setNewItem({ bloodGroup: '', units: '', hospital: '', city: '', location: '' });
                      setShowAddModal(true);
                    }}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson cursor-pointer transition-all"
                  >
                    + Add Blood Stock
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100">
                        {['Blood Group', 'Units', 'Hospital', 'City', 'Status', 'Updated', 'Actions'].map(h => (
                          <th key={h} className="text-left pb-3 text-xs font-semibold text-charcoal/40 uppercase tracking-wider font-mono px-3 first:pl-0">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.map(item => {
                        const sc = statusColors[item.status];
                        return (
                          <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                            <td className="py-3.5 px-3 first:pl-0">
                              <span className="font-display font-bold text-base text-crimson px-2 py-0.5 rounded-lg bg-rose-mist">
                                {item.bloodGroup}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="font-mono font-bold text-charcoal">{item.units}</span>
                              <span className="text-xs text-charcoal/40 ml-1">units</span>
                            </td>
                            <td className="py-3.5 px-3 text-sm text-charcoal font-medium">{item.hospital}</td>
                            <td className="py-3.5 px-3 text-sm text-charcoal/60">{item.city}</td>
                            <td className="py-3.5 px-3">
                              <span
                                className="flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
                                style={{ background: sc.bg, color: sc.text }}
                              >
                                <span className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot, animation: item.status === 'critical' ? 'heartbeat 1.2s infinite' : 'none' }} />
                                {item.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-xs text-charcoal/40 font-mono">{item.lastUpdated}</td>
                            <td className="py-3.5 px-3">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => openEdit(item)}
                                  className="px-3 py-1 rounded-lg text-xs font-semibold text-charcoal/70 hover:text-charcoal bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteInventory(item.id)}
                                  className="px-3 py-1 rounded-lg text-xs font-semibold text-crimson bg-crimson/10 hover:bg-crimson/20 transition-colors cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════════ */}
            {/* 2. BLOOD REQUESTS TAB                                           */}
            {/* ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'requests' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-charcoal">Hospital & Patient Requests</h2>
                    <p className="text-xs text-charcoal/50">Manage status and triage incoming blood requests (database synced)</p>
                  </div>
                  <div className="text-xs text-charcoal/50 font-mono font-semibold">{requestsList.length} Total Requests</div>
                </div>

                <div className="space-y-3">
                  {requestsList.map(req => {
                    const sc = statusColors[req.status] || statusColors.pending;
                    return (
                      <div
                        key={req.id}
                        className="rounded-2xl p-4 transition-all bg-off-white border border-black/5 hover:border-crimson/20"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5 flex-1">
                            <div
                              className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-base text-white flex-shrink-0 shadow-sm"
                              style={{ background: 'linear-gradient(135deg, #C41E3A, #E84363)' }}
                            >
                              {req.bloodGroup}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-charcoal text-base">{req.patientName}</span>
                                {req.isEmergency && (
                                   <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-600 border border-red-200 animate-heartbeat">
                                    URGENT
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-charcoal/50 font-mono mt-0.5 flex flex-wrap gap-2">
                                <span>{req.id}</span>
                                <span>•</span>
                                <span>{req.units} units</span>
                                <span>•</span>
                                <span>{req.hospital}</span>
                                <span>•</span>
                                <span>📞 {req.contact}</span>
                              </div>
                            </div>
                            {req.helpers && req.helpers.length > 0 && (
                              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                                {req.helpers.map(helper => (
                                  <div key={helper.id} className="flex flex-wrap gap-x-2 gap-y-1">
                                    <strong>{helper.donorName}</strong> requested to help {helper.patientName} at {helper.hospital} · {helper.donorPhone}
                                    <select
                                      value={helper.status}
                                      onChange={async event => {
                                        const status = event.target.value as 'pending' | 'accepted' | 'rejected';
                                        try {
                                          const result = await bloodRequestAPI.updateHelp(helper.id, status);
                                          if (result.help) {
                                            setRequestsList(previous => previous.map(item => item.id === req.id ? { ...item, helpers: item.helpers?.map(current => current.id === helper.id ? { ...current, ...result.help } : current) } : item));
                                            showToast(`${helper.donorName} marked ${status}`, 'success');
                                          } else {
                                            showToast(result.error || 'Could not update helper', 'error');
                                          }
                                        } catch (error) {
                                          showToast('Could not update helper status', 'error');
                                        }
                                      }}
                                      className="ml-auto rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800"
                                    >
                                      <option value="pending">Choose</option>
                                      <option value="accepted">Accept donor</option>
                                      <option value="rejected">Reject donor</option>
                                    </select>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className="px-3 py-1 rounded-full text-xs font-semibold capitalize"
                              style={{ background: sc.bg, color: sc.text }}
                            >
                              {req.status}
                            </span>

                            <select
                              value={req.status}
                              onChange={async e => {
                                const newStatus = e.target.value as BloodRequest['status'];
                                setRequestsList(prev => prev.map(r => r.id === req.id ? { ...r, status: newStatus } : r));
                                try {
                                  await bloodRequestAPI.update(req.id, newStatus);
                                  showToast(`Request ${req.id} updated to ${newStatus} in database`, 'success');
                                } catch (err) {
                                  console.warn('Backend update failed:', err);
                                  showToast(`Request updated locally`, 'info');
                                }
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xl outline-none cursor-pointer bg-white border border-gray-200"
                            >
                              <option value="pending">Set Pending</option>
                              <option value="processing">Set Processing</option>
                              <option value="approved">Approve Request</option>
                              <option value="rejected">Reject Request</option>
                              <option value="fulfilled">Set Fulfilled</option>
                              <option value="cancelled">Set Cancelled</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'donations' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-charcoal">Donor Appointment Requests</h2>
                    <p className="text-xs text-charcoal/50">Review donor interest and confirm or cancel scheduled visits</p>
                  </div>
                  <div className="text-xs text-charcoal/50 font-mono font-semibold">{donationsList.length} Total Appointments</div>
                </div>
                <div className="space-y-3">
                  {donationsList.length === 0 && (
                    <div className="rounded-2xl bg-off-white border border-black/5 p-8 text-center text-sm text-charcoal/50">No donation appointments yet.</div>
                  )}
                  {donationsList.map(donation => {
                    const status = donation.status || 'scheduled';
                    const sc = statusColors[status] || statusColors.pending;
                    return (
                      <div key={donation.id || donation.donationNumber} className="rounded-2xl p-4 bg-off-white border border-black/5 hover:border-crimson/20 transition-all">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shadow-sm bg-crimson-gradient">{donation.donorBloodGroup || '🩸'}</div>
                            <div>
                              <div className="font-semibold text-charcoal">{donation.donorName || 'Registered donor'}</div>
                              <div className="text-xs text-charcoal/50 font-mono mt-0.5 flex flex-wrap gap-2">
                                <span>{donation.donationNumber || donation.id}</span><span>•</span><span>{donation.hospitalName || donation.hospital || 'Partner hospital'}</span><span>•</span><span>{donation.scheduledDate ? new Date(donation.scheduledDate).toLocaleDateString() : 'Date pending'}</span>
                              </div>
                              <div className="text-xs text-charcoal/50 mt-1">{donation.donorEmail || ''} {donation.donorPhone ? `• ${donation.donorPhone}` : ''}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {donation.donorPhone && status !== 'cancelled' && (
                              <button
                                onClick={() => {
                                  showToast(`Calling ${donation.donorName || 'donor'} to confirm the appointment`, 'success');
                                  window.open(`tel:${donation.donorPhone}`, '_self');
                                }}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                              >
                                Call donor
                              </button>
                            )}
                            <span className="px-3 py-1 rounded-full text-xs font-semibold capitalize" style={{ background: sc.bg, color: sc.text }}>{status}</span>
                            {(status === 'scheduled' || status === 'processing') && (
                              <select
                                value={status}
                                onChange={async e => {
                                  const newStatus = e.target.value;
                                  setDonationsList(prev => prev.map(item => item.id === donation.id ? { ...item, status: newStatus } : item));
                                  try {
                                    const result = await donationAPI.update(donation.id || donation.donationNumber, { status: newStatus });
                                    if (result.donation) setDonationsList(prev => prev.map(item => item.id === donation.id ? result.donation : item));
                                    showToast(`${donation.donorName || 'Donor'} marked ${newStatus}`, 'success');
                                  } catch (err) {
                                    showToast('Status updated locally; database could not be reached', 'info');
                                  }
                                }}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl outline-none cursor-pointer bg-white border border-gray-200"
                              >
                                <option value="scheduled">Scheduled</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════════ */}
            {/* 3. DONOR INFORMATION & EMERGENCY CONTACT SECTION                */}
            {/* ════════════════════════════════════════════════════════════════ */}
            {activeTab === 'donors' && (
              <div className="space-y-6">
                {/* Header and Add Donor action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-charcoal">Donor Information Management</h2>
                    <p className="text-xs text-charcoal/50">
                      Search, view donor medical availability, and instantly trigger Emergency Call/Email dispatch
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddDonorModal(true)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson cursor-pointer transition-all flex items-center justify-center gap-2"
                  >
                    <span>+ Add New Donor</span>
                  </button>
                </div>

                {/* Search & Filter Controls */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-off-white border border-black/5">
                  {/* Search Bar */}
                  <div className="md:col-span-6 relative">
                    <input
                      type="text"
                      className="input-field py-2 text-sm bg-white"
                      placeholder="Search donor name, city, email, or phone..."
                      value={donorSearch}
                      onChange={e => setDonorSearch(e.target.value)}
                    />
                  </div>

                  {/* Blood Group Filter */}
                  <div className="md:col-span-3">
                    <select
                      className="input-field py-2 text-xs bg-white font-medium"
                      value={donorGroupFilter}
                      onChange={e => setDonorGroupFilter(e.target.value as 'ALL' | BloodGroup)}
                    >
                      <option value="ALL">All Blood Groups</option>
                      {bloodGroups.map(bg => (
                        <option key={bg} value={bg}>{bg} Blood Type</option>
                      ))}
                    </select>
                  </div>

                  {/* Status Filter */}
                  <div className="md:col-span-3">
                    <select
                      className="input-field py-2 text-xs bg-white font-medium"
                      value={donorStatusFilter}
                      onChange={e => setDonorStatusFilter(e.target.value as 'ALL' | 'eligible' | 'cooldown')}
                    >
                      <option value="ALL">All Availability Statuses</option>
                      <option value="eligible">Available / Eligible Now</option>
                      <option value="cooldown">In Donation Cooldown</option>
                    </select>
                  </div>
                </div>

                {/* Donor Cards Grid */}
                {filteredDonors.length === 0 ? (
                  <div className="text-center py-12 bg-off-white rounded-2xl">
                    <div className="text-4xl mb-2">🔍</div>
                    <p className="text-sm font-semibold text-charcoal">No donors match your search criteria</p>
                    <p className="text-xs text-charcoal/40 mt-1">Try clearing filters or changing search keywords</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredDonors.map(donor => {
                      const isAvailable = donor.status === 'eligible';
                      return (
                        <div
                          key={donor.id}
                          className="rounded-3xl p-5 bg-white border border-black/6 shadow-card hover:shadow-md transition-all flex flex-col justify-between"
                        >
                          <div>
                            {/* Card Top: Avatar, Name, Blood Group & Availability */}
                            <div className="flex items-start justify-between gap-3 mb-3.5">
                              <div className="flex items-center gap-3">
                                <div
                                  className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white text-base shadow-sm flex-shrink-0"
                                  style={{ background: 'linear-gradient(135deg, #1F1F1F, #333333)' }}
                                >
                                  {donor.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-display font-bold text-charcoal text-base">{donor.name}</h3>
                                    <span className="font-mono text-[10px] text-charcoal/40">#{donor.id}</span>
                                  </div>
                                  <div className="text-xs text-charcoal/60 font-medium">📍 {donor.location}</div>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1">
                                <span className="font-display font-bold text-base px-2.5 py-0.5 rounded-lg text-white bg-crimson-gradient shadow-xs">
                                  {donor.bloodGroup}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleToggleDonorStatus(donor.id)}
                                  className="px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors"
                                  style={{
                                    background: isAvailable ? '#DCFCE7' : '#FEF9C3',
                                    color: isAvailable ? '#166534' : '#92400E',
                                  }}
                                  title="Click to toggle availability"
                                >
                                  {isAvailable ? '● Available' : '○ Cooldown'}
                                </button>
                              </div>
                            </div>

                            {/* Contact Information & Donation History Grid */}
                            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-off-white text-xs text-charcoal/70 mb-4">
                              <div>
                                <span className="block text-[10px] uppercase font-mono text-charcoal/40 mb-0.5 font-semibold">Phone / Mobile</span>
                                <span className="font-semibold text-charcoal">{donor.phone}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase font-mono text-charcoal/40 mb-0.5 font-semibold">Email Address</span>
                                <span className="font-medium text-charcoal truncate block" title={donor.email}>{donor.email}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase font-mono text-charcoal/40 mb-0.5 font-semibold">Donation History</span>
                                <span className="font-semibold text-crimson">{donor.totalDonations} Donations</span>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase font-mono text-charcoal/40 mb-0.5 font-semibold">Last Donated</span>
                                <span className="font-semibold text-charcoal">{donor.lastDonation ? new Date(donor.lastDonation).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never'}</span>
                              </div>
                            </div>
                          </div>

                          {/* ── EMERGENCY CONTACT ACTION BUTTONS (CALL & EMAIL) ── */}
                          <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                            {/* Call Button */}
                            <button
                              type="button"
                              onClick={() => openEmergencyModal(donor, 'call')}
                              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-green-600 hover:bg-green-700 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                              </svg>
                              <span>Emergency Call</span>
                            </button>

                            {/* Email Button */}
                            <button
                              type="button"
                              onClick={() => openEmergencyModal(donor, 'email')}
                              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                <polyline points="22,6 12,13 2,6" />
                              </svg>
                              <span>Emergency Email</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* EMERGENCY CONTACT DISPATCH MODAL                                 */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {emergencyModalDonor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget && !dispatching) setEmergencyModalDonor(null); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-lg animate-bounceIn shadow-2xl border border-red-500/20 relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-md ${
                  emergencyActionType === 'call' ? 'bg-green-600' : 'bg-crimson'
                }`}>
                  {emergencyActionType === 'call' ? '📞' : '✉️'}
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-charcoal">
                    {emergencyActionType === 'call' ? 'Emergency Call Donor' : 'Emergency Email Dispatch'}
                  </h3>
                  <p className="text-xs text-charcoal/50">Authorized emergency contact procedure</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmergencyModalDonor(null)}
                disabled={dispatching}
                className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Target Donor Summary */}
            <div className="p-4 rounded-2xl bg-rose-mist/50 border border-crimson/15 mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="font-display font-bold text-lg text-crimson px-2.5 py-1 rounded-xl bg-white shadow-xs">
                  {emergencyModalDonor.bloodGroup}
                </div>
                <div>
                  <div className="font-bold text-charcoal text-sm">{emergencyModalDonor.name}</div>
                  <div className="text-xs text-charcoal/60">
                    {emergencyActionType === 'call' ? `Mobile: ${emergencyModalDonor.phone}` : `Email: ${emergencyModalDonor.email}`}
                  </div>
                </div>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                emergencyModalDonor.status === 'eligible' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'
              }`}>
                {emergencyModalDonor.status === 'eligible' ? 'Eligible' : 'Cooldown'}
              </span>
            </div>

            {/* Emergency Request Details Inputs */}
            <div className="space-y-3 text-xs mb-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-charcoal/60 uppercase tracking-wider mb-1">
                    Emergency Hospital
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={emergencyHospital}
                    onChange={e => setEmergencyHospital(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-charcoal/60 uppercase tracking-wider mb-1">
                    Units Needed
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="input-field py-2 text-xs"
                    value={emergencyUnits}
                    onChange={e => setEmergencyUnits(e.target.value)}
                  />
                </div>
              </div>

              {/* Message Preview Box */}
              <div>
                <label className="block font-semibold text-charcoal/60 uppercase tracking-wider mb-1">
                  Dispatch Message Preview
                </label>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 font-mono text-[11px] text-charcoal/80 leading-relaxed">
                  [VITALFLOW URGENT DISPATCH] Immediate blood donation request for type {emergencyModalDonor.bloodGroup} at {emergencyHospital}. Contact emergency desk to confirm availability.
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEmergencyModalDonor(null)}
                disabled={dispatching}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendEmergencyAlert}
                disabled={dispatching}
                className={`flex-1 py-3 rounded-xl text-sm font-bold text-white transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 ${
                  emergencyActionType === 'call' ? 'bg-green-600 hover:bg-green-700' : 'bg-crimson-gradient hover:shadow-crimson'
                }`}
              >
                {dispatching ? (
                  <>
                    <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                    </svg>
                    <span>Dispatching Alert…</span>
                  </>
                ) : (
                  <span>
                    {emergencyActionType === 'call' ? 'Confirm & Call Now 📞' : 'Dispatch Email Alert ✉️'}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* ADD NEW DONOR MODAL                                              */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {showAddDonorModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowAddDonorModal(false); }}
        >
          <div className="bg-white rounded-3xl p-7 w-full max-w-md animate-bounceIn shadow-2xl border border-black/8 relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="font-display text-xl font-bold text-charcoal">Register New Donor</h3>
              <button
                onClick={() => setShowAddDonorModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Full Name</label>
                <input
                  type="text"
                  className="input-field py-2 text-sm"
                  placeholder="Donor Full Name"
                  value={newDonor.name}
                  onChange={e => setNewDonor(p => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Blood Group</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {bloodGroups.map(bg => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setNewDonor(p => ({ ...p, bloodGroup: bg }))}
                      className="py-1.5 rounded-lg text-xs font-bold font-display transition-all cursor-pointer"
                      style={{
                        background: newDonor.bloodGroup === bg ? 'linear-gradient(135deg, #C41E3A, #E84363)' : '#F3F4F6',
                        color: newDonor.bloodGroup === bg ? 'white' : '#4B5563',
                      }}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Phone / Mobile</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="input-field py-2 text-sm"
                    placeholder="9876543210"
                    value={newDonor.phone}
                    onChange={e => setNewDonor(p => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Email</label>
                  <input
                    type="email"
                    className="input-field py-2 text-sm"
                    placeholder="donor@example.com"
                    value={newDonor.email}
                    onChange={e => setNewDonor(p => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Location / City</label>
                  <input
                    type="text"
                    className="input-field py-2 text-sm"
                    placeholder="New York, NY"
                    value={newDonor.location}
                    onChange={e => setNewDonor(p => ({ ...p, location: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-1">Past Donations</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field py-2 text-sm"
                    value={newDonor.totalDonations}
                    onChange={e => setNewDonor(p => ({ ...p, totalDonations: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddDonorModal(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-charcoal/70 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddDonor}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-crimson-gradient shadow-crimson-sm hover:shadow-crimson transition-all cursor-pointer"
                >
                  Save Donor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* ADD/EDIT INVENTORY MODAL                                         */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-6"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowAddModal(false); }}
        >
          <div className="bg-white rounded-3xl p-8 w-full max-w-md animate-bounceIn shadow-xl border border-black/8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl font-bold text-charcoal">
                {editingItem ? 'Edit Inventory Item' : 'Add Blood Stock'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal/40 hover:text-charcoal hover:bg-gray-100 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Blood Group</label>
                <div className="grid grid-cols-4 gap-2">
                  {bloodGroups.map(bg => (
                    <button
                      key={bg}
                      onClick={() => setNewItem(p => ({ ...p, bloodGroup: bg }))}
                      className="py-2 rounded-xl text-sm font-bold font-display transition-all cursor-pointer"
                      style={{
                        background: newItem.bloodGroup === bg ? 'linear-gradient(135deg, #C41E3A, #E84363)' : 'rgba(0,0,0,0.04)',
                        color: newItem.bloodGroup === bg ? 'white' : '#6B7280',
                      }}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Units</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="Number of units"
                  min="1"
                  value={newItem.units}
                  onChange={e => setNewItem(p => ({ ...p, units: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Hospital</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Hospital name"
                  value={newItem.hospital}
                  onChange={e => setNewItem(p => ({ ...p, hospital: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-2">City</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="City"
                    value={newItem.city}
                    onChange={e => setNewItem(p => ({ ...p, city: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Address</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Street address"
                    value={newItem.location}
                    onChange={e => setNewItem(p => ({ ...p, location: e.target.value }))}
                  />
                </div>
              </div>
              <button
                onClick={handleAddOrUpdateInventory}
                className="w-full py-3.5 rounded-2xl font-semibold text-white bg-crimson-gradient shadow-crimson transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                {editingItem ? 'Save Changes' : 'Add to Inventory'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
