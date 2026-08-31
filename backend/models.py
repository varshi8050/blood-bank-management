from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import uuid

db = SQLAlchemy()

class BloodGroup:
    """Blood group constants"""
    VALID_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']

class User(db.Model):
    """User model for donors and patients"""
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(255), nullable=False, index=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    blood_group = db.Column(db.String(5), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    location = db.Column(db.String(255), nullable=False)
    age = db.Column(db.Integer)
    gender = db.Column(db.String(10))
    role = db.Column(db.String(20), default='donor')  # 'donor', 'patient', 'admin', 'hospital'
    is_active = db.Column(db.Boolean, default=True)
    joined_date = db.Column(db.DateTime, default=datetime.utcnow)
    total_donations = db.Column(db.Integer, default=0)
    medical_clearance = db.Column(db.Boolean, default=True)
    last_donation = db.Column(db.DateTime)
    
    # Relationships
    donations = db.relationship('Donation', back_populates='donor', foreign_keys='Donation.donor_id')
    requests = db.relationship('BloodRequest', back_populates='user', foreign_keys='BloodRequest.user_id')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def can_donate(self):
        """Check if user is eligible to donate (90 days / 3 months cooldown)"""
        if not self.is_active:
            return False
        if self.last_donation:
            cooldown_days = 90  # 3 months cooldown criteria
            days_since_last = (datetime.utcnow() - self.last_donation).days
            if days_since_last < cooldown_days:
                return False
        return True
    
    def to_dict(self):
        next_eligible = None
        if self.last_donation:
            next_eligible = (self.last_donation + timedelta(days=90)).isoformat()

        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'bloodGroup': self.blood_group,
            'phone': self.phone,
            'location': self.location,
            'age': self.age,
            'gender': self.gender,
            'role': self.role,
            'isActive': self.is_active,
            'joinedDate': self.joined_date.isoformat(),
            'totalDonations': self.total_donations,
            'medicalClearance': self.medical_clearance,
            'lastDonation': self.last_donation.isoformat() if self.last_donation else None,
            'nextEligibleDate': next_eligible,
            'canDonate': self.can_donate(),
        }

class Hospital(db.Model):
    """Hospital/Blood Bank model"""
    __tablename__ = 'hospitals'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(255), nullable=False, index=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    address = db.Column(db.String(500), nullable=False)
    city = db.Column(db.String(100), nullable=False, index=True)
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    is_verified = db.Column(db.Boolean, default=False)
    
    # Relationships
    inventories = db.relationship('BloodInventory', back_populates='hospital')
    requests = db.relationship('BloodRequest', back_populates='hospital')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'address': self.address,
            'city': self.city,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'isVerified': self.is_verified,
        }

class BloodInventory(db.Model):
    """Blood inventory tracking"""
    __tablename__ = 'blood_inventory'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    hospital_id = db.Column(db.String(36), db.ForeignKey('hospitals.id'), nullable=False, index=True)
    blood_group = db.Column(db.String(5), nullable=False, index=True)
    units = db.Column(db.Integer, default=0, nullable=False)
    critical_level = db.Column(db.Integer, default=3)
    low_level = db.Column(db.Integer, default=10)
    
    # Relationships
    hospital = db.relationship('Hospital', back_populates='inventories')
    
    last_updated = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def get_status(self):
        """Return inventory status"""
        if self.units <= self.critical_level:
            return 'critical'
        elif self.units <= self.low_level:
            return 'low'
        return 'available'
    
    def to_dict(self):
        return {
            'id': self.id,
            'bloodGroup': self.blood_group,
            'units': self.units,
            'location': self.hospital.address if self.hospital else '',
            'city': self.hospital.city if self.hospital else '',
            'status': self.get_status(),
            'lastUpdated': self.last_updated.isoformat(),
            'hospital': self.hospital.name if self.hospital else '',
            'hospitalId': self.hospital_id,
        }

class BloodRequest(db.Model):
    """Blood request/order tracking"""
    __tablename__ = 'blood_requests'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    request_number = db.Column(db.String(50), unique=True, nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    hospital_id = db.Column(db.String(36), db.ForeignKey('hospitals.id'), nullable=False)
    patient_name = db.Column(db.String(255), nullable=False)
    blood_group = db.Column(db.String(5), nullable=False, index=True)
    units = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.Text)
    is_emergency = db.Column(db.Boolean, default=False, index=True)
    status = db.Column(db.String(20), default='pending')  # pending, processing, fulfilled, cancelled
    contact = db.Column(db.String(50), nullable=False)
    
    # Relationships
    user = db.relationship('User', back_populates='requests', foreign_keys=[user_id])
    hospital = db.relationship('Hospital', back_populates='requests')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    fulfilled_at = db.Column(db.DateTime)
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if not self.request_number:
            self.request_number = f"REQ-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"
    
    def to_dict(self):
        return {
            'id': self.id,
            'requestNumber': self.request_number,
            'patientName': self.patient_name,
            'bloodGroup': self.blood_group,
            'units': self.units,
            'hospital': self.hospital.name if self.hospital else '',
            'hospitalId': self.hospital_id,
            'location': f"{self.hospital.city}, {self.hospital.address}" if self.hospital else '',
            'contact': self.contact,
            'status': self.status,
            'isEmergency': self.is_emergency,
            'date': self.created_at.isoformat(),
            'userId': self.user_id,
            'helpers': [helper.to_dict() for helper in self.help_requests],
        }

    help_requests = db.relationship('DonationHelp', back_populates='blood_request', cascade='all, delete-orphan')


class DonationHelp(db.Model):
    """A donor's offer to help with a specific blood request."""
    __tablename__ = 'donation_help'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    blood_request_id = db.Column(db.String(36), db.ForeignKey('blood_requests.id'), nullable=False, index=True)
    donor_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False, index=True)
    hospital_id = db.Column(db.String(36), db.ForeignKey('hospitals.id'), nullable=False)
    donor_name = db.Column(db.String(255), nullable=False)
    donor_phone = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='pending', nullable=False)
    donation_id = db.Column(db.String(36), db.ForeignKey('donations.id'), nullable=True, unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    blood_request = db.relationship('BloodRequest', back_populates='help_requests')
    donor = db.relationship('User')
    hospital = db.relationship('Hospital')
    donation = db.relationship('Donation', back_populates='help_offer', uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'requestId': self.blood_request_id,
            'patientName': self.blood_request.patient_name if self.blood_request else '',
            'donorId': self.donor_id,
            'donorName': self.donor_name,
            'donorPhone': self.donor_phone,
            'hospital': self.hospital.name if self.hospital else '',
            'status': self.status,
            'donationId': self.donation_id,
            'createdAt': self.created_at.isoformat(),
        }

class Donation(db.Model):
    """Donation record tracking"""
    __tablename__ = 'donations'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    donation_number = db.Column(db.String(50), unique=True, nullable=False, index=True)
    donor_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False, index=True)
    hospital_id = db.Column(db.String(36), db.ForeignKey('hospitals.id'), nullable=False)
    units = db.Column(db.Integer, default=1, nullable=False)
    status = db.Column(db.String(20), default='scheduled')  # scheduled, completed, cancelled, rejected
    
    # Relationships
    donor = db.relationship('User', back_populates='donations', foreign_keys=[donor_id])
    hospital = db.relationship('Hospital', foreign_keys=[hospital_id])
    help_offer = db.relationship('DonationHelp', back_populates='donation', uselist=False)
    
    scheduled_date = db.Column(db.DateTime, nullable=False)
    donation_date = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if not self.donation_number:
            self.donation_number = f"DON-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"
    
    def to_dict(self):
        return {
            'id': self.id,
            'donationNumber': self.donation_number,
            'donorId': self.donor_id,
            'donorName': self.donor.name if self.donor else 'Unknown Donor',
            'donorEmail': self.donor.email if self.donor else '',
            'donorPhone': self.donor.phone if self.donor else '',
            'donorBloodGroup': self.donor.blood_group if self.donor else '',
            'hospitalId': self.hospital_id,
            'hospital': self.hospital.name if self.hospital else 'Partner Blood Center',
            'hospitalName': self.hospital.name if self.hospital else 'Partner Blood Center',
            'location': f"{self.hospital.city}, {self.hospital.address}" if self.hospital else '',
            'hospitalLocation': f"{self.hospital.city}, {self.hospital.address}" if self.hospital else '',
            'units': self.units,
            'status': self.status,
            'scheduledDate': self.scheduled_date.isoformat(),
            'donationDate': self.donation_date.isoformat() if self.donation_date else None,
            'date': self.donation_date.isoformat() if self.donation_date else self.scheduled_date.isoformat(),
            'createdAt': self.created_at.isoformat(),
            'helpedPatient': self.help_offer.blood_request.patient_name if self.help_offer and self.help_offer.blood_request else None,
            'helpRequestId': self.help_offer.blood_request_id if self.help_offer else None,
        }

class AdminLog(db.Model):
    """Admin activity logging"""
    __tablename__ = 'admin_logs'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(255), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.String(36))
    changes = db.Column(db.JSON)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
