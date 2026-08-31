import { useState, useCallback, useEffect } from 'react';

import LoadingScreen from './components/LoadingScreen';
import Navigation from './components/Navigation';
import Toast from './components/Toast';

import Home from './pages/Home';
import FindBlood from './pages/FindBlood';
import EmergencyRequest from './pages/EmergencyRequest';
import Donate from './pages/Donate';
import Auth from './pages/Auth';
import Profile from './pages/Profile';
import About from './pages/About';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';

import { type User, type BloodGroup, type BloodRequest } from './data/mockData';
import { getAccessToken, clearTokens, user as userAPI } from './utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface ToastData {
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [appLoaded, setAppLoaded] = useState(false);
  const [page, setPage] = useState<Page>('home');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [, setRequests] = useState<unknown[]>([]);
  const [pageKey, setPageKey] = useState(0);
  const [pageHistory, setPageHistory] = useState<Page[]>(['home']);

  // Load user from localStorage on mount (persist login state & sync from database)
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedAdmin = localStorage.getItem('admin');
    const token = getAccessToken();
    
    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);

        // Background sync latest user data from database
        userAPI.getProfile().then(profile => {
          if (profile && profile.id) {
            const syncedUser: User = {
              id: profile.id,
              name: profile.name,
              email: profile.email,
              phone: profile.phone,
              location: profile.location,
              bloodGroup: profile.bloodGroup as BloodGroup,
              joinedDate: profile.joinedDate || parsedUser.joinedDate,
              totalDonations: profile.totalDonations !== undefined ? profile.totalDonations : parsedUser.totalDonations,
              lastDonation: profile.lastDonation || null,
              nextEligibleDate: profile.nextEligibleDate || null,
              canDonate: profile.canDonate !== false,
            };
            setUser(syncedUser);
            localStorage.setItem('user', JSON.stringify(syncedUser));
          }
        }).catch(err => {
          console.warn('Profile sync on startup notice:', err);
        });
      } catch (error) {
        console.error('Failed to parse stored user:', error);
        clearTokens();
        localStorage.removeItem('user');
      }
    }
    
    if (token && storedAdmin) {
      setIsAdmin(true);
    }
  }, []);

  const navigate = useCallback((newPage: Page) => {
    setPageHistory(prev => [...prev, page]); // Track history for back button
    setPage(newPage);
    setPageKey(k => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const goBack = useCallback(() => {
    if (pageHistory.length > 1) {
      const newHistory = [...pageHistory];
      newHistory.pop(); // Remove current page
      const previousPage = newHistory[newHistory.length - 1];
      setPageHistory(newHistory);
      setPage(previousPage);
      setPageKey(k => k + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('home');
    }
  }, [pageHistory, navigate]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  }, []);

  const handleLogin = useCallback((u: User) => {
    setUser(u);
    localStorage.setItem('user', JSON.stringify(u)); // Persist user data
  }, []);

  const handleUpdateUser = useCallback((u: User) => {
    setUser(u);
    localStorage.setItem('user', JSON.stringify(u)); // Update persisted data
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
    clearTokens();
    localStorage.removeItem('user');
    setPage('home');
    setPageHistory(['home']);
    showToast('Logged out successfully', 'info');
  }, [showToast]);

  const handleAdminLogin = useCallback(() => {
    setIsAdmin(true);
  }, []);

  const handleAdminLogout = useCallback(() => {
    setIsAdmin(false);
    clearTokens();
    localStorage.removeItem('admin');
    setPage('home');
    setPageHistory(['home']);
  }, []);

  const handleAddRequest = useCallback((r: {
    patientName: string; bloodGroup: BloodGroup; units: number;
    hospital: string; location: string; contact: string;
  }) => {
    const newReq: BloodRequest = {
      id: 'REQ' + Math.floor(Math.random() * 9000 + 1000),
      ...r,
      status: 'pending',
      isEmergency: true,
      date: new Date().toISOString().split('T')[0],
      userId: user?.id,
    };
    setRequests(p => [newReq, ...p]);
  }, [user]);

  const isNavHidden = page === 'admin' || page === 'admin-login';

  if (!appLoaded) {
    return <LoadingScreen onComplete={() => setAppLoaded(true)} />;
  }

  return (
    <div className="min-h-screen">
      {/* Navigation — hidden for admin pages */}
      {!isNavHidden && (
        <Navigation
          currentPage={page}
          navigate={navigate}
          user={user}
          onLogout={handleLogout}
          onGoBack={goBack}
          showBackButton={page !== 'home'}
        />
      )}

      {/* Page renderer */}
      <main key={pageKey}>
        {page === 'home' && (
          <Home navigate={navigate} user={user} />
        )}

        {page === 'find' && (
          <FindBlood
            navigate={navigate}
            showToast={showToast}
            isLoggedIn={!!user}
          />
        )}

        {page === 'emergency' && (
          <EmergencyRequest
            navigate={navigate}
            showToast={showToast}
            isLoggedIn={!!user}
            onAddRequest={handleAddRequest}
          />
        )}

        {page === 'donate' && (
          <Donate
            navigate={navigate}
            showToast={showToast}
            isLoggedIn={!!user}
          />
        )}

        {page === 'about' && (
          <About navigate={navigate} />
        )}

        {page === 'login' && (
          <Auth
            navigate={navigate}
            showToast={showToast}
            onLogin={handleLogin}
          />
        )}

        {page === 'profile' && user && (
          <Profile
            user={user}
            navigate={navigate}
            showToast={showToast}
            onLogout={handleLogout}
            onUpdateUser={handleUpdateUser}
          />
        )}

        {page === 'profile' && !user && (
          <Auth navigate={navigate} showToast={showToast} onLogin={handleLogin} />
        )}

        {page === 'admin-login' && (
          <AdminLogin
            navigate={navigate}
            onAdminLogin={handleAdminLogin}
            showToast={showToast}
          />
        )}

        {page === 'admin' && isAdmin && (
          <AdminDashboard
            navigate={navigate}
            onAdminLogout={handleAdminLogout}
            showToast={showToast}
          />
        )}

        {page === 'admin' && !isAdmin && (
          <AdminLogin
            navigate={navigate}
            onAdminLogin={handleAdminLogin}
            showToast={showToast}
          />
        )}
      </main>

      {/* Toast notifications */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
