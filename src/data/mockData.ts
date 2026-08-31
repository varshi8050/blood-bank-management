export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';
export type InventoryStatus = 'available' | 'low' | 'critical';
export type RequestStatus = 'pending' | 'processing' | 'approved' | 'rejected' | 'fulfilled' | 'cancelled';

export interface BloodInventory {
  id: string;
  bloodGroup: BloodGroup;
  units: number;
  location: string;
  city: string;
  status: InventoryStatus;
  lastUpdated: string;
  distance?: string;
  hospital: string;
}

export interface BloodRequest {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  units: number;
  hospital: string;
  location: string;
  contact: string;
  status: RequestStatus;
  isEmergency: boolean;
  date: string;
  userId?: string;
  helpers?: Array<{ id: string; donorName: string; donorPhone: string; patientName: string; hospital: string; status: string; donationId?: string | null }>;
}

export interface Donor {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  email: string;
  phone: string;
  lastDonation: string;
  totalDonations: number;
  location: string;
  status: 'eligible' | 'cooldown';
  isAvailable?: boolean;
  age?: number;
  gender?: string;
  medicalClearance?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  bloodGroup: BloodGroup;
  phone: string;
  location: string;
  joinedDate: string;
  totalDonations: number;
  lastDonation?: string | null;
  nextEligibleDate?: string | null;
  canDonate?: boolean;
}

export const mockInventory: BloodInventory[] = [
  { id: '1', bloodGroup: 'O+', units: 42, location: '245 Park Ave', city: 'New York', status: 'available', lastUpdated: '2 hours ago', distance: '1.2 km', hospital: 'Memorial Medical Center' },
];

export const mockRequests: BloodRequest[] = [
  { id: 'REQ001', patientName: 'Sarah Mitchell', bloodGroup: 'O+', units: 3, hospital: 'Memorial Medical Center', location: 'New York, NY', contact: '+1 (555) 234-5678', status: 'fulfilled', isEmergency: false, date: '2026-08-18' },
];

export const mockDonors: Donor[] = [
  { id: 'D001', name: 'Alex Johnson', bloodGroup: 'O+', email: 'alex.j@email.com', phone: '+1 (555) 111-2222', lastDonation: '2026-07-15', totalDonations: 8, location: 'New York, NY', status: 'eligible', isAvailable: true, age: 29, gender: 'Male', medicalClearance: true },
];

export const stats = {
  liveSaved: 18420,
  activeDonors: 4230,
  bloodBanks: 86,
  cities: 42,
};
