from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity, get_jwt
from functools import wraps
from models import db, User, Hospital, BloodInventory, BloodRequest, Donation, DonationHelp, AdminLog, BloodGroup
from datetime import datetime, timedelta
import uuid
import re

# Blueprints
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
inventory_bp = Blueprint('inventory', __name__, url_prefix='/api/inventory')
request_bp = Blueprint('requests', __name__, url_prefix='/api/requests')
donation_bp = Blueprint('donations', __name__, url_prefix='/api/donations')
user_bp = Blueprint('users', __name__, url_prefix='/api/users')
hospital_bp = Blueprint('hospitals', __name__, url_prefix='/api/hospitals')
admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

def is_valid_email(value):
    return bool(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', value or ''))

def is_valid_indian_mobile(value):
    digits = re.sub(r'\D', '', value or '')
    return (len(digits) == 10 and digits[0] in '6789') or (len(digits) == 12 and digits.startswith('91') and digits[2] in '6789')

# ==================== AUTH ROUTES ====================

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register new donor"""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['name', 'email', 'password', 'bloodGroup', 'phone', 'location']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    if not is_valid_email(data['email']) or not is_valid_indian_mobile(data['phone']):
        return jsonify({'error': 'Use a valid email and Indian mobile number'}), 400
    
    if data['bloodGroup'] not in BloodGroup.VALID_GROUPS:
        return jsonify({'error': 'Invalid blood group'}), 400
    
    user = User(
        name=data['name'],
        email=data['email'],
        blood_group=data['bloodGroup'],
        phone=data['phone'],
        location=data['location'],
        role='donor',
        age=data.get('age'),
        gender=data.get('gender'),
    )
    user.set_password(data['password'])
    
    db.session.add(user)
    db.session.commit()
    
    access_token = create_access_token(identity=user.id, additional_claims={'role': user.role})
    refresh_token = create_refresh_token(identity=user.id)
    
    return jsonify({
        'message': 'Registration successful',
        'accessToken': access_token,
        'refreshToken': refresh_token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user via email or phone"""
    data = request.get_json()
    
    if not data or 'password' not in data or ('email' not in data and 'identifier' not in data):
        return jsonify({'error': 'Missing credentials'}), 400
    
    identifier = data.get('email') or data.get('identifier') or ''
    identifier = identifier.strip()
    
    user = User.query.filter((User.email == identifier) | (User.phone == identifier)).first()
    
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    if not user.is_active:
        return jsonify({'error': 'Account is inactive'}), 403
    
    access_token = create_access_token(identity=user.id, additional_claims={'role': user.role})
    refresh_token = create_refresh_token(identity=user.id)
    
    return jsonify({
        'message': 'Login successful',
        'accessToken': access_token,
        'refreshToken': refresh_token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/hospital/login', methods=['POST'])
def hospital_login():
    """Hospital/Blood bank login"""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['email', 'password']):
        return jsonify({'error': 'Missing email or password'}), 400
    
    hospital = Hospital.query.filter_by(email=data['email']).first()
    
    if not hospital or not hospital.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    access_token = create_access_token(identity=hospital.id, additional_claims={'role': 'hospital'})
    refresh_token = create_refresh_token(identity=hospital.id)
    
    return jsonify({
        'message': 'Login successful',
        'accessToken': access_token,
        'refreshToken': refresh_token,
        'hospital': hospital.to_dict()
    }), 200

@auth_bp.route('/admin/login', methods=['POST'])
def admin_login():
    """Admin login"""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['email', 'password']):
        return jsonify({'error': 'Missing email or password'}), 400
    
    user = User.query.filter_by(email=data['email'], role='admin').first()
    
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    access_token = create_access_token(identity=user.id, additional_claims={'role': 'admin'})
    refresh_token = create_refresh_token(identity=user.id)
    
    return jsonify({
        'message': 'Admin login successful',
        'accessToken': access_token,
        'refreshToken': refresh_token,
        'admin': user.to_dict()
    }), 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    identity = get_jwt_identity()
    user = User.query.get(identity) or Hospital.query.get(identity)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    role = 'hospital' if isinstance(user, Hospital) else user.role
    access_token = create_access_token(identity=identity, additional_claims={'role': role})
    
    return jsonify({'accessToken': access_token}), 200

# ==================== INVENTORY ROUTES ====================

@inventory_bp.route('', methods=['GET'])
def get_inventory():
    """Get blood inventory with optional filters"""
    blood_group = request.args.get('bloodGroup')
    city = request.args.get('city')
    status = request.args.get('status')
    
    query = BloodInventory.query.join(Hospital)
    
    if blood_group:
        query = query.filter_by(blood_group=blood_group)
    if city:
        query = query.filter(Hospital.city.ilike(f'%{city}%'))
    if status:
        # Filter by computed status
        inventories = query.all()
        filtered = [inv for inv in inventories if inv.get_status() == status]
        return jsonify([inv.to_dict() for inv in filtered]), 200
    
    inventories = query.all()
    return jsonify([inv.to_dict() for inv in inventories]), 200

@inventory_bp.route('/<inventory_id>', methods=['GET'])
def get_inventory_detail(inventory_id):
    """Get specific inventory"""
    inventory = BloodInventory.query.get(inventory_id)
    
    if not inventory:
        return jsonify({'error': 'Inventory not found'}), 404
    
    return jsonify(inventory.to_dict()), 200

@inventory_bp.route('', methods=['POST'])
@jwt_required()
def create_inventory():
    """Create new inventory (hospital or admin)"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    data = request.get_json() or {}
    
    if role == 'hospital':
        hospital_id = identity
    elif role == 'admin':
        hosp_id = data.get('hospitalId')
        hosp = Hospital.query.get(hosp_id) if hosp_id else None
        if not hosp and data.get('hospital'):
            hosp = Hospital.query.filter(Hospital.name.ilike(f"%{data.get('hospital')}%")).first()
        if not hosp:
            hosp = Hospital.query.first()
        if not hosp:
            return jsonify({'error': 'No hospital available'}), 400
        hospital_id = hosp.id
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    if not all(k in data for k in ['bloodGroup', 'units']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    if data['bloodGroup'] not in BloodGroup.VALID_GROUPS:
        return jsonify({'error': 'Invalid blood group'}), 400
    
    # Check if inventory already exists
    existing = BloodInventory.query.filter_by(
        hospital_id=hospital_id,
        blood_group=data['bloodGroup']
    ).first()
    
    if existing:
        existing.units = data['units']
        existing.last_updated = datetime.utcnow()
    else:
        inventory = BloodInventory(
            hospital_id=hospital_id,
            blood_group=data['bloodGroup'],
            units=data['units'],
        )
        db.session.add(inventory)
    
    db.session.commit()
    
    return jsonify({'message': 'Inventory updated successfully', 'inventory': (existing or inventory).to_dict()}), 201

@inventory_bp.route('/<inventory_id>', methods=['PUT'])
@jwt_required()
def update_inventory(inventory_id):
    """Update inventory units"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    inventory = BloodInventory.query.get(inventory_id)
    
    if not inventory:
        return jsonify({'error': 'Inventory not found'}), 404
    
    if role != 'admin' and inventory.hospital_id != identity:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json() or {}
    
    if 'units' in data:
        old_units = inventory.units
        inventory.units = max(0, data['units'])
        inventory.last_updated = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Inventory updated',
            'inventory': inventory.to_dict(),
            'change': inventory.units - old_units
        }), 200
    
    return jsonify({'error': 'No units provided'}), 400

@inventory_bp.route('/<inventory_id>', methods=['DELETE'])
@jwt_required()
def delete_inventory(inventory_id):
    """Delete inventory item"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    inventory = BloodInventory.query.get(inventory_id)
    if not inventory:
        return jsonify({'error': 'Inventory not found'}), 404
    
    if role != 'admin' and inventory.hospital_id != identity:
        return jsonify({'error': 'Unauthorized'}), 403
    
    db.session.delete(inventory)
    db.session.commit()
    return jsonify({'message': 'Inventory deleted successfully'}), 200

# ==================== BLOOD REQUEST ROUTES ====================

@request_bp.route('', methods=['GET'])
@jwt_required(optional=True)
def get_requests():
    """Get blood requests"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    status = request.args.get('status')
    blood_group = request.args.get('bloodGroup')
    is_emergency = request.args.get('isEmergency')
    
    query = BloodRequest.query
    
    if role == 'hospital':
        query = query.filter_by(hospital_id=identity)
    elif role == 'donor' and is_emergency != 'true':
        query = query.filter_by(user_id=identity)
    
    if status:
        query = query.filter_by(status=status)
    if blood_group:
        query = query.filter_by(blood_group=blood_group)
    if is_emergency and is_emergency.lower() == 'true':
        query = query.filter_by(is_emergency=True)
    
    requests = query.order_by(BloodRequest.created_at.desc()).all()
    return jsonify([req.to_dict() for req in requests]), 200

@request_bp.route('', methods=['POST'])
@jwt_required()
def create_request():
    """Create blood request"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    data = request.get_json() or {}
    
    if role == 'hospital':
        hospital_id = identity
        req_user_id = data.get('userId')
    else:
        # User or Donor or Admin creating request
        req_user_id = identity
        hospital_id = None
        
        # Prefer the database hospital selected by the user.
        hosp_id = data.get('hospitalId')
        if hosp_id:
            hosp = Hospital.query.get(hosp_id)
            if not hosp or not hosp.is_verified:
                return jsonify({'error': 'Selected hospital is not available'}), 400
            hospital_id = hosp.id

        # Fall back to an exact database name match for API clients.
        hosp_name = data.get('hospital')
        if not hospital_id and hosp_name:
            hosp = Hospital.query.filter(db.func.lower(Hospital.name) == hosp_name.strip().lower()).first()
            if hosp:
                hospital_id = hosp.id
            else:
                return jsonify({'error': 'Hospital name does not match a verified hospital'}), 400
        
        # Fallback to first verified hospital or any hospital
        if not hospital_id:
            hosp = Hospital.query.first()
            hospital_id = hosp.id if hosp else None
            
        if not hospital_id:
            return jsonify({'error': 'No hospital available to receive request'}), 400
    
    required = ['patientName', 'bloodGroup', 'units', 'contact']
    if not all(k in data for k in required):
        return jsonify({'error': 'Missing required fields'}), 400

    if not is_valid_indian_mobile(data['contact']):
        return jsonify({'error': 'Use a valid Indian mobile number for the contact'}), 400
    
    if data['bloodGroup'] not in BloodGroup.VALID_GROUPS:
        return jsonify({'error': 'Invalid blood group'}), 400
    
    # Rate limit emergency requests
    if data.get('isEmergency'):
        recent_emergency = BloodRequest.query.filter_by(
            hospital_id=hospital_id,
            is_emergency=True,
            status='pending'
        ).filter(
            BloodRequest.created_at > datetime.utcnow() - timedelta(minutes=5)
        ).count()
        
        if recent_emergency >= 10:
            return jsonify({'error': 'Too many emergency requests. Please wait.'}), 429
    
    blood_request = BloodRequest(
        hospital_id=hospital_id,
        patient_name=data['patientName'],
        blood_group=data['bloodGroup'],
        units=data['units'],
        contact=data['contact'],
        reason=data.get('reason'),
        is_emergency=data.get('isEmergency', False),
        user_id=req_user_id,
    )
    
    db.session.add(blood_request)
    db.session.commit()
    
    return jsonify({
        'message': 'Request created successfully',
        'request': blood_request.to_dict()
    }), 201

@request_bp.route('/<req_id>', methods=['PUT'])
@jwt_required()
def update_request(req_id):
    """Update request status"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    blood_request = BloodRequest.query.get(req_id)
    if not blood_request:
        blood_request = BloodRequest.query.filter_by(request_number=req_id).first()
    
    if not blood_request:
        return jsonify({'error': 'Request not found'}), 404
    
    if role != 'admin' and blood_request.hospital_id != identity:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    if 'status' in data:
        valid_statuses = ['pending', 'processing', 'approved', 'rejected', 'fulfilled', 'cancelled']
        if data['status'] not in valid_statuses:
            return jsonify({'error': 'Invalid status'}), 400
        
        blood_request.status = data['status']
        
        if data['status'] == 'fulfilled':
            blood_request.fulfilled_at = datetime.utcnow()

            for helper in blood_request.help_requests:
                if helper.status == 'accepted' and helper.donation:
                    helper.donation.status = 'completed'
                    helper.donation.donation_date = datetime.utcnow()
                    donor = helper.donation.donor
                    if donor:
                        donor.total_donations += helper.donation.units
                        donor.last_donation = helper.donation.donation_date
            
            # Update inventory
            inventory = BloodInventory.query.filter_by(
                hospital_id=blood_request.hospital_id,
                blood_group=blood_request.blood_group
            ).first()
            
            if inventory:
                inventory.units = max(0, inventory.units - blood_request.units)
        
        blood_request.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Request updated',
            'request': blood_request.to_dict()
        }), 200
    
    return jsonify({'error': 'No status provided'}), 400

# ==================== DONATION ROUTES ====================

@donation_bp.route('', methods=['GET'])
@jwt_required()
def get_donations():
    """Get donation history (admin gets all, hospital gets their center's, donor gets own)"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    if role == 'admin':
        donations = Donation.query.order_by(Donation.created_at.desc()).all()
    elif role == 'hospital':
        donations = Donation.query.filter_by(hospital_id=identity).order_by(Donation.created_at.desc()).all()
    elif role == 'donor':
        donations = Donation.query.filter_by(donor_id=identity).order_by(Donation.created_at.desc()).all()
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify([don.to_dict() for don in donations]), 200

@donation_bp.route('', methods=['POST'])
@jwt_required()
def schedule_donation():
    """Schedule a donation (enforces 90-day cooldown)"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    data = request.get_json() or {}
    
    if role == 'admin' and data.get('donorId'):
        donor = User.query.get(data['donorId'])
    else:
        donor = User.query.get(identity)
    
    if not donor:
        return jsonify({'error': 'Donor not found'}), 404
    
    # Enforce 3 months (90 days) cooldown criteria
    if not donor.can_donate():
        days_since = (datetime.utcnow() - donor.last_donation).days if donor.last_donation else 0
        remaining_days = max(1, 90 - days_since)
        next_date = (donor.last_donation + timedelta(days=90)).strftime('%Y-%m-%d') if donor.last_donation else ''
        return jsonify({
            'error': 'Not eligible to donate blood at this time',
            'reason': f'A mandatory 3-month (90 days) cooldown is required between donations. {remaining_days} days remaining.',
            'nextEligibleDate': next_date,
            'remainingDays': remaining_days,
        }), 403
    
    hosp_id = data.get('hospitalId')
    hospital = Hospital.query.get(hosp_id) if hosp_id else None
    if not hospital and data.get('hospital'):
        hospital = Hospital.query.filter(Hospital.name.ilike(f"%{data.get('hospital')}%")).first()
    if not hospital:
        hospital = Hospital.query.first()
    if not hospital:
        return jsonify({'error': 'No blood bank center available'}), 400
    
    date_str = data.get('scheduledDate', '')
    try:
        scheduled_dt = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
    except Exception:
        scheduled_dt = datetime.utcnow() + timedelta(days=1)
    
    donation = Donation(
        donor_id=donor.id,
        hospital_id=hospital.id,
        scheduled_date=scheduled_dt,
        units=data.get('units', 1),
        status='scheduled'
    )
    
    db.session.add(donation)
    db.session.commit()
    
    return jsonify({
        'message': 'Donation scheduled successfully',
        'donation': donation.to_dict()
    }), 201

@donation_bp.route('/<donation_id>', methods=['PUT'])
@donation_bp.route('/<donation_id>/complete', methods=['POST'])
@jwt_required()
def complete_or_update_donation(donation_id):
    """Mark donation as completed or update status (admin or hospital)"""
    identity = get_jwt_identity()
    claims = get_jwt()
    role = claims.get('role')
    
    donation = Donation.query.get(donation_id)
    if not donation:
        donation = Donation.query.filter_by(donation_number=donation_id).first()
    
    if not donation:
        return jsonify({'error': 'Donation record not found'}), 404
    
    if role != 'admin' and donation.hospital_id != identity:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json() or {}
    new_status = data.get('status', 'completed')

    if new_status not in ['scheduled', 'processing', 'completed', 'cancelled']:
        return jsonify({'error': 'Invalid donation status'}), 400
    
    # If marking as completed
    if new_status == 'completed' and donation.status != 'completed':
        donation.status = 'completed'
        donation.donation_date = datetime.utcnow()
        
        # Update donor stats in database
        donor = User.query.get(donation.donor_id)
        if donor:
            donor.total_donations += donation.units
            donor.last_donation = datetime.utcnow()
        
        # Update inventory in database
        if donor:
            inventory = BloodInventory.query.filter_by(
                hospital_id=donation.hospital_id,
                blood_group=donor.blood_group
            ).first()
            if inventory:
                inventory.units += donation.units
                inventory.last_updated = datetime.utcnow()
            else:
                new_inv = BloodInventory(
                    hospital_id=donation.hospital_id,
                    blood_group=donor.blood_group,
                    units=donation.units,
                )
                db.session.add(new_inv)
    else:
        donation.status = new_status
    
    if 'scheduledDate' in data:
        try:
            donation.scheduled_date = datetime.fromisoformat(data['scheduledDate'].replace('Z', '+00:00'))
        except Exception:
            pass
            
    if 'hospitalId' in data:
        hosp = Hospital.query.get(data['hospitalId'])
        if hosp:
            donation.hospital_id = hosp.id
    
    donation.updated_at = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': f'Donation status updated to {donation.status}',
        'donation': donation.to_dict()
    }), 200

@request_bp.route('/<req_id>/help', methods=['POST'])
@jwt_required()
def offer_donation_help(req_id):
    identity = get_jwt_identity()
    request_record = BloodRequest.query.get(req_id) or BloodRequest.query.filter_by(request_number=req_id).first()
    donor = User.query.get(identity)
    data = request.get_json() or {}
    if not request_record or not donor:
        return jsonify({'error': 'Request or donor not found'}), 404
    if request_record.status in ['fulfilled', 'cancelled', 'rejected']:
        return jsonify({'error': 'This request is closed'}), 400
    if not donor.can_donate():
        return jsonify({'error': 'You are in the 90-day donation cooldown'}), 403
    if not is_valid_indian_mobile(data.get('phone')):
        return jsonify({'error': 'Use a valid Indian mobile number'}), 400
    hospital = Hospital.query.get(data.get('hospitalId'))
    if not hospital or not hospital.is_verified:
        return jsonify({'error': 'Select a verified hospital'}), 400
    help_record = DonationHelp(
        blood_request_id=request_record.id,
        donor_id=donor.id,
        hospital_id=hospital.id,
        donor_name=data.get('name', '').strip() or donor.name,
        donor_phone=data['phone'].strip(),
    )
    db.session.add(help_record)
    db.session.commit()
    return jsonify({'message': 'Donation help request sent', 'help': help_record.to_dict()}), 201

@request_bp.route('/help/<help_id>', methods=['PUT'])
@jwt_required()
def update_donation_help(help_id):
    if get_jwt().get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    help_record = DonationHelp.query.get(help_id)
    if not help_record:
        return jsonify({'error': 'Help request not found'}), 404
    data = request.get_json() or {}
    new_status = data.get('status')
    if new_status not in ['pending', 'accepted', 'rejected']:
        return jsonify({'error': 'Invalid help request status'}), 400
    if new_status == 'accepted':
        accepted = DonationHelp.query.filter_by(blood_request_id=help_record.blood_request_id, status='accepted').first()
        if accepted and accepted.id != help_record.id:
            return jsonify({'error': 'Another donor is already accepted for this request'}), 409
        if not help_record.donation_id:
            help_record.donation = Donation(
                donor_id=help_record.donor_id,
                hospital_id=help_record.hospital_id,
                units=1,
                status='scheduled',
                scheduled_date=datetime.utcnow(),
            )
    help_record.status = new_status
    db.session.commit()
    return jsonify({'message': f'Help request {new_status}', 'help': help_record.to_dict()}), 200

# ==================== USER ROUTES ====================

@user_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get current user profile"""
    identity = get_jwt_identity()
    user = User.query.get(identity)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify(user.to_dict()), 200

@user_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    identity = get_jwt_identity()
    user = User.query.get(identity)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    if 'email' in data and data['email']:
        if not is_valid_email(data['email']):
            return jsonify({'error': 'Use a valid email address'}), 400
        existing = User.query.filter(User.email == data['email'], User.id != identity).first()
        if existing:
            return jsonify({'error': 'Email already registered'}), 409
        user.email = data['email'].strip()
        
    if 'name' in data and data['name'] and data['name'].strip():
        user.name = data['name'].strip()
    if 'bloodGroup' in data and data['bloodGroup'] in BloodGroup.VALID_GROUPS:
        user.blood_group = data['bloodGroup']
    if 'phone' in data and data['phone']:
        if not is_valid_indian_mobile(data['phone']):
            return jsonify({'error': 'Use a valid Indian mobile number'}), 400
        user.phone = data['phone'].strip()
    if 'location' in data and data['location']:
        user.location = data['location'].strip()
    if 'age' in data and data['age'] is not None:
        user.age = data['age']
    if 'gender' in data and data['gender']:
        user.gender = data['gender']
    
    user.updated_at = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': 'Profile updated successfully',
        'user': user.to_dict()
    }), 200

# ==================== HOSPITAL ROUTES ====================

@hospital_bp.route('', methods=['GET'])
def get_hospitals():
    """Get all verified hospitals"""
    city = request.args.get('city')
    
    query = Hospital.query.filter_by(is_verified=True)
    
    if city:
        query = query.filter(Hospital.city.ilike(f'%{city}%'))
    
    hospitals = query.all()
    return jsonify([h.to_dict() for h in hospitals]), 200

@hospital_bp.route('/<hospital_id>', methods=['GET'])
def get_hospital(hospital_id):
    """Get hospital details"""
    hospital = Hospital.query.get(hospital_id)
    
    if not hospital:
        return jsonify({'error': 'Hospital not found'}), 404
    
    data = hospital.to_dict()
    data['inventory'] = [inv.to_dict() for inv in hospital.inventories]
    data['stats'] = {
        'totalRequests': len(hospital.requests),
        'fulfilledRequests': len([r for r in hospital.requests if r.status == 'fulfilled']),
    }
    
    return jsonify(data), 200

# ==================== ADMIN ROUTES ====================

def admin_required(f):
    @wraps(f)
    @jwt_required()
    def decorated(*args, **kwargs):
        claims = get_jwt()
        if claims.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated

@admin_bp.route('/stats', methods=['GET'])
@admin_required
def get_stats():
    """Get system statistics"""
    total_users = User.query.count()
    total_donations = Donation.query.count()
    total_requests = BloodRequest.query.count()
    total_hospitals = Hospital.query.count()
    fulfilled_requests = BloodRequest.query.filter_by(status='fulfilled').count()
    
    return jsonify({
        'totalUsers': total_users,
        'totalDonations': total_donations,
        'totalRequests': total_requests,
        'fulfilledRequests': fulfilled_requests,
        'totalHospitals': total_hospitals,
        'emergencyRequests': BloodRequest.query.filter_by(is_emergency=True, status='pending').count(),
    }), 200

@admin_bp.route('/users', methods=['GET'])
@admin_required
def admin_get_users():
    """Get all users (admin)"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('perPage', 20, type=int)
    
    pagination = User.query.paginate(page=page, per_page=per_page)
    
    return jsonify({
        'users': [u.to_dict() for u in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200

@admin_bp.route('/users/<user_id>/activate', methods=['POST'])
@admin_required
def activate_user(user_id):
    """Activate/Deactivate user"""
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    user.is_active = data.get('isActive', True)
    user.medical_clearance = data.get('medicalClearance', user.medical_clearance)
    
    db.session.commit()
    
    return jsonify({'message': 'User updated', 'user': user.to_dict()}), 200

@admin_bp.route('/logs', methods=['GET'])
@admin_required
def get_logs():
    """Get admin logs"""
    page = request.args.get('page', 1, type=int)
    
    logs = AdminLog.query.order_by(AdminLog.created_at.desc()).paginate(page=page, per_page=50)
    
    return jsonify({
        'logs': [{
            'id': log.id,
            'adminId': log.admin_id,
            'action': log.action,
            'entityType': log.entity_type,
            'entityId': log.entity_id,
            'createdAt': log.created_at.isoformat(),
        } for log in logs.items],
        'total': logs.total,
    }), 200
