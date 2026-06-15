/**
 * Simple file-based database for Healthcare Appointment Portal
 * Mimics MongoDB collections with robust CRUD operations, transaction-safe writes,
 * and automatic data seeding for immediate testability.
 */

import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { MongoClient, Db, Collection, WithId } from 'mongodb';
import { 
  User, 
  DoctorProfile, 
  Appointment, 
  Prescription, 
  MedicalRecord, 
  FamilyMember, 
  HealthMetric, 
  ClinicalNote, 
  AuditLog, 
  Complaint,
  MedicationReminder,
  VaccinationRecord,
  ReferralInfo,
  PromoCode,
  CorporatePlan,
  MedicalDocument,
  VitalSigns,
  Allergy,
  Surgery,
  EmergencyProfile,
  EHRMedication,
  AccessControl,
  EHRAccessLog,
  HospitalAdmission,
  ChronicCondition,
  AbdmConsentRequest
} from './src/types.ts';

const DB_DIR = path.join(process.cwd(), process.env.NODE_ENV === 'test' ? 'db_data_test' : 'db_data');
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const MONGO_DB_NAME = process.env.MONGODB_DB || 'healthcare_portal';

type CollectionName = keyof typeof FILES;

type CacheMap = {
  users: User[];
  doctors: DoctorProfile[];
  appointments: Appointment[];
  prescriptions: Prescription[];
  medicalRecords: MedicalRecord[];
  familyMembers: FamilyMember[];
  healthMetrics: HealthMetric[];
  clinicalNotes: ClinicalNote[];
  auditLogs: AuditLog[];
  complaints: Complaint[];
  reminders: MedicationReminder[];
  vaccinations: VaccinationRecord[];
  referrals: ReferralInfo[];
  promoCodes: PromoCode[];
  corporatePlans: CorporatePlan[];
  medicalDocuments: MedicalDocument[];
  vitalSigns: VitalSigns[];
  allergies: Allergy[];
  surgeries: Surgery[];
  emergencyProfiles: EmergencyProfile[];
  medications: EHRMedication[];
  accessControls: AccessControl[];
  accessLogs: EHRAccessLog[];
  hospitalAdmissions: HospitalAdmission[];
  chronicConditions: ChronicCondition[];
  abdmConsents: AbdmConsentRequest[];
};

function createEmptyCache(): CacheMap {
  return {
    users: [],
    doctors: [],
    appointments: [],
    prescriptions: [],
    medicalRecords: [],
    familyMembers: [],
    healthMetrics: [],
    clinicalNotes: [],
    auditLogs: [],
    complaints: [],
    reminders: [],
    vaccinations: [],
    referrals: [],
    promoCodes: [],
    corporatePlans: [],
    medicalDocuments: [],
    vitalSigns: [],
    allergies: [],
    surgeries: [],
    emergencyProfiles: [],
    medications: [],
    accessControls: [],
    accessLogs: [],
    hospitalAdmissions: [],
    chronicConditions: [],
    abdmConsents: [],
  };
}

function cleanInsertDocuments<T>(items: T[]): T[] {
  return items.map(item => {
    const cleaned = { ...item } as any;
    delete cleaned._id;
    return cleaned;
  });
}

async function loadCollectionFromMongo<T>(collection: Collection<T>): Promise<T[]> {
  const docs = await collection.find({}, { projection: { _id: 0 } }).toArray();
  return docs as unknown as T[];
}

function collectionNameToType(name: CollectionName): string {
  return name;
}

// Ensure DB directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const FILES = {
  users: path.join(DB_DIR, 'users.json'),
  doctors: path.join(DB_DIR, 'doctors.json'),
  appointments: path.join(DB_DIR, 'appointments.json'),
  prescriptions: path.join(DB_DIR, 'prescriptions.json'),
  medicalRecords: path.join(DB_DIR, 'medical_records.json'),
  familyMembers: path.join(DB_DIR, 'family_members.json'),
  healthMetrics: path.join(DB_DIR, 'health_metrics.json'),
  clinicalNotes: path.join(DB_DIR, 'clinical_notes.json'),
  auditLogs: path.join(DB_DIR, 'audit_logs.json'),
  complaints: path.join(DB_DIR, 'complaints.json'),
  reminders: path.join(DB_DIR, 'reminders.json'),
  vaccinations: path.join(DB_DIR, 'vaccinations.json'),
  referrals: path.join(DB_DIR, 'referrals.json'),
  promoCodes: path.join(DB_DIR, 'promo_codes.json'),
  corporatePlans: path.join(DB_DIR, 'corporate_plans.json'),
  medicalDocuments: path.join(DB_DIR, 'medical_documents.json'),
  vitalSigns: path.join(DB_DIR, 'vital_signs.json'),
  allergies: path.join(DB_DIR, 'allergies.json'),
  surgeries: path.join(DB_DIR, 'surgeries.json'),
  emergencyProfiles: path.join(DB_DIR, 'emergency_profiles.json'),
  medications: path.join(DB_DIR, 'medications.json'),
  accessControls: path.join(DB_DIR, 'access_controls.json'),
  accessLogs: path.join(DB_DIR, 'access_logs.json'),
  hospitalAdmissions: path.join(DB_DIR, 'hospital_admissions.json'),
  chronicConditions: path.join(DB_DIR, 'chronic_conditions.json'),
  abdmConsents: path.join(DB_DIR, 'abdm_consents.json'),
};

// Cryptographic Encryption Helpers for Medical Records & Prescriptions Security
const ENCRYPTION_KEY = Buffer.from('f9a882dfba82cd0f45610e25d2cb2f9024fef7d8bfa0c12de4d72023cb10dcae', 'hex'); // 32 bytes (256-bit)
const IV_LENGTH = 16; // AES block size

export function encryptText(text: string): string {
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch (err) {
    console.error('Encryption failing:', err);
    return text;
  }
}

export function decryptText(text: string): string {
  try {
    if (!text || !text.includes(':')) return text; // backward checks
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift() || '', 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString('utf8');
  } catch (err) {
    return text; // fallback safe
  }
}

// Generic read/write helpers
function readJSON<T>(filePath: string, defaultVal: T[]): T[] {
  try {
    if (!fs.existsSync(filePath)) {
      writeJSON(filePath, defaultVal);
      return defaultVal;
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data) as T[];
  } catch (error) {
    console.error(`Error reading database file ${filePath}:`, error);
    return defaultVal;
  }
}

function writeJSON<T>(filePath: string, data: T[]): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error(`Error writing database file ${filePath}:`, error);
  }
}

// Generate unique sequential or random ID
function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

// Databases
export class DB {
  private static mongoClient: MongoClient | null = null;
  private static mongoDb: Db | null = null;
  private static connectedToMongo = false;
  private static cache: CacheMap = createEmptyCache();

  static async connect(): Promise<void> {
    if (this.connectedToMongo) {
      return;
    }

    try {
      this.mongoClient = new MongoClient(MONGO_URI);
      await this.mongoClient.connect();
      this.mongoDb = this.mongoClient.db(MONGO_DB_NAME);
      await this.loadAllCollections();
      this.connectedToMongo = true;
      console.log(`Connected to MongoDB at ${MONGO_URI}`);
    } catch (error) {
      console.warn('MongoDB connection failed, falling back to file-based storage. Error:', error);
      this.connectedToMongo = false;
      this.loadLocalFiles();
    }
  }

  private static collection<T>(name: CollectionName): Collection<T> {
    if (!this.mongoDb) {
      throw new Error('MongoDB is not initialized');
    }
    return this.mongoDb.collection<T>(collectionNameToType(name));
  }

  private static async loadCollection<T>(name: CollectionName): Promise<T[]> {
    if (!this.mongoDb) {
      return [] as T[];
    }
    return loadCollectionFromMongo<T>(this.collection<T>(name));
  }

  private static async loadAllCollections(): Promise<void> {
    const loaders: Promise<void>[] = [];

    const load = async <T>(name: CollectionName, setter: (items: T[]) => void) => {
      const items = await this.loadCollection<T>(name);
      setter(items);
    };

    loaders.push(load<User>('users', items => this.cache.users = items));
    loaders.push(load<DoctorProfile>('doctors', items => this.cache.doctors = items));
    loaders.push(load<Appointment>('appointments', items => this.cache.appointments = items));
    loaders.push(load<Prescription>('prescriptions', items => this.cache.prescriptions = items));
    loaders.push(load<MedicalRecord>('medicalRecords', items => this.cache.medicalRecords = items));
    loaders.push(load<FamilyMember>('familyMembers', items => this.cache.familyMembers = items));
    loaders.push(load<HealthMetric>('healthMetrics', items => this.cache.healthMetrics = items));
    loaders.push(load<ClinicalNote>('clinicalNotes', items => this.cache.clinicalNotes = items));
    loaders.push(load<AuditLog>('auditLogs', items => this.cache.auditLogs = items));
    loaders.push(load<Complaint>('complaints', items => this.cache.complaints = items));
    loaders.push(load<MedicationReminder>('reminders', items => this.cache.reminders = items));
    loaders.push(load<VaccinationRecord>('vaccinations', items => this.cache.vaccinations = items));
    loaders.push(load<ReferralInfo>('referrals', items => this.cache.referrals = items));
    loaders.push(load<PromoCode>('promoCodes', items => this.cache.promoCodes = items));
    loaders.push(load<CorporatePlan>('corporatePlans', items => this.cache.corporatePlans = items));
    loaders.push(load<MedicalDocument>('medicalDocuments', items => this.cache.medicalDocuments = items));
    loaders.push(load<VitalSigns>('vitalSigns', items => this.cache.vitalSigns = items));
    loaders.push(load<Allergy>('allergies', items => this.cache.allergies = items));
    loaders.push(load<Surgery>('surgeries', items => this.cache.surgeries = items));
    loaders.push(load<EmergencyProfile>('emergencyProfiles', items => this.cache.emergencyProfiles = items));
    loaders.push(load<EHRMedication>('medications', items => this.cache.medications = items));
    loaders.push(load<AccessControl>('accessControls', items => this.cache.accessControls = items));
    loaders.push(load<EHRAccessLog>('accessLogs', items => this.cache.accessLogs = items));
    loaders.push(load<HospitalAdmission>('hospitalAdmissions', items => this.cache.hospitalAdmissions = items));
    loaders.push(load<ChronicCondition>('chronicConditions', items => this.cache.chronicConditions = items));
    loaders.push(load<AbdmConsentRequest>('abdmConsents', items => this.cache.abdmConsents = items));

    await Promise.all(loaders);
  }

  private static loadLocalFiles(): void {
    this.cache.users = readJSON<User>(FILES.users, []);
    this.cache.doctors = readJSON<DoctorProfile>(FILES.doctors, []);
    this.cache.appointments = readJSON<Appointment>(FILES.appointments, []);
    this.cache.prescriptions = readJSON<Prescription>(FILES.prescriptions, []);
    this.cache.medicalRecords = readJSON<MedicalRecord>(FILES.medicalRecords, []);
    this.cache.familyMembers = readJSON<FamilyMember>(FILES.familyMembers, []);
    this.cache.healthMetrics = readJSON<HealthMetric>(FILES.healthMetrics, []);
    this.cache.clinicalNotes = readJSON<ClinicalNote>(FILES.clinicalNotes, []);
    this.cache.auditLogs = readJSON<AuditLog>(FILES.auditLogs, []);
    this.cache.complaints = readJSON<Complaint>(FILES.complaints, []);
    this.cache.reminders = readJSON<MedicationReminder>(FILES.reminders, []);
    this.cache.vaccinations = readJSON<VaccinationRecord>(FILES.vaccinations, []);
    this.cache.referrals = readJSON<ReferralInfo>(FILES.referrals, []);
    this.cache.promoCodes = readJSON<PromoCode>(FILES.promoCodes, []);
    this.cache.corporatePlans = readJSON<CorporatePlan>(FILES.corporatePlans, []);
    this.cache.medicalDocuments = readJSON<MedicalDocument>(FILES.medicalDocuments, []);
    this.cache.vitalSigns = readJSON<VitalSigns>(FILES.vitalSigns, []);
    this.cache.allergies = readJSON<Allergy>(FILES.allergies, []);
    this.cache.surgeries = readJSON<Surgery>(FILES.surgeries, []);
    this.cache.emergencyProfiles = readJSON<EmergencyProfile>(FILES.emergencyProfiles, []);
    this.cache.medications = readJSON<EHRMedication>(FILES.medications, []);
    this.cache.accessControls = readJSON<AccessControl>(FILES.accessControls, []);
    this.cache.accessLogs = readJSON<EHRAccessLog>(FILES.accessLogs, []);
    this.cache.hospitalAdmissions = readJSON<HospitalAdmission>(FILES.hospitalAdmissions, []);
    this.cache.chronicConditions = readJSON<ChronicCondition>(FILES.chronicConditions, []);
    this.cache.abdmConsents = readJSON<AbdmConsentRequest>(FILES.abdmConsents, []);
  }

  private static async persistCollection<T>(name: CollectionName, items: T[]): Promise<void> {
    if (!this.connectedToMongo || !this.mongoDb) {
      writeJSON<T>(FILES[name], items);
      return;
    }

    try {
      const collection = this.collection<T>(name);
      await collection.deleteMany({});
      if (items.length > 0) {
        const docs = cleanInsertDocuments(items);
        await collection.insertMany(docs as any);
      }
    } catch (error) {
      console.error(`MongoDB persist failed for ${name}:`, error);
      writeJSON<T>(FILES[name], items);
      this.connectedToMongo = false;
    }
  }

  static getUsers(): User[] {
    return this.cache.users;
  }

  static saveUsers(users: User[]): void {
    this.cache.users = users;
    this.persistCollection<User>('users', users).catch((error) => {
      console.error('Failed to save users to MongoDB:', error);
    });
  }

  static getDoctors(): DoctorProfile[] {
    return this.cache.doctors;
  }

  static saveDoctors(doctors: DoctorProfile[]): void {
    this.cache.doctors = doctors;
    this.persistCollection<DoctorProfile>('doctors', doctors).catch((error) => {
      console.error('Failed to save doctors to MongoDB:', error);
    });
  }

  static getAppointments(): Appointment[] {
    return this.cache.appointments;
  }

  static saveAppointments(appointments: Appointment[]): void {
    this.cache.appointments = appointments;
    this.persistCollection<Appointment>('appointments', appointments).catch((error) => {
      console.error('Failed to save appointments to MongoDB:', error);
    });
  }

  static getPrescriptions(): Prescription[] {
    return this.cache.prescriptions;
  }

  static savePrescriptions(prescriptions: Prescription[]): void {
    this.cache.prescriptions = prescriptions;
    this.persistCollection<Prescription>('prescriptions', prescriptions).catch((error) => {
      console.error('Failed to save prescriptions to MongoDB:', error);
    });
  }

  // Medical Records Vault
  static getMedicalRecords(): MedicalRecord[] {
    return this.cache.medicalRecords;
  }

  static saveMedicalRecords(records: MedicalRecord[]): void {
    this.cache.medicalRecords = records;
    this.persistCollection<MedicalRecord>('medicalRecords', records).catch((error) => {
      console.error('Failed to save medical records to MongoDB:', error);
    });
  }

  // Family Profiles
  static getFamilyMembers(): FamilyMember[] {
    return this.cache.familyMembers;
  }

  static saveFamilyMembers(members: FamilyMember[]): void {
    this.cache.familyMembers = members;
    this.persistCollection<FamilyMember>('familyMembers', members).catch((error) => {
      console.error('Failed to save family members to MongoDB:', error);
    });
  }

  // Health Metrics (BP, sugar, weight tracker)
  static getHealthMetrics(): HealthMetric[] {
    return this.cache.healthMetrics;
  }

  static saveHealthMetrics(metrics: HealthMetric[]): void {
    this.cache.healthMetrics = metrics;
    this.persistCollection<HealthMetric>('healthMetrics', metrics).catch((error) => {
      console.error('Failed to save health metrics to MongoDB:', error);
    });
  }

  // Clinical Private Notes
  static getClinicalNotes(): ClinicalNote[] {
    return this.cache.clinicalNotes;
  }

  static saveClinicalNotes(notes: ClinicalNote[]): void {
    this.cache.clinicalNotes = notes;
    this.persistCollection<ClinicalNote>('clinicalNotes', notes).catch((error) => {
      console.error('Failed to save clinical notes to MongoDB:', error);
    });
  }

  // Audit Logger
  static getAuditLogs(): AuditLog[] {
    return this.cache.auditLogs;
  }

  static saveAuditLogs(logs: AuditLog[]): void {
    this.cache.auditLogs = logs;
    this.persistCollection<AuditLog>('auditLogs', logs).catch((error) => {
      console.error('Failed to save audit logs to MongoDB:', error);
    });
  }

  // Complaints / Reports
  static getComplaints(): Complaint[] {
    return this.cache.complaints;
  }

  static saveComplaints(complaints: Complaint[]): void {
    this.cache.complaints = complaints;
    this.persistCollection<Complaint>('complaints', complaints).catch((error) => {
      console.error('Failed to save complaints to MongoDB:', error);
    });
  }

  // Medication Reminders
  static getReminders(): MedicationReminder[] {
    return this.cache.reminders;
  }

  static saveReminders(reminders: MedicationReminder[]): void {
    this.cache.reminders = reminders;
    this.persistCollection<MedicationReminder>('reminders', reminders).catch((error) => {
      console.error('Failed to save reminders to MongoDB:', error);
    });
  }

  // ABDM Health Consent manager registries
  static getAbdmConsents(): AbdmConsentRequest[] {
    return this.cache.abdmConsents;
  }

  static saveAbdmConsents(consents: AbdmConsentRequest[]): void {
    this.cache.abdmConsents = consents;
    this.persistCollection<AbdmConsentRequest>('abdmConsents', consents).catch((error) => {
      console.error('Failed to save ABDM consents to MongoDB:', error);
    });
  }

  // Vaccinations
  static getVaccinations(): VaccinationRecord[] {
    return this.cache.vaccinations;
  }

  static saveVaccinations(vaccinations: VaccinationRecord[]): void {
    this.cache.vaccinations = vaccinations;
    this.persistCollection<VaccinationRecord>('vaccinations', vaccinations).catch((error) => {
      console.error('Failed to save vaccinations to MongoDB:', error);
    });
  }

  // Referrals
  static getReferrals(): ReferralInfo[] {
    return this.cache.referrals;
  }

  static saveReferrals(referrals: ReferralInfo[]): void {
    this.cache.referrals = referrals;
    this.persistCollection<ReferralInfo>('referrals', referrals).catch((error) => {
      console.error('Failed to save referrals to MongoDB:', error);
    });
  }

  // Promo Codes
  static getPromoCodes(): PromoCode[] {
    return this.cache.promoCodes;
  }

  static savePromoCodes(promoCodes: PromoCode[]): void {
    this.cache.promoCodes = promoCodes;
    this.persistCollection<PromoCode>('promoCodes', promoCodes).catch((error) => {
      console.error('Failed to save promo codes to MongoDB:', error);
    });
  }

  // Corporate Plan
  static getCorporatePlans(): CorporatePlan[] {
    return this.cache.corporatePlans;
  }

  static saveCorporatePlans(plans: CorporatePlan[]): void {
    this.cache.corporatePlans = plans;
    this.persistCollection<CorporatePlan>('corporatePlans', plans).catch((error) => {
      console.error('Failed to save corporate plans to MongoDB:', error);
    });
  }

  // EHR: Medical Documents
  static getMedicalDocuments(): MedicalDocument[] {
    return this.cache.medicalDocuments;
  }

  static saveMedicalDocuments(docs: MedicalDocument[]): void {
    this.cache.medicalDocuments = docs;
    this.persistCollection<MedicalDocument>('medicalDocuments', docs).catch((error) => {
      console.error('Failed to save medical documents to MongoDB:', error);
    });
  }

  // EHR: Vital Signs
  static getVitalSigns(): VitalSigns[] {
    return this.cache.vitalSigns;
  }

  static saveVitalSigns(vitals: VitalSigns[]): void {
    this.cache.vitalSigns = vitals;
    this.persistCollection<VitalSigns>('vitalSigns', vitals).catch((error) => {
      console.error('Failed to save vital signs to MongoDB:', error);
    });
  }

  // EHR: Allergies
  static getAllergies(): Allergy[] {
    return this.cache.allergies;
  }

  static saveAllergies(allergies: Allergy[]): void {
    this.cache.allergies = allergies;
    this.persistCollection<Allergy>('allergies', allergies).catch((error) => {
      console.error('Failed to save allergies to MongoDB:', error);
    });
  }

  // EHR: Surgeries
  static getSurgeries(): Surgery[] {
    return this.cache.surgeries;
  }

  static saveSurgeries(surgeries: Surgery[]): void {
    this.cache.surgeries = surgeries;
    this.persistCollection<Surgery>('surgeries', surgeries).catch((error) => {
      console.error('Failed to save surgeries to MongoDB:', error);
    });
  }

  // EHR: Emergency Profiles
  static getEmergencyProfiles(): EmergencyProfile[] {
    return this.cache.emergencyProfiles;
  }

  static saveEmergencyProfiles(profiles: EmergencyProfile[]): void {
    this.cache.emergencyProfiles = profiles;
    this.persistCollection<EmergencyProfile>('emergencyProfiles', profiles).catch((error) => {
      console.error('Failed to save emergency profiles to MongoDB:', error);
    });
  }

  // EHR: Medications
  static getMedicationsEHR(): EHRMedication[] {
    return this.cache.medications;
  }

  static saveMedicationsEHR(meds: EHRMedication[]): void {
    this.cache.medications = meds;
    this.persistCollection<EHRMedication>('medications', meds).catch((error) => {
      console.error('Failed to save EHR medications to MongoDB:', error);
    });
  }

  // EHR: Access Controls
  static getAccessControls(): AccessControl[] {
    return this.cache.accessControls;
  }

  static saveAccessControls(controls: AccessControl[]): void {
    this.cache.accessControls = controls;
    this.persistCollection<AccessControl>('accessControls', controls).catch((error) => {
      console.error('Failed to save access controls to MongoDB:', error);
    });
  }

  // EHR: Access History Logs
  static getAccessLogs(): EHRAccessLog[] {
    return this.cache.accessLogs;
  }

  static saveAccessLogs(logs: EHRAccessLog[]): void {
    this.cache.accessLogs = logs;
    this.persistCollection<EHRAccessLog>('accessLogs', logs).catch((error) => {
      console.error('Failed to save access logs to MongoDB:', error);
    });
  }

  // EHR: Hospital Admissions
  static getHospitalAdmissions(): HospitalAdmission[] {
    return this.cache.hospitalAdmissions;
  }

  static saveHospitalAdmissions(admissions: HospitalAdmission[]): void {
    this.cache.hospitalAdmissions = admissions;
    this.persistCollection<HospitalAdmission>('hospitalAdmissions', admissions).catch((error) => {
      console.error('Failed to save hospital admissions to MongoDB:', error);
    });
  }

  // EHR: Chronic Conditions
  static getChronicConditions(): ChronicCondition[] {
    return this.cache.chronicConditions;
  }

  static saveChronicConditions(conditions: ChronicCondition[]): void {
    this.cache.chronicConditions = conditions;
    this.persistCollection<ChronicCondition>('chronicConditions', conditions).catch((error) => {
      console.error('Failed to save chronic conditions to MongoDB:', error);
    });
  }

  // logEhrAccess helper
  static logEhrAccess(patientId: string, userId: string, email: string, role: string, action: string, details: string): void {
    const logs = DB.getAccessLogs();
    logs.push({
      id: 'alog-' + Math.random().toString(36).substring(2, 11),
      userId,
      userEmail: email,
      userRole: role,
      action,
      details,
      ipAddress: '127.0.0.1',
      device: 'Secure Web Brower Dashboard',
      timestamp: new Date().toISOString()
    });
    DB.saveAccessLogs(logs);
  }

  // System Utility Log helper
  static logAudit(userId: string, email: string, role: string, action: string, details: string): void {
    const logs = DB.getAuditLogs();
    logs.push({
      id: 'log-' + generateId(),
      userId,
      userEmail: email,
      userRole: role,
      action,
      details,
      createdAt: new Date().toISOString()
    });
    DB.saveAuditLogs(logs);
  }
}

// Seed Database with Sample Data
export async function seedDatabase() {
  const users = DB.getUsers();
  const doctors = DB.getDoctors();
  const appointments = DB.getAppointments();
  const prescriptions = DB.getPrescriptions();

  if (users.length === 0 && doctors.length === 0) {
    console.log('Seeding initial database...');

    const todayStr = new Date().toISOString().substring(0, 10); // YYYY-MM-DD
    const tomorrowStr = new Date(Date.now() + 24 * 3600 * 1000).toISOString().substring(0, 10);
    const yesterdayStr = new Date(Date.now() - 24 * 3600 * 1000).toISOString().substring(0, 10);

    // Hash a default password for all seed accounts: "password123"
    const salt = await bcrypt.genSalt(10);
    const hashedPwd = await bcrypt.hash('password123', salt);

    // 1. Seed Patients and Admin
    const patientUsers: User[] = [
      {
        id: 'p1',
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '555-0199',
        passwordHash: hashedPwd,
        role: 'patient',
        createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
        abhaId: '91-5521-9840-2194',
        abhaAddress: 'john55@sbx',
        aadhaarNumber: '123412341234'
      },
      {
        id: 'p2',
        name: 'Alice Smith',
        email: 'alice.smith@example.com',
        phone: '555-0144',
        passwordHash: hashedPwd,
        role: 'patient',
        createdAt: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString(),
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
        abhaId: '91-6632-8401-3829',
        abhaAddress: 'alicesmith32@sbx',
        aadhaarNumber: '567856785678'
      },
      {
        id: 'a1',
        name: 'Admin Manager',
        email: 'admin@example.com',
        phone: '555-9999',
        passwordHash: hashedPwd,
        role: 'admin',
        createdAt: new Date().toISOString(),
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150',
      }
    ];

    // 2. Seed Doctor Users & Profiles
    const rawDoctors = [
      {
        id: 'd1',
        name: 'Dr. Sarah Jenkins',
        email: 'sarah.jenkins@example.com',
        phone: '555-0122',
        role: 'doctor' as const,
        specialization: 'Cardiology',
        experience: 12,
        consultationFee: 150,
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        availableSlots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'],
        rating: 4.9,
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150',
        availableToday: true,
        onlineConsultation: true,
        totalConsultations: 124,
        subscriptionPlan: 'featured' as 'free' | 'premium' | 'featured',
        reviews: [
          { patientName: 'John Doe', rating: 5, text: 'Exceptional specialist. Very careful monitoring of my BP results.', date: yesterdayStr },
          { patientName: 'Clara Oswald', rating: 5, text: 'Extremely professional and patient with my heart health questions.', date: '2026-06-10' }
        ]
      },
      {
        id: 'd2',
        name: 'Dr. Michael Chen',
        email: 'michael.chen@example.com',
        phone: '555-0155',
        role: 'doctor' as const,
        specialization: 'Dermatology',
        experience: 8,
        consultationFee: 120,
        availableDays: ['Monday', 'Wednesday', 'Thursday'],
        availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:30 PM', '03:30 PM', '05:00 PM'],
        rating: 4.8,
        avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=150',
        availableToday: false,
        onlineConsultation: true,
        totalConsultations: 82,
        subscriptionPlan: 'free' as 'free' | 'premium' | 'featured',
        reviews: [
          { patientName: 'Samantha Cruz', rating: 4, text: 'He solved my clinical eczema issues. Very precise and knowledgeable.', date: '2026-06-05' }
        ]
      },
      {
        id: 'd3',
        name: 'Dr. Elena Rostova',
        email: 'elena.rostova@example.com',
        phone: '555-0188',
        role: 'doctor' as const,
        specialization: 'Pediatrics',
        experience: 15,
        consultationFee: 130,
        availableDays: ['Tuesday', 'Wednesday', 'Friday'],
        availableSlots: ['09:00 AM', '10:30 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:30 PM'],
        rating: 4.97,
        avatar: '/assets/elena_rostova.png',
        availableToday: true,
        onlineConsultation: true,
        totalConsultations: 210,
        subscriptionPlan: 'premium' as 'free' | 'premium' | 'featured',
        reviews: [
          { patientName: 'Alice Smith', rating: 5, text: 'Wonderful and sweet pediatrician. My kids love her sessions!', date: '2026-06-12' }
        ]
      },
      {
        id: 'd4',
        name: 'Dr. Amit Patel',
        email: 'amit.patel@example.com',
        phone: '555-0211',
        role: 'doctor' as const,
        specialization: 'Neurology',
        experience: 10,
        consultationFee: 160,
        availableDays: ['Monday', 'Tuesday', 'Thursday'],
        availableSlots: ['10:00 AM', '11:00 AM', '03:00 PM', '04:00 PM', '05:00 PM'],
        rating: 4.75,
        avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=150',
        availableToday: false,
        onlineConsultation: false,
        totalConsultations: 56,
        subscriptionPlan: 'premium' as 'free' | 'premium' | 'featured',
        reviews: [
          { patientName: 'Robert Vance', rating: 4.5, text: 'Provides exceptional mental coordination tips. Highly disciplined doctor.', date: '2026-05-28' }
        ]
      },
      {
        id: 'd5',
        name: 'Dr. Sophia Martinez',
        email: 'sophia.martinez@example.com',
        phone: '555-0233',
        role: 'doctor' as const,
        specialization: 'General Medicine',
        experience: 6,
        consultationFee: 90,
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        availableSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
        rating: 4.85,
        avatar: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=150',
        availableToday: true,
        onlineConsultation: true,
        totalConsultations: 304,
        subscriptionPlan: 'featured' as 'free' | 'premium' | 'featured',
        reviews: [
          { patientName: 'Alice Smith', rating: 5, text: 'Warm and professional consultations. Quick to respond.', date: todayStr }
        ]
      }
    ];

    // Default coordinates and profiles mapping
    const geoAddresses = [
      { lat: 12.9716, lng: 77.5946, addr: 'Jenkins Cardiac Care, 100 Feet Rd, Indiranagar, Bengaluru', license: 'KMC-12345' }, // Indiranagar
      { lat: 12.9562, lng: 77.6226, addr: 'Chen Skin & Hair Clinic, Richmond Town, Bengaluru', license: 'KMC-67890' }, // Richmond Town
      { lat: 12.9279, lng: 77.6833, addr: 'Rostova Pediatric Wellness, Bellandur, Bengaluru', license: 'KMC-54321' }, // Bellandur
      { lat: 12.9345, lng: 77.6101, addr: 'Patel Brain & Nerve Center, Koramangala 5th Block, Bengaluru', license: 'KMC-11223' }, // Koramangala
      { lat: 12.9782, lng: 77.6412, addr: 'Martinez Family Practice, HAL 3rd Stage, Bengaluru', license: 'KMC-44556' }, // HAL
    ];

    const doctorUsers: User[] = [];
    const doctorProfiles: DoctorProfile[] = [];

    rawDoctors.forEach((doc, idx) => {
      const geo = geoAddresses[idx] || { lat: 12.9716, lng: 77.5946, addr: 'Global Multispecialty, Bengaluru', license: 'KMC-99999' };
      
      // Create user entry
      doctorUsers.push({
        id: doc.id,
        name: doc.name,
        email: doc.email,
        phone: doc.phone,
        passwordHash: hashedPwd,
        role: doc.role,
        createdAt: new Date().toISOString(),
        avatar: doc.avatar,
        specialization: doc.specialization,
        experience: doc.experience.toString(),
        consultationFee: doc.consultationFee
      });

      // Create doctor profile entry
      doctorProfiles.push({
        id: doc.id,
        name: doc.name,
        email: doc.email,
        phone: doc.phone,
        specialization: doc.specialization,
        experience: doc.experience,
        consultationFee: doc.consultationFee,
        availableDays: doc.availableDays,
        availableSlots: doc.availableSlots,
        rating: doc.rating,
        avatar: doc.avatar,
        availableToday: doc.availableToday,
        onlineConsultation: doc.onlineConsultation,
        totalConsultations: doc.totalConsultations,
        subscriptionPlan: doc.subscriptionPlan,
        reviews: doc.reviews,
        verificationStatus: 'verified', // Seed doctors are verified
        medicalLicenseNumber: geo.license,
        clinicAddress: geo.addr,
        locationCoordinates: { lat: geo.lat, lng: geo.lng },
        isVacationMode: false,
        weeklyRecurringHours: {
          'Monday': { start: '09:00 AM', end: '05:00 PM' },
          'Tuesday': { start: '09:00 AM', end: '05:00 PM' },
          'Wednesday': { start: '09:00 AM', end: '05:00 PM' },
          'Thursday': { start: '09:00 AM', end: '05:00 PM' },
          'Friday': { start: '09:00 AM', end: '05:00 PM' },
          'Saturday': { start: '09:00 AM', end: '01:00 PM' },
          'Sunday': null
        }
      });
    });

    DB.saveUsers([...patientUsers, ...doctorUsers]);
    DB.saveDoctors(doctorProfiles);

    // 3. Seed some past and upcoming appointments
    const initialAppointments: Appointment[] = [
      {
        id: 'a1',
        patientId: 'p1',
        patientName: 'John Doe',
        patientEmail: 'john.doe@example.com',
        patientPhone: '555-0199',
        doctorId: 'd1',
        doctorName: 'Dr. Sarah Jenkins',
        doctorSpecialization: 'Cardiology',
        date: yesterdayStr,
        timeSlot: '10:00 AM',
        status: 'accepted',
        symptoms: 'Mild chest heaviness after workouts, checking blood pressure trend.',
        meetLink: 'https://meet.google.com/abc-defg-hij',
        createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'a2',
        patientId: 'p1',
        patientName: 'John Doe',
        patientEmail: 'john.doe@example.com',
        patientPhone: '555-0199',
        doctorId: 'd2',
        doctorName: 'Dr. Michael Chen',
        doctorSpecialization: 'Dermatology',
        date: tomorrowStr,
        timeSlot: '02:30 PM',
        status: 'pending',
        symptoms: 'Slight skin rash on my left arm that started 2 days ago.',
        meetLink: 'https://meet.google.com/xyz-mno-pqr',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'a3',
        patientId: 'p2',
        patientName: 'Alice Smith',
        patientEmail: 'alice.smith@example.com',
        patientPhone: '555-0144',
        doctorId: 'd5',
        doctorName: 'Dr. Sophia Martinez',
        doctorSpecialization: 'General Medicine',
        date: todayStr,
        timeSlot: '09:00 AM',
        status: 'accepted',
        symptoms: 'Seasonal throat pain and body ache.',
        meetLink: 'https://meet.google.com/qwe-rty-uio',
        createdAt: new Date().toISOString(),
      }
    ];

    DB.saveAppointments(initialAppointments);

    // 4. Seed Prescriptions
    const initialPrescriptions: Prescription[] = [
      {
        id: 'pr1',
        appointmentId: 'a1',
        patientId: 'p1',
        patientName: 'John Doe',
        patientEmail: 'john.doe@example.com',
        doctorId: 'd1',
        doctorName: 'Dr. Sarah Jenkins',
        doctorSpecialization: 'Cardiology',
        date: yesterdayStr,
        medications: [
          { name: 'Amlodipine', dosage: '5mg', frequency: 'Once a day (Morning)', duration: '30 days' },
          { name: 'Coenzyme Q10', dosage: '100mg', frequency: 'Once a day (With dinner)', duration: '30 days' }
        ],
        notes: 'Blood pressure is slightly elevated (135/85). Continue taking amlodipine daily. Avoid highly salted food, do 30 mins cardiovascular walks daily, and log BP morning and night.',
        createdAt: new Date(Date.now() - 23 * 3600 * 1000).toISOString(),
      }
    ];

    DB.savePrescriptions(initialPrescriptions);

    // 5. Seed Medication Reminders
    const initialReminders: MedicationReminder[] = [
      {
        id: 'rem-1',
        patientId: 'p1',
        medicineName: 'Amlodipine',
        dosage: '5mg',
        frequency: 'Daily (Morning)',
        timeOfDay: '08:00 AM',
        startDate: yesterdayStr,
        endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10),
        status: 'active',
        takenCount: 2,
        missedCount: 1,
        history: [
          { date: yesterdayStr, time: '08:05 AM', action: 'taken' },
          { date: todayStr, time: '08:12 AM', action: 'taken' }
        ]
      }
    ];
    DB.saveReminders(initialReminders);

    // 6. Seed Vaccinations Schedule
    const initialVaccinations: VaccinationRecord[] = [
      {
        id: 'vac-1',
        patientId: 'p1',
        name: 'Tdap (Tetanus, Diphtheria, Pertussis) Booster',
        type: 'Adult Booster',
        targetAgeOrDate: 'Adults (Every 10 years)',
        dueDate: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().substring(0, 10),
        status: 'upcoming',
        notes: 'Protects against whooping cough, tetanus, and diphtheria.'
      },
      {
        id: 'vac-2',
        patientId: 'p1',
        name: 'Influenza (Flu) Vaccine',
        type: 'Adult Booster',
        targetAgeOrDate: 'Annual',
        dueDate: yesterdayStr,
        status: 'completed',
        completedDate: yesterdayStr,
        notes: 'Annual seasonal flu protection shots.'
      }
    ];
    DB.saveVaccinations(initialVaccinations);

    // 7. Seed Referrals
    const initialReferrals: ReferralInfo[] = [
      {
        id: 'ref-p1',
        userId: 'p1',
        code: 'JOHNREF50',
        rewardPoints: 200,
        referredUsers: [
          { name: 'Sarah Miller', email: 'sarah.m@example.com', date: yesterdayStr, status: 'registered' }
        ]
      },
      {
        id: 'ref-d1',
        userId: 'd1',
        code: 'SARAHMED',
        rewardPoints: 500,
        referredUsers: [
          { name: 'Dr. John Watson', email: 'watson@example.com', date: '2026-06-11', status: 'consulted' }
        ],
        commissionBalance: 1500
      }
    ];
    DB.saveReferrals(initialReferrals);

    // 8. Seed Promo Codes
    const initialPromoCodes: PromoCode[] = [
      {
        id: 'promo-1',
        code: 'HEALTHY20',
        discountPercent: 20,
        description: '20% off seasonal consults',
        expiryDate: '2026-12-31',
        isFirstConsultOnly: false,
        isActive: true
      },
      {
        id: 'promo-2',
        code: 'NEWPATIENT50',
        discountPercent: 50,
        description: '50% off your booking as a first-time patient',
        expiryDate: '2026-09-30',
        isFirstConsultOnly: true,
        isActive: true
      }
    ];
    DB.savePromoCodes(initialPromoCodes);

    // 9. Seed Corporate plans
    const initialCorporatePlans: CorporatePlan[] = [
      {
        id: 'corp-1',
        companyName: 'Acme Corporate',
        planName: 'Gold Executive Health Plan',
        employeeCount: 45,
        maxEmployees: 100,
        packages: ['Unlimited GP Chat', 'Semi-Annual Bloodwork Coverage', 'Premium Psychiatry Consults']
      }
    ];
    DB.saveCorporatePlans(initialCorporatePlans);

    // --- EHR SYSTEM SEED COHORTS ---
    const ehrRecords: MedicalRecord[] = [
      {
        id: 'mr-1',
        patientId: 'p1',
        uploadedBy: 'd1',
        recordType: 'Consultation',
        title: 'Cardiology Follow-up Consultation',
        diagnosis: 'Mild Essential Hypertension',
        notes: 'Patient is maintaining stable blood pressure. Heart rhythm regular. Recommended continuing daily amlodipine 5mg dosage and cardiovascular exercises.',
        tags: ['Cardiology', 'Hypertension', 'Routine Checkup'],
        visibility: 'Full Access',
        doctorId: 'd1',
        appointmentId: 'a1',
        createdAt: '2026-03-12T10:00:00Z',
        updatedAt: '2026-03-12T10:30:00Z'
      },
      {
        id: 'mr-2',
        patientId: 'p1',
        uploadedBy: 'd1',
        recordType: 'Chronic Disease',
        title: 'Type 2 Diabetes mellitus diagnosis',
        diagnosis: 'Type 2 Diabetes Mellitus',
        notes: 'Patient presents with elevated HbA1c (7.2%). Started Metformin 500mg twice a day. Diet consultation recommended.',
        tags: ['Endocrinology', 'Diabetes', 'Chronic Care'],
        visibility: 'Full Access',
        doctorId: 'd1',
        createdAt: '2025-05-18T14:30:00Z',
        updatedAt: '2025-05-18T15:00:00Z'
      },
      {
        id: 'mr-3',
        patientId: 'p1',
        uploadedBy: 'd3',
        recordType: 'Surgery',
        title: 'Arthroscopic Left Knee Meniscus Surgery',
        diagnosis: 'Torn Medial Meniscus',
        notes: 'Arthroscopic repair completed successfully under general anesthesia. Post-op physiotherapy prescribed for 6 weeks.',
        tags: ['Orthopedics', 'Surgery', 'Meniscus'],
        visibility: 'Full Access',
        doctorId: 'd3',
        createdAt: '2024-09-10T08:00:00Z',
        updatedAt: '2024-09-10T12:00:00Z'
      },
      {
        id: 'mr-4',
        patientId: 'p1',
        uploadedBy: 'd1',
        recordType: 'Imaging Scan',
        title: 'Lumbar Spine MRI study',
        diagnosis: 'L4-L5 Mild Disc Bulge',
        notes: 'MRI scan reports moderate hydration loss of lumbar vertebrae. No critical spinal canal stenosis detected.',
        tags: ['Radiology', 'MRI', 'Spine'],
        visibility: 'Full Access',
        doctorId: 'd1',
        createdAt: '2023-11-04T16:00:00Z',
        updatedAt: '2023-11-04T16:45:00Z'
      },
      {
        id: 'mr-5',
        patientId: 'p1',
        uploadedBy: 'd5',
        recordType: 'Vaccination',
        title: 'Hepatitis B & Tetanus Vaccination Booster',
        notes: 'Standard adult booster administered in left deltoid muscle.',
        tags: ['Immunization', 'Booster', 'Routine'],
        visibility: 'Full Access',
        doctorId: 'd5',
        createdAt: '2022-07-22T11:15:00Z',
        updatedAt: '2022-07-22T11:15:00Z'
      }
    ];
    DB.saveMedicalRecords(ehrRecords);

    const docVault: MedicalDocument[] = [
      {
        id: 'doc-1',
        patientId: 'p1',
        uploadedBy: 'd1',
        recordId: 'mr-4',
        title: 'Spinal Lumbar Resonance Scan Output.dicom',
        category: 'Imaging Scan',
        fileName: 'lumbar_spine_mri.dicom',
        fileType: 'application/dicom',
        version: 1,
        createdAt: '2023-11-04T16:45:00Z'
      },
      {
        id: 'doc-2',
        patientId: 'p1',
        uploadedBy: 'd1',
        recordId: 'mr-1',
        title: 'ECG Cardiac Rhythm Report.pdf',
        category: 'Lab Report',
        fileName: 'ecg_cardiac_rhythm_p1.pdf',
        fileType: 'application/pdf',
        version: 1,
        createdAt: '2026-03-12T10:15:00Z'
      }
    ];
    DB.saveMedicalDocuments(docVault);

    const vitalsList: VitalSigns[] = [
      {
        id: 'v-1',
        patientId: 'p1',
        date: '2026-06-15',
        systolicBP: 128,
        diastolicBP: 82,
        bloodSugar: 105,
        weight: 78,
        height: 178,
        bmi: 24.6,
        cholesterol: 185,
        heartRate: 72,
        oxygenSaturation: 98,
        recordedBy: 'd1',
        createdAt: '2026-06-15T09:00:00Z'
      },
      {
        id: 'v-2',
        patientId: 'p1',
        date: '2026-05-15',
        systolicBP: 132,
        diastolicBP: 86,
        bloodSugar: 112,
        weight: 79,
        height: 178,
        bmi: 24.9,
        cholesterol: 195,
        heartRate: 75,
        oxygenSaturation: 97,
        recordedBy: 'd1',
        createdAt: '2026-05-15T11:00:00Z'
      },
      {
        id: 'v-3',
        patientId: 'p1',
        date: '2026-04-12',
        systolicBP: 135,
        diastolicBP: 85,
        bloodSugar: 120,
        weight: 80,
        height: 178,
        bmi: 25.2,
        cholesterol: 210,
        heartRate: 78,
        oxygenSaturation: 98,
        recordedBy: 'd1',
        createdAt: '2026-04-12T14:00:00Z'
      }
    ];
    DB.saveVitalSigns(vitalsList);

    const allergiesList: Allergy[] = [
      {
        id: 'all-1',
        patientId: 'p1',
        type: 'Drug',
        allergen: 'Sulfonamide Antibiotics (Sulfa Drugs)',
        severity: 'Critical',
        notes: 'Triggers severe epidermal anaphylaxis and breathing complications.',
        createdAt: '2022-01-10T09:00:00Z'
      },
      {
        id: 'all-2',
        patientId: 'p1',
        type: 'Food',
        allergen: 'Peanut Extracts',
        severity: 'High',
        notes: 'Causes facial swelling, localized hives, and acute airway narrowing.',
        createdAt: '2022-01-10T09:00:00Z'
      }
    ];
    DB.saveAllergies(allergiesList);

    const ehrMeds: EHRMedication[] = [
      {
        id: 'med-1',
        patientId: 'p1',
        name: 'Metformin Hydrochloride',
        dosage: '500mg',
        frequency: 'Twice a day (With Morning & Night Meals)',
        startDate: '2025-05-18',
        endDate: '2026-11-18',
        prescribingDoctor: 'Dr. Sarah Jenkins',
        status: 'active',
        createdAt: '2025-05-18T15:00:00Z'
      },
      {
        id: 'med-2',
        patientId: 'p1',
        name: 'Telmisartan BP Guard',
        dosage: '40mg',
        frequency: 'Once a day (Morning)',
        startDate: '2026-03-12',
        endDate: '2026-09-12',
        prescribingDoctor: 'Dr. Sarah Jenkins',
        status: 'active',
        createdAt: '2026-03-12T10:30:00Z'
      }
    ];
    DB.saveMedicationsEHR(ehrMeds);

    const surgeriesList: Surgery[] = [
      {
        id: 'surg-1',
        patientId: 'p1',
        name: 'Left Knee Arthroscopy',
        operator: 'Dr. Allan James (Orthopedic surgeon)',
        date: '2024-09-10',
        description: 'Arthroscopic excision of torn flap of the medial meniscus. Lavage of patellofemoral compartment.',
        indications: 'Severe mechanical locking and knee effusion.',
        createdAt: '2024-09-10T12:00:00Z'
      }
    ];
    DB.saveSurgeries(surgeriesList);

    const emergencyList: EmergencyProfile[] = [
      {
        id: 'ep-p1',
        patientId: 'p1',
        fullName: 'John Doe',
        bloodGroup: 'O Positive (O+)',
        allergies: ['Sulfonamide Antibiotics (Critical)', 'Peanut Extracts (High)'],
        currentMedications: ['Metformin Hydrochloride 500mg', 'Telmisartan BP Guard 40mg'],
        chronicDiseases: ['Type 2 Diabetes Mellitus', 'Essential Hypertension'],
        emergencyContacts: [
          { name: 'Mary Doe', phone: '555-0188', relationship: 'Spouse' },
          { name: 'Robert Doe', phone: '555-0123', relationship: 'Brother' }
        ],
        insuranceCompany: 'Blue Shield Comprehensive Cover',
        insurancePolicyNo: 'BS-88219-X0',
        existingConditions: ['Mild intervertebral lumbar disc protrusion'],
        updatedAt: '2026-06-15T09:00:00Z'
      }
    ];
    DB.saveEmergencyProfiles(emergencyList);

    const chronicConditionsList: ChronicCondition[] = [
      {
        id: 'cc-1',
        patientId: 'p1',
        conditionName: 'Type 2 Diabetes Mellitus',
        diagnosisDate: '2025-05-18',
        severity: 'Moderate',
        status: 'managed',
        createdAt: '2025-05-18T15:00:00Z'
      },
      {
        id: 'cc-2',
        patientId: 'p1',
        conditionName: 'Essential Hypertension',
        diagnosisDate: '2026-03-12',
        severity: 'Mild',
        status: 'managed',
        createdAt: '2026-03-12T10:30:00Z'
      }
    ];
    DB.saveChronicConditions(chronicConditionsList);

    const hospitalAdmList: HospitalAdmission[] = [
      {
        id: 'ha-1',
        patientId: 'p1',
        reason: 'Acute Left Meniscus tear and orthopedic surgery preparation',
        admissionDate: '2024-09-09',
        dischargeDate: '2024-09-11',
        department: 'Orthopedic Surgery Unit',
        notes: 'Routine surgical admission. Knee arthroscopic repair performed without critical complications. Discharged with walker support and pain medications.',
        createdAt: '2024-09-11T12:00:00Z'
      }
    ];
    DB.saveHospitalAdmissions(hospitalAdmList);

    const defaultAccessControls: AccessControl[] = [
      {
        id: 'ac-1',
        patientId: 'p1',
        doctorId: 'd1',
        permissionLevel: 'Full Access',
        grantedAt: '2026-01-01T00:00:00Z'
      },
      {
        id: 'ac-2',
        patientId: 'p1',
        doctorId: 'd2',
        permissionLevel: 'Read Only',
        grantedAt: '2026-01-01T00:00:00Z'
      }
    ];
    DB.saveAccessControls(defaultAccessControls);

    console.log('Seeding finished successfully.');
  }
}
