import { useState, useEffect } from 'react';
import { mockInventory, type BloodGroup, type BloodInventory } from '../data/mockData';
import { inventory } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  isLoggedIn: boolean;
}

const bloodGroups: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const cities = ['All Cities', 'New York', 'Boston', 'Chicago', 'Miami', 'San Francisco', 'Oakland', 'San Diego'];

function AvailabilityCard({ item, onRequest, delay }: { item: BloodInventory; onRequest: () => void; delay: number }) {
  const statusConfig = {
    available: { label: 'Available', dot: '#16A34A', bg: '#DCFCE7', text: '#166534' },
    low: { label: 'Low Stock', dot: '#D97706', bg: '#FEF9C3', text: '#92400E' },
    critical: { label: 'Critical', dot: '#DC2626', bg: '#FEE2E2', text: '#991B1B' },
  };
  const s = statusConfig[item.status];

  return (
    <div
      className="bg-white rounded-3xl p-6 card-hover scroll-animate"
      style={{
        border: '1px solid rgba(0,0,0,0.06)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between mb-5">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-2xl font-bold text-white shadow-crimson-sm"
          style={{ background: 'linear-gradient(135deg, #C41E3A, #E84363)' }}
        >
          {item.bloodGroup}
        </div>
        <span
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
          style={{ background: s.bg, color: s.text }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: s.dot,
              animation: item.status === 'critical' ? 'heartbeat 1.2s ease-in-out infinite' : 'none',
            }}
          />
          {s.label}
        </span>
      </div>

      {/* Info */}
      <div className="space-y-2.5 mb-6">
        <div className="flex items-center gap-2 text-sm text-charcoal/60">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
          </svg>
          <span className="font-mono font-medium text-charcoal">{item.units}</span>
          <span>units available</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-charcoal/60">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
          </svg>
          <span>{item.hospital}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-charcoal/60">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Updated {item.lastUpdated}</span>
          {item.distance && (
            <>
              <span className="text-charcoal/20">·</span>
              <span className="text-crimson font-semibold text-xs">{item.distance} away</span>
            </>
          )}
        </div>
      </div>

      {/* Request button */}
      <button
        onClick={onRequest}
        className="w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200"
        style={{
          background: item.status === 'critical'
            ? 'linear-gradient(135deg, #C41E3A, #E84363)'
            : 'rgba(196,30,58,0.07)',
          color: item.status === 'critical' ? 'white' : '#C41E3A',
          border: item.status === 'critical' ? 'none' : '1.5px solid rgba(196,30,58,0.2)',
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = 'linear-gradient(135deg, #C41E3A, #E84363)';
          (e.currentTarget as HTMLButtonElement).style.color = 'white';
          (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
          (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 20px rgba(196,30,58,0.3)';
        }}
        onMouseLeave={(e) => {
          if (item.status !== 'critical') {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(196,30,58,0.07)';
            (e.currentTarget as HTMLButtonElement).style.color = '#C41E3A';
          }
          (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
          (e.currentTarget as HTMLButtonElement).style.boxShadow = '';
        }}
      >
        {item.status === 'critical' ? '⚡ Request Now' : 'Request Blood'}
      </button>
    </div>
  );
}

function MapView({ items }: { items: BloodInventory[] }) {
  const cityPositions: Record<string, { x: number; y: number }> = {
    'New York':       { x: 77, y: 28 },
    'Boston':         { x: 80, y: 22 },
    'Chicago':        { x: 62, y: 30 },
    'Miami':          { x: 70, y: 62 },
    'San Francisco':  { x: 12, y: 35 },
    'Oakland':        { x: 11, y: 38 },
    'San Diego':      { x: 15, y: 50 },
  };

  return (
    <div className="rounded-3xl overflow-hidden relative" style={{ background: '#F5F5F7', border: '1px solid rgba(0,0,0,0.06)', height: 280 }}>
      {/* Simplified US map background */}
      <svg viewBox="0 0 100 65" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0">
        <rect width="100" height="65" fill="#F0F0F5" />
        {/* Rough US outline */}
        <path
          d="M10,15 L12,10 L20,8 L30,6 L45,5 L60,5 L70,6 L78,8 L82,12 L85,18 L85,25 L88,28 L90,32 L88,38 L85,42 L80,45 L78,50 L75,55 L70,58 L65,60 L60,62 L55,63 L50,63 L45,63 L35,62 L30,60 L25,58 L20,55 L18,50 L15,45 L12,40 L10,35 L8,28 L10,20 Z"
          fill="rgba(196,30,58,0.04)"
          stroke="rgba(196,30,58,0.12)"
          strokeWidth="0.5"
        />
        {/* Grid lines */}
        {[20, 40, 60, 80].map(x => (
          <line key={`v${x}`} x1={x} y1="0" x2={x} y2="65" stroke="rgba(196,30,58,0.05)" strokeWidth="0.3" />
        ))}
        {[15, 30, 45, 55].map(y => (
          <line key={`h${y}`} x1="0" y1={y} x2="100" y2={y} stroke="rgba(196,30,58,0.05)" strokeWidth="0.3" />
        ))}

        {/* Location markers */}
        {items.map((item) => {
          const pos = cityPositions[item.city];
          if (!pos) return null;
          const colors = { available: '#16A34A', low: '#D97706', critical: '#C41E3A' };
          const color = colors[item.status];
          return (
            <g key={item.id}>
              <circle cx={pos.x} cy={pos.y} r="3" fill={color} opacity="0.2">
                <animate attributeName="r" values="3;5;3" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.2;0.05;0.2" dur="2s" repeatCount="indefinite" />
              </circle>
              <circle cx={pos.x} cy={pos.y} r="2.2" fill={color} />
              <circle cx={pos.x} cy={pos.y} r="1" fill="white" />
              <text x={pos.x + 3} y={pos.y - 3} fontSize="2.8" fill="#1A1A1A" fontFamily="'Outfit',sans-serif" fontWeight="600">
                {item.bloodGroup}
              </text>
            </g>
          );
        })}
      </svg>
      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex gap-3 glass rounded-xl px-3 py-2">
        {[['#16A34A', 'Available'], ['#D97706', 'Low'], ['#C41E3A', 'Critical']].map(([c, l]) => (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: c }} />
            <span className="text-xs text-charcoal/60 font-mono">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FindBlood({ navigate, showToast, isLoggedIn }: Props) {
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [city, setCity] = useState<string>('All Cities');
  const [units, setUnits] = useState('');
  const [results, setResults] = useState<BloodInventory[]>(mockInventory);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.08 });
    document.querySelectorAll('.scroll-animate').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [results]);

  // Load database inventory on initial load
  useEffect(() => {
    handleSearch();
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (bloodGroup) filters.bloodGroup = bloodGroup;
      if (city && city !== 'All Cities') filters.city = city;
      
      const results = await inventory.getAll(filters);
      
      // Filter by units if specified
      let filtered = results;
      if (units) {
        const minUnits = parseInt(units);
        filtered = results.filter((item: any) => item.units >= minUnits);
      }
      
      // Map backend response to frontend format
      const mappedResults: BloodInventory[] = filtered.map((item: any) => ({
        id: item.id,
        bloodGroup: item.bloodGroup as BloodGroup,
        units: item.units,
        hospital: item.hospitalName || item.hospital,
        city: item.city,
        status: item.units >= 10 ? 'available' : item.units >= 5 ? 'low' : 'critical',
        lastUpdated: new Date(item.lastUpdated).toLocaleDateString(),
        distance: undefined, // Backend doesn't provide distance yet
      }));
      
      setResults(mappedResults);
      setSearched(true);
    } catch (error) {
      console.error('Search error:', error);
      showToast('Failed to search. Using cached data. Please ensure backend is running.', 'error');
      // Fallback to mock data
      const filtered = mockInventory.filter(item => {
        const groupMatch = !bloodGroup || item.bloodGroup === bloodGroup;
        const cityMatch = city === 'All Cities' || item.city === city;
        const unitsMatch = !units || item.units >= parseInt(units);
        return groupMatch && cityMatch && unitsMatch;
      });
      setResults(filtered);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = (item: BloodInventory) => {
    if (!isLoggedIn) {
      showToast('Please log in to request blood', 'info');
      navigate('login');
      return;
    }
    showToast(`Request sent to ${item.hospital} for ${item.bloodGroup}`, 'success');
  };

  return (
    <div className="min-h-screen bg-off-white pt-16 animate-page">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 py-12 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <span className="font-mono text-xs tracking-widest uppercase text-crimson mb-3 block">Blood Search</span>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-charcoal">Find Blood Near You</h1>
          <p className="mt-3 text-charcoal/50 text-base max-w-lg mx-auto">
            Search across 86+ partner blood banks for real-time availability.
          </p>
        </div>
      </div>

      {/* Search Panel */}
      <div className="max-w-5xl mx-auto px-6 -mt-6">
        <div className="glass rounded-3xl p-6 shadow-card" style={{ border: '1px solid rgba(196,30,58,0.1)' }}>
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">Blood Group</label>
              <select className="input-field" value={bloodGroup} onChange={e => setBloodGroup(e.target.value)}>
                <option value="">Any Group</option>
                {bloodGroups.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">City</label>
              <select className="input-field" value={city} onChange={e => setCity(e.target.value)}>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal/50 uppercase tracking-wider mb-2">Min. Units</label>
              <input
                type="number"
                className="input-field"
                placeholder="e.g. 2"
                value={units}
                onChange={e => setUnits(e.target.value)}
                min="1"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                onClick={handleSearch}
                disabled={loading}
                className="w-full py-3 rounded-xl font-semibold text-white transition-all duration-200"
                style={{
                  background: loading ? '#E5E5E5' : 'linear-gradient(135deg, #C41E3A, #E84363)',
                  color: loading ? '#9CA3AF' : 'white',
                  boxShadow: loading ? 'none' : '0 4px 16px rgba(196,30,58,0.25)',
                }}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin-slow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                    </svg>
                    Searching...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                    </svg>
                    Search
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-charcoal">
              {searched ? `${results.length} Results` : 'All Available'}
            </h2>
            <p className="text-xs text-charcoal/40 font-mono mt-0.5">
              {searched && bloodGroup ? `Filtered by ${bloodGroup}` : 'Showing all blood types'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['grid', 'map'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200"
                style={{
                  background: viewMode === mode ? 'rgba(196,30,58,0.08)' : 'white',
                  color: viewMode === mode ? '#C41E3A' : '#6B7280',
                  border: `1px solid ${viewMode === mode ? 'rgba(196,30,58,0.2)' : '#E5E5E5'}`,
                }}
              >
                {mode === 'grid' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="rounded-3xl p-6 bg-white" style={{ border: '1px solid rgba(0,0,0,0.06)' }}>
                <div className="flex justify-between mb-5">
                  <div className="skeleton w-16 h-16 rounded-2xl" />
                  <div className="skeleton w-24 h-7 rounded-full" />
                </div>
                <div className="space-y-3">
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton h-4 w-full rounded" />
                  <div className="skeleton h-4 w-2/3 rounded" />
                </div>
                <div className="skeleton mt-6 h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {/* Map view */}
        {!loading && viewMode === 'map' && <MapView items={results} />}

        {/* Grid view */}
        {!loading && viewMode === 'grid' && (
          <>
            {results.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-6xl mb-4">🩸</div>
                <h3 className="font-display text-xl font-semibold text-charcoal mb-2">No results found</h3>
                <p className="text-charcoal/50 text-sm">Try adjusting your search filters</p>
                <button
                  onClick={() => navigate('emergency')}
                  className="mt-6 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-crimson-gradient shadow-crimson-sm"
                >
                  Submit Emergency Request
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {results.map((item, i) => (
                  <AvailabilityCard
                    key={item.id}
                    item={item}
                    onRequest={() => handleRequest(item)}
                    delay={i * 60}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Emergency notice */}
        {!loading && (
          <div
            className="mt-10 p-6 rounded-2xl flex items-start gap-4"
            style={{ background: '#FFF1F2', border: '1px solid rgba(196,30,58,0.15)' }}
          >
            <div className="w-10 h-10 rounded-xl bg-crimson-gradient flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth="0">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="17" x2="12.01" y2="17" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-charcoal mb-1">Can't find the blood type you need?</h4>
              <p className="text-sm text-charcoal/60">Submit an emergency request and our team will source it from the extended network within hours.</p>
            </div>
            <button
              onClick={() => navigate('emergency')}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-crimson-gradient"
            >
              Emergency
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
