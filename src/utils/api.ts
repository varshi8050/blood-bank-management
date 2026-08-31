/**
 * API Client for communicating with Flask backend
 * Handles JWT tokens, authentication, and API calls
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const isValidEmailAddress = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim());

export const isValidIndianMobile = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return (digits.length === 10 && /^[6-9]/.test(digits)) || (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2)));
};

// Store tokens
export const setTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
};

export const getAccessToken = () => localStorage.getItem('accessToken');
export const getRefreshToken = () => localStorage.getItem('refreshToken');

export const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

// API Call Function with Token Management
export async function apiCall(
  endpoint: string,
  options: RequestInit = {}
): Promise<any> {
  const token = getAccessToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };

  let response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // If token expired (401), try to refresh
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      // Retry original request with new token
      const newToken = getAccessToken();
      const retryHeaders = {
        'Content-Type': 'application/json',
        ...(newToken && { 'Authorization': `Bearer ${newToken}` }),
        ...options.headers,
      };
      
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: retryHeaders,
      });
    } else {
      // Refresh failed, logout user
      clearTokens();
      window.location.href = '/';
    }
  }

  return response;
}

// Refresh Token
async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${refreshToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem('accessToken', data.accessToken);
      return true;
    }
  } catch (error) {
    console.error('Token refresh failed:', error);
  }

  return false;
}

// Auth Endpoints
export const auth = {
  register: async (userData: {
    name: string;
    email: string;
    password: string;
    bloodGroup: string;
    phone: string;
    location: string;
    age?: number;
    gender?: string;
  }) => {
    const response = await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return response.json();
  },

  login: async (email: string, password: string) => {
    const response = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return response.json();
  },

  adminLogin: async (email: string, password: string) => {
    const response = await apiCall('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return response.json();
  },

  hospitalLogin: async (email: string, password: string) => {
    const response = await apiCall('/auth/hospital/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return response.json();
  },

  logout: () => {
    clearTokens();
  },
};

// User Endpoints
export const user = {
  getProfile: async () => {
    const response = await apiCall('/users/profile');
    return response.json();
  },

  updateProfile: async (data: {
    name?: string;
    bloodGroup?: string;
    phone?: string;
    location?: string;
    age?: number;
    gender?: string;
  }) => {
    const response = await apiCall('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  },
};

// Inventory Endpoints
export const inventory = {
  getAll: async (filters?: {
    bloodGroup?: string;
    city?: string;
    status?: string;
  }) => {
    let url = '/inventory';
    if (filters) {
      const params = new URLSearchParams();
      if (filters.bloodGroup) params.append('bloodGroup', filters.bloodGroup);
      if (filters.city) params.append('city', filters.city);
      if (filters.status) params.append('status', filters.status);
      if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await apiCall(url);
    return response.json();
  },

  getById: async (id: string) => {
    const response = await apiCall(`/inventory/${id}`);
    return response.json();
  },

  create: async (data: {
    bloodGroup: string;
    units: number;
  }) => {
    const response = await apiCall('/inventory', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  update: async (id: string, units: number) => {
    const response = await apiCall(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ units }),
    });
    return response.json();
  },

  delete: async (id: string) => {
    const response = await apiCall(`/inventory/${id}`, {
      method: 'DELETE',
    });
    return response.json();
  },
};

// Blood Request Endpoints
export const bloodRequest = {
  getAll: async (filters?: {
    status?: string;
    bloodGroup?: string;
    isEmergency?: boolean;
  }) => {
    let url = '/requests';
    if (filters) {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.bloodGroup) params.append('bloodGroup', filters.bloodGroup);
      if (filters.isEmergency) params.append('isEmergency', 'true');
      if (params.toString()) url += `?${params.toString()}`;
    }
    const response = await apiCall(url);
    return response.json();
  },

  create: async (data: {
    patientName: string;
    bloodGroup: string;
    units: number;
    contact: string;
    hospital?: string;
    hospitalId?: string;
    location?: string;
    reason?: string;
    isEmergency?: boolean;
    userId?: string;
  }) => {
    const response = await apiCall('/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  update: async (id: string, status: string) => {
    const response = await apiCall(`/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    return response.json();
  },

  offerHelp: async (id: string, data: { name: string; phone: string; hospitalId: string }) => {
    const response = await apiCall(`/requests/${id}/help`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  updateHelp: async (id: string, status: 'pending' | 'accepted' | 'rejected') => {
    const response = await apiCall(`/requests/help/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    return response.json();
  },
};

// Donation Endpoints
export const donation = {
  getHistory: async () => {
    const response = await apiCall('/donations');
    return response.json();
  },

  getAll: async () => {
    const response = await apiCall('/donations');
    return response.json();
  },

  schedule: async (data: {
    hospitalId: string;
    scheduledDate: string;
    units?: number;
    donorId?: string;
  }) => {
    const response = await apiCall('/donations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  update: async (donationId: string, data: { status?: string; scheduledDate?: string; hospitalId?: string }) => {
    const response = await apiCall(`/donations/${donationId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  complete: async (donationId: string) => {
    const response = await apiCall(`/donations/${donationId}/complete`, {
      method: 'POST',
    });
    return response.json();
  },
};

// Hospital Endpoints
export const hospital = {
  getAll: async (city?: string) => {
    let url = '/hospitals';
    if (city) url += `?city=${encodeURIComponent(city)}`;
    const response = await apiCall(url);
    return response.json();
  },

  getById: async (id: string) => {
    const response = await apiCall(`/hospitals/${id}`);
    return response.json();
  },
};

// Admin Endpoints
export const admin = {
  getStats: async () => {
    const response = await apiCall('/admin/stats');
    return response.json();
  },

  getUsers: async (page = 1, perPage = 20) => {
    const response = await apiCall(`/admin/users?page=${page}&perPage=${perPage}`);
    return response.json();
  },

  activateUser: async (userId: string, isActive: boolean, medicalClearance: boolean) => {
    const response = await apiCall(`/admin/users/${userId}/activate`, {
      method: 'POST',
      body: JSON.stringify({ isActive, medicalClearance }),
    });
    return response.json();
  },

  getLogs: async (page = 1) => {
    const response = await apiCall(`/admin/logs?page=${page}`);
    return response.json();
  },
};

// Health Check
export const healthCheck = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
};
