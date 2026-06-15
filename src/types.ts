/**
 * Global Type Definitions for Healthcare Appointment Portal
 */

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface WebAuthnCredential {
  credentialID: string;
  publicKey: string;
  signCount: number;
  deviceName?: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
  avatar?: string;
  specialization?: string; // For doctor role
  experience?: string;     // For doctor role
  consultationFee?: number;// For doctor role
  twoFactorEnabled?: boolean; // Two factor status (Security Requirement)
  webAuthnCredentials?: WebAuthnCredential[];
  abhaId?: string; // ABDM 14-digit ABHA compliance ID
  abhaAddress?: string; // ABDM ABHA Address
  aadhaarNumber?: string; // Aadhaar 12-digit ID
  nmcRegistrationNumber?: string; // National Medical Commission ID
}

export interface DoctorReview {
  id?: string;
  patientName: string;
  rating: number;
  text: string;
  date: string;
  status?: 'pending' | 'approved' | 'rejected'; // For admin moderation
}

export interface DoctorProfile {
  id: string; // matches User.id
  name: string;
  email: string;
  phone: string;
  specialization: string;
  experience: number; // in years
  consultationFee: number;
  availableDays: string[]; // ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  availableSlots: string[]; // ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM']
  rating: number;
  avatar: string;
  availableToday?: boolean;
  onlineConsultation?: boolean;
  reviews?: DoctorReview[];
  totalConsultations?: number;
  subscriptionPlan?: 'free' | 'premium' | 'featured';
  locationCoordinates?: { lat: number; lng: number }; // Nearby Doctors
  clinicAddress?: string;
  verificationStatus?: 'pending' | 'verified' | 'rejected' | 'unverified'; // Admin Verification
  medicalLicenseNumber?: string;
  nmcRegistrationNumber?: string; // National Medical Commission Code RMP
  governmentIdUrl?: string; // Government ID PDF/image KYC
  medicalLicenseUrl?: string; // Medical license document PDF/image KYC
  clinicRegistrationUrl?: string; // Clinic registration documents KYC
  licenseExpiry?: string; // Expiry Tracking
  hospitalHistory?: string; // Experience validation history
  certifications?: string; // Specialized certifications
  clinicImages?: string[]; // Clinic images array
  city?: string; // Multi-city platform
  isVacationMode?: boolean; // Vacation / custom schedules
  weeklyRecurringHours?: { [key: string]: { start: string; end: string } | null }; // Automatic Slot Generation
  distance?: number; // Clinic distance in km (Nearby query)
  travelTimeMinutes?: number; // Estimated travel time (Nearby query)
}

export type AppointmentStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // '09:00 AM'
  status: AppointmentStatus;
  symptoms?: string;
  meetLink?: string; // Google Meet consultation links
  createdAt: string;
  paymentMethod?: 'stripe' | 'razorpay' | 'free';
  paymentStatus?: 'paid' | 'unpaid';
  paymentId?: string;
  amountPaid?: number;
  familyMemberId?: string; // Booked on behalf of family member
  familyMemberName?: string;
  queueNo?: number; // Queue Management
  estimatedWaitMinutes?: number;
}

export interface Medication {
  name: string;
  dosage: string; // e.g. "500mg"
  frequency: string; // e.g. "Once a day" or "Twice a day (After Food)"
  duration: string; // e.g. "5 days"
}

export interface Prescription {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  date: string;
  medications: Medication[];
  notes?: string;
  createdAt: string;
  encryptedDetail?: string; // Encrypted Prescription
}

// Medical Records Vault (EHR Upgraded)
export interface MedicalRecord {
  id: string;
  patientId: string;
  uploadedBy: string; // doctorId or patientId
  recordType: 'Consultation' | 'Prescription' | 'Lab Report' | 'Imaging Scan' | 'Surgery' | 'Vaccination' | 'Allergy' | 'Chronic Disease' | 'Emergency Record' | 'Hospital Admission' | 'Scan/Image' | 'Other';
  title: string;
  fileName?: string;
  fileData?: string; // Base64 content
  uploadDate?: string;
  notes?: string;
  sharedDoctorIds?: string[]; // Shared doctors
  diagnosis?: string;
  attachments?: string[]; // references of document IDs or URLs
  tags?: string[];
  visibility?: 'Full Access' | 'Read Only' | 'Emergency Access' | 'Private';
  doctorId?: string;
  appointmentId?: string;
  createdAt: string;
  updatedAt: string;
}

// Family Members
export interface FamilyMember {
  id: string;
  patentId: string; // Owner user ID
  name: string;
  relationship: 'Spouse' | 'Child' | 'Parent' | 'Sibling' | 'Other';
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup?: string;
}

// Health Metrics Tracking
export interface HealthMetric {
  id: string;
  patientId: string;
  date: string;
  systolicBP: number; // BP systolic
  diastolicBP: number; // BP diastolic
  bloodSugar: number; // mg/dL
  weight: number; // kg
  height: number; // cm
  bmi: number;
}

// Clinical Notes (Doctors Private Notes)
export interface ClinicalNote {
  id: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  observations: string;
  recommendations: string;
  createdAt: string;
}

// Audit Logs
export interface AuditLog {
  id: string;
  userId: string;
  userEmail: string;
  userRole: string;
  action: string; // 'LOGIN', 'LOGOUT', 'APPOINTMENT_CREATE', etc.
  details: string;
  createdAt: string;
}

// Complaints & Complaints
export interface Complaint {
  id: string;
  reporterId: string;
  reporterName: string;
  targetId: string; // e.g. doctor id
  targetName: string;
  reason: string;
  status: 'pending' | 'resolved';
  createdAt: string;
}

// API Response Wrappers
export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    avatar?: string;
    doctorProfile?: DoctorProfile;
    // Two-factor status
    twoFactorEnabled?: boolean;
  };
}

// Medication Reminders
export interface MedicationReminder {
  id: string;
  patientId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  timeOfDay: string; // e.g. "08:00 AM"
  startDate: string;
  endDate: string;
  status: 'active' | 'completed';
  takenCount: number;
  missedCount: number;
  history: { date: string; time: string; action: 'taken' | 'missed' }[];
}

// Vaccinations
export interface VaccinationRecord {
  id: string;
  patientId: string;
  name: string;
  type: 'Childhood' | 'Adult Booster';
  targetAgeOrDate: string;
  dueDate: string;
  status: 'upcoming' | 'completed';
  completedDate?: string;
  notes?: string;
}

// Referrals
export interface ReferralInfo {
  id: string;
  userId: string;
  code: string;
  rewardPoints: number;
  referredUsers: { name: string; email: string; date: string; status: 'registered' | 'consulted' }[];
  commissionBalance?: number; // For doctors
}

// Promo Codes
export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  description: string;
  expiryDate: string;
  isFirstConsultOnly: boolean;
  isActive: boolean;
}

// Corporate Health Plans
export interface CorporatePlan {
  id: string;
  companyName: string;
  planName: string;
  employeeCount: number;
  maxEmployees: number;
  packages: string[];
}

export interface MedicalDocument {
  id: string;
  patientId: string;
  uploadedBy: string;
  recordId?: string;
  title: string;
  category: 'Consultation' | 'Prescription' | 'Lab Report' | 'Imaging Scan' | 'Surgery' | 'Vaccination' | 'Allergy' | 'Chronic Disease' | 'Emergency Record' | 'Hospital Admission' | 'Other';
  fileName: string;
  fileType: string;
  fileData?: string; // Base64 reference
  version: number;
  createdAt: string;
}

export interface VitalSigns {
  id: string;
  patientId: string;
  date: string;
  systolicBP: number;
  diastolicBP: number;
  bloodSugar: number;
  weight: number;
  height: number;
  bmi: number;
  cholesterol: number;
  heartRate: number;
  oxygenSaturation: number;
  recordedBy: string;
  createdAt: string;
}

export interface Allergy {
  id: string;
  patientId: string;
  type: 'Drug' | 'Food' | 'Environment' | 'Other';
  allergen: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  notes?: string;
  createdAt: string;
}

export interface Surgery {
  id: string;
  patientId: string;
  name: string;
  operator: string;
  date: string;
  description: string;
  indications: string;
  createdAt: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
}

export interface EmergencyProfile {
  id: string;
  patientId: string;
  fullName: string;
  bloodGroup: string;
  allergies: string[];
  currentMedications: string[];
  chronicDiseases: string[];
  emergencyContacts: EmergencyContact[];
  insuranceCompany: string;
  insurancePolicyNo: string;
  existingConditions: string[];
  updatedAt: string;
}

export interface EHRMedication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string;
  prescribingDoctor: string;
  status: 'active' | 'completed';
  createdAt: string;
}

export interface AccessControl {
  id: string;
  patientId: string;
  doctorId: string;
  permissionLevel: 'Full Access' | 'Read Only' | 'Emergency Access' | 'Temporary' | 'Appointment-Based';
  grantedAt: string;
  expiresAt?: string;
}

export interface EHRAccessLog {
  id: string;
  userId: string;
  userEmail: string;
  userRole: string;
  action: string;
  details: string;
  ipAddress: string;
  device: string;
  timestamp: string;
}

export interface HospitalAdmission {
  id: string;
  patientId: string;
  reason: string;
  admissionDate: string;
  dischargeDate?: string;
  department: string;
  notes: string;
  createdAt: string;
}

export interface ChronicCondition {
  id: string;
  patientId: string;
  conditionName: string;
  diagnosisDate: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  status: 'active' | 'managed' | 'resolved';
  createdAt: string;
}

export interface AbdmConsentRequest {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  purpose: 'Direct Care' | 'Clinical Research' | 'Public Health' | 'Self Requested' | 'Other';
  hiTypes: ('Discharge Summary' | 'Prescription' | 'OP Consultation' | 'Diagnostic Report' | 'Immunization Record')[];
  dateFrom: string;
  dateTo: string;
  expiryDate: string;
  status: 'pending' | 'approved' | 'denied' | 'expired' | 'revoked';
  consentArtefactId?: string; // Digital signature signature reference
  createdAt: string;
}


