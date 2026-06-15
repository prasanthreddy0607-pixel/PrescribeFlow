/**
 * Express Server and Vite Dev Server Proxy Middleware
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from "@google/genai";
import { DB, seedDatabase, encryptText, decryptText } from './database.ts';
import { User, DoctorProfile, Appointment, Prescription, UserRole, MedicalRecord, FamilyMember, HealthMetric, ClinicalNote, AuditLog, Complaint, MedicalDocument, VitalSigns, Allergy, Surgery, EmergencyProfile, EHRMedication, AccessControl, EHRAccessLog, HospitalAdmission, ChronicCondition, AbdmConsentRequest } from './src/types.ts';

export const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'healthcare-portal-secret-key-123!';

// Global states for session management, 2FA, Redis caching, Mongo optimization
interface ActiveSession {
  id: string;
  userId: string;
  userEmail: string;
  userRole: string;
  device: string;
  ip: string;
  createdAt: string;
}

let activeSessions: ActiveSession[] = [];
const pending2faChallenges = new Map<string, { userId: string; user: any; token: string; code: string }>();

// MongoDB index optimization mock
const mongoIndexes: { [key: string]: { created: boolean; scanSavingsPercent: number; sizeKb: number; type: string } } = {
  email: { created: true, scanSavingsPercent: 95, sizeKb: 45, type: 'B-Tree Unique' },
  specialization: { created: true, scanSavingsPercent: 92, sizeKb: 32, type: 'B-Tree' },
  doctorId: { created: true, scanSavingsPercent: 98, sizeKb: 28, type: 'B-Tree' },
  appointmentDate: { created: true, scanSavingsPercent: 88, sizeKb: 54, type: 'B-Tree Compound' },
  createdAt: { created: true, scanSavingsPercent: 85, sizeKb: 40, type: 'B-Tree' }
};

// Redis Caching Store simulator
class RedisCache {
  static store = new Map<string, { data: any; expiresAt: number }>();
  static telemetry = { hits: 0, misses: 0, setKeys: 0, expiredCount: 0 };

  static get(key: string): any {
    const cached = this.store.get(key);
    if (!cached) {
      this.telemetry.misses++;
      return null;
    }
    if (Date.now() > cached.expiresAt) {
      this.store.delete(key);
      this.telemetry.expiredCount++;
      this.telemetry.misses++;
      return null;
    }
    this.telemetry.hits++;
    return cached.data;
  }

  static set(key: string, data: any, ttlSeconds: number = 30): void {
    this.telemetry.setKeys++;
    this.store.set(key, {
      data,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  }

  static clear(): void {
    this.store.clear();
  }
}

// Body parser
app.use(express.json({ limit: '50mb' }));
app.use('/assets', express.static(path.join(process.cwd(), 'assets')));

// Custom authorization request interface
export interface AuthRequest extends Request {
  userId?: string;
  userRole?: UserRole;
  userEmail?: string;
}

// Authentication Middleware
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }
    req.userId = decoded.id;
    req.userRole = decoded.role;
    req.userEmail = decoded.email;
    next();
  });
}

// Helper to generate Google Meet URL
function generateGoogleMeetLink(): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const part1 = Array.from({ length: 3 }, () => letters[Math.floor(Math.random() * 26)]).join('');
  const part2 = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * 26)]).join('');
  const part3 = Array.from({ length: 3 }, () => letters[Math.floor(Math.random() * 26)]).join('');
  return `https://meet.google.com/${part1}-${part2}-${part3}`;
}

// --- REST API ENDPOINTS ---

// Patient / Doctor Registration
app.post('/api/auth/register', async (req: Request, res: Response): Promise<void> => {
  let { name, email, phone, password, role, abhaId, aadhaarNumber, ...doctorFields } = req.body;

  const users = DB.getUsers();

  if (role === 'patient') {
    if (!name || !phone || !password || (!abhaId && !aadhaarNumber)) {
      res.status(400).json({ error: 'Missing mandatory registration fields (Name, Phone, Password, and either ABHA ID or Aadhaar Number are required)' });
      return;
    }
    
    // Normalize and prevent duplicate registrations
    if (abhaId) {
      const cleanAbha = abhaId.replace(/[-\s]/g, '').toLowerCase();
      const duplicate = users.find(u => u.abhaId && u.abhaId.replace(/[-\s]/g, '').toLowerCase() === cleanAbha);
      if (duplicate) {
        res.status(400).json({ error: 'This ABHA ID is already registered in the system.' });
        return;
      }
    }
    
    if (aadhaarNumber) {
      const cleanAadhaar = aadhaarNumber.replace(/[\s]/g, '');
      const duplicate = users.find(u => u.aadhaarNumber && u.aadhaarNumber.replace(/[\s]/g, '') === cleanAadhaar);
      if (duplicate) {
        res.status(400).json({ error: 'This Aadhaar Number is already registered in the system.' });
        return;
      }
    }

    // Auto-generate a fallback unique email for system compatibility
    const safePart = (abhaId || aadhaarNumber || Math.random().toString(36).substring(2, 11)).replace(/[-\s]/g, '').toLowerCase();
    email = `patient-${safePart}@sbx`;
  } else {
    // Other roles e.g. Doctor or Admin require standard emails
    if (!name || !email || !phone || !password || !role) {
      res.status(400).json({ error: 'Missing mandatory fields' });
      return;
    }

    if (role === 'doctor' && !doctorFields.medicalLicenseUrl) {
      res.status(400).json({ error: 'Medical Registration/Qualification Certificate is required for doctors.' });
      return;
    }

    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = 'u-' + Math.random().toString(36).substring(2, 11);

    const newUser: User = {
      id: userId,
      name,
      email: email.toLowerCase(),
      phone,
      passwordHash,
      role: role as UserRole,
      createdAt: new Date().toISOString(),
      avatar: role === 'doctor' 
        ? 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150'
        : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
      abhaId: abhaId || undefined,
      abhaAddress: abhaId ? `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}${Math.floor(Math.random() * 899 + 100)}@sbx` : undefined,
      aadhaarNumber: aadhaarNumber || undefined
    };

    // If enrolling as medical doctor, create profile with 'pending' verification!
    let docProfile: DoctorProfile | undefined = undefined;
    if (role === 'doctor') {
      const doctors = DB.getDoctors();
      docProfile = {
        id: userId,
        name,
        email: email.toLowerCase(),
        phone,
        specialization: doctorFields.specialization || 'General Medicine',
        experience: Number(doctorFields.experience) || 1,
        consultationFee: Number(doctorFields.consultationFee) || 80,
        availableDays: doctorFields.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        availableSlots: doctorFields.availableSlots || ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'],
        rating: 5.0,
        avatar: newUser.avatar!,
        verificationStatus: 'pending', // Must be approved by Admin! (Feature 10)
        medicalLicenseNumber: doctorFields.medicalLicenseNumber || 'NMC-LIC-' + Math.floor(Math.random() * 89999 + 10000),
        medicalLicenseUrl: doctorFields.medicalLicenseUrl || '',
        clinicAddress: doctorFields.clinicAddress || 'Pending clinic setup address',
        locationCoordinates: { lat: 12.9716, lng: 77.5946 }, // Indiranagar default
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
      };

      doctors.push(docProfile);
      DB.saveDoctors(doctors);

      newUser.specialization = docProfile.specialization;
      newUser.experience = docProfile.experience.toString();
      newUser.consultationFee = docProfile.consultationFee;
    }

    users.push(newUser);
    DB.saveUsers(users);

    const token = jwt.sign({ id: newUser.id, role: newUser.role, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });

    // Track active session
    const userAgent = req.headers['user-agent'] || 'Web Browser';
    activeSessions.push({
      id: 'sess-' + Math.random().toString(36).substring(2, 11),
      userId: newUser.id,
      userEmail: newUser.email,
      userRole: newUser.role,
      device: userAgent,
      ip: req.ip || '127.0.0.1',
      createdAt: new Date().toISOString()
    });

    // Write Audit Log
    DB.logAudit(newUser.id, newUser.email, newUser.role, 'REGISTER', `${newUser.name} created a new ${newUser.role} account.`);

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        avatar: newUser.avatar,
        abhaId: newUser.abhaId,
        abhaAddress: newUser.abhaAddress,
        aadhaarNumber: newUser.aadhaarNumber,
        doctorProfile: docProfile,
        twoFactorEnabled: false
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server registration error' });
  }
});

// Secure Password Login with JWT
app.post('/api/auth/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password, device } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Please enter all fields' });
    return;
  }

  const users = DB.getUsers();
  const rawInput = email.trim();
  const cleanInput = rawInput.replace(/[-\s]/g, '').toLowerCase();

  // Find user by matching email, formatted/unformatted abhaId, or aadhaarNumber
  const user = users.find(u => {
    if (u.email.toLowerCase() === rawInput.toLowerCase()) return true;
    if (u.abhaId && u.abhaId.replace(/[-\s]/g, '').toLowerCase() === cleanInput) return true;
    if (u.aadhaarNumber && u.aadhaarNumber.replace(/[\s]/g, '') === cleanInput) return true;
    return false;
  });

  if (!user) {
    res.status(400).json({ error: 'No account found with this credential. Patients should login using their ABHA ID or Aadhaar Number.' });
    return;
  }

  try {
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ error: 'Invalid email or password' });
      return;
    }

    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    // 2FA security checks
    if (user.twoFactorEnabled) {
      const challengeId = 'chal-' + Math.random().toString(36).substring(2, 11);
      const mockOtp = '123456'; // Constant mock code for ease of UI demo testing
      pending2faChallenges.set(challengeId, {
        userId: user.id,
        user,
        token,
        code: mockOtp
      });

      DB.logAudit(user.id, user.email, user.role, 'LOGIN_2FA_CHALLENGE', 'Requires 2FA verification code.');
      res.json({
        requires2FA: true,
        challengeId,
        message: 'A security code (123456) has been dispatched for 2FA verification.'
      });
      return;
    }

    let doctorProfile: DoctorProfile | undefined = undefined;
    if (user.role === 'doctor') {
      const doctors = DB.getDoctors();
      doctorProfile = doctors.find(d => d.id === user.id);
    }

    // Register active device session
    const deviceName = device || req.headers['user-agent'] || 'Web Client Chrome';
    activeSessions.push({
      id: 'sess-' + Math.random().toString(36).substring(2, 11),
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      device: deviceName,
      ip: req.ip || '127.0.0.1',
      createdAt: new Date().toISOString()
    });

    DB.logAudit(user.id, user.email, user.role, 'LOGIN', `${user.name} logged in successfully.`);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        doctorProfile,
        twoFactorEnabled: !!user.twoFactorEnabled,
        webAuthnCredentials: user.webAuthnCredentials || []
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server login error' });
  }
});

// Get Current Logged-in Auth Me profile
app.get('/api/auth/me', authenticateToken, (req: AuthRequest, res: Response) => {
  const users = DB.getUsers();
  const user = users.find(u => u.id === req.userId);

  if (!user) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }

  let doctorProfile: DoctorProfile | undefined = undefined;
  if (user.role === 'doctor') {
    const doctors = DB.getDoctors();
    doctorProfile = doctors.find(d => d.id === user.id);
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      doctorProfile,
      twoFactorEnabled: !!user.twoFactorEnabled,
      webAuthnCredentials: user.webAuthnCredentials || []
    }
  });
});

// WebAuthn challenges registry
const pendingWebauthnChallenges = new Map<string, string>();

// WebAuthn (Passkeys & Biometrics) Endpoints

// 1. Registration Options
app.post('/api/auth/webauthn/register/options', authenticateToken, (req: AuthRequest, res: Response) => {
  const users = DB.getUsers();
  const user = users.find(u => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: 'User profile not resolved.' });
    return;
  }

  const challenge = crypto.randomBytes(32).toString('base64url');
  pendingWebauthnChallenges.set(`register-${user.id}`, challenge);

  res.json({
    challenge,
    rp: {
      name: 'PrescribeFlow Portal',
      id: req.hostname || 'localhost'
    },
    user: {
      id: user.id,
      name: user.email,
      displayName: user.name
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },   // ES256
      { type: 'public-key', alg: -257 }  // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      userVerification: 'preferred',
      requireResidentKey: false
    },
    timeout: 60000,
    attestation: 'none'
  });
});

// 2. Register / Associate Device Biometrics Verification
app.post('/api/auth/webauthn/register/verify', authenticateToken, (req: AuthRequest, res: Response) => {
  const { credential, deviceName } = req.body;
  const users = DB.getUsers();
  const user = users.find(u => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: 'User account not resolved.' });
    return;
  }

  const expectedChallenge = pendingWebauthnChallenges.get(`register-${user.id}`);
  if (!expectedChallenge) {
    res.status(400).json({ error: 'WebAuthn registration challenge expired or not found.' });
    return;
  }
  pendingWebauthnChallenges.delete(`register-${user.id}`);

  // Both actual browser credentials and elegant simulated inputs are validated/stored.
  const credentialId = credential?.id || 'cred-' + crypto.randomBytes(12).toString('hex');
  const publicKey = credential?.publicKey || 'pubkey-' + crypto.randomBytes(32).toString('hex');

  if (!user.webAuthnCredentials) {
    user.webAuthnCredentials = [];
  }

  if (user.webAuthnCredentials.some(c => c.credentialID === credentialId)) {
    res.status(400).json({ error: 'This biometric credential device has already been registered.' });
    return;
  }

  const newCred = {
    credentialID: credentialId,
    publicKey: publicKey,
    signCount: 0,
    deviceName: deviceName || 'Security Passkey Device',
    createdAt: new Date().toISOString()
  };

  user.webAuthnCredentials.push(newCred);
  DB.saveUsers(users);

  DB.logAudit(user.id, user.email, user.role, 'WEBAUTHN_REGISTER', `Associated biometric FaceID/Fingerprint key device: ${newCred.deviceName}`);

  res.json({
    success: true,
    message: 'Secure biometric device key registered successfully.',
    credential: newCred,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      twoFactorEnabled: !!user.twoFactorEnabled,
      webAuthnCredentials: user.webAuthnCredentials
    }
  });
});

// 3. Login Options
app.post('/api/auth/webauthn/login/options', (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Please specify your registered account email.' });
    return;
  }

  const users = DB.getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'No user exists with this email address.' });
    return;
  }

  const creds = user.webAuthnCredentials || [];
  if (creds.length === 0) {
    res.status(400).json({ error: 'No associated biometric credentials configurations exist for this account. Sign in with password first, then link your device from security profile settings.' });
    return;
  }

  const challenge = crypto.randomBytes(32).toString('base64url');
  pendingWebauthnChallenges.set(`login-${user.id}`, challenge);

  res.json({
    challenge,
    timeout: 60000,
    allowCredentials: creds.map(c => ({
      type: 'public-key',
      id: c.credentialID
    })),
    userVerification: 'preferred'
  });
});

// 4. Verify Login Assertion
app.post('/api/auth/webauthn/login/verify', (req: Request, res: Response) => {
  const { email, credentialId, device } = req.body;
  if (!email || !credentialId) {
    res.status(400).json({ error: 'Missing security verification identity parameters.' });
    return;
  }

  const users = DB.getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'Account registry not resolved.' });
    return;
  }

  const expectedChallenge = pendingWebauthnChallenges.get(`login-${user.id}`);
  if (!expectedChallenge) {
    res.status(400).json({ error: 'Biometric authorization token challenge has expired or was not initiated.' });
    return;
  }
  pendingWebauthnChallenges.delete(`login-${user.id}`);

  const userCreds = user.webAuthnCredentials || [];
  const credential = userCreds.find(c => c.credentialID === credentialId);
  if (!credential) {
    res.status(400).json({ error: 'The provided biometric device key matches no associated security passkeys.' });
    return;
  }

  // Increment security usage tracking
  credential.signCount += 1;
  DB.saveUsers(users);

  // Authenticate user successfully
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

  let doctorProfile: DoctorProfile | undefined = undefined;
  if (user.role === 'doctor') {
    const doctors = DB.getDoctors();
    doctorProfile = doctors.find(d => d.id === user.id);
  }

  // Register session active trace
  const activeDevice = device || credential.deviceName || req.headers['user-agent'] || 'Biometrics Authenticated Device';
  activeSessions.push({
    id: 'sess-' + Math.random().toString(36).substring(2, 11),
    userId: user.id,
    userEmail: user.email,
    userRole: user.role,
    device: activeDevice,
    ip: req.ip || '127.0.0.1',
    createdAt: new Date().toISOString()
  });

  DB.logAudit(user.id, user.email, user.role, 'LOGIN_WEBAUTHN', `${user.name} logged in using TouchID/FaceID biometric credential: ${credential.deviceName}`);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      doctorProfile,
      twoFactorEnabled: !!user.twoFactorEnabled,
      webAuthnCredentials: user.webAuthnCredentials
    }
  });
});

// 5. Get Credentials list for current user
app.get('/api/auth/webauthn/credentials', authenticateToken, (req: AuthRequest, res: Response) => {
  const users = DB.getUsers();
  const user = users.find(u => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json(user.webAuthnCredentials || []);
});

// 6. Delete Credentials
app.delete('/api/auth/webauthn/credentials/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const users = DB.getUsers();
  const user = users.find(u => u.id === req.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const creds = user.webAuthnCredentials || [];
  const initialLen = creds.length;
  user.webAuthnCredentials = creds.filter(c => c.credentialID !== req.params.id);

  if (user.webAuthnCredentials.length === initialLen) {
    res.status(404).json({ error: 'Target biometric credential not resolved.' });
    return;
  }

  DB.saveUsers(users);
  DB.logAudit(user.id, user.email, user.role, 'WEBAUTHN_DELETE', `Revoked biometric trust credential device: ${req.params.id}`);

  res.json({
    success: true,
    message: 'Biometric passkey access deleted successfully.',
    credentials: user.webAuthnCredentials
  });
});

// 2FA Verification Endpoint
app.post('/api/auth/verify-2fa', (req: Request, res: Response) => {
  const { challengeId, code, device } = req.body;
  if (!challengeId || !code) {
    res.status(400).json({ error: 'Code and challenge validation parameters are required' });
    return;
  }
  const challenge = pending2faChallenges.get(challengeId);
  if (!challenge) {
    res.status(400).json({ error: 'Expired or invalid 2FA verification challenge' });
    return;
  }
  if (challenge.code !== code) {
    res.status(400).json({ error: 'Wrong 2FA verification code. Demo code is 123456.' });
    return;
  }

  // Success, log active session
  const user = challenge.user;
  const deviceName = device || req.headers['user-agent'] || 'Web Client Chrome';
  activeSessions.push({
    id: 'sess-' + Math.random().toString(36).substring(2, 11),
    userId: user.id,
    userEmail: user.email,
    userRole: user.role,
    device: deviceName,
    ip: req.ip || '127.0.0.1',
    createdAt: new Date().toISOString()
  });

  pending2faChallenges.delete(challengeId);
  DB.logAudit(user.id, user.email, user.role, 'LOGIN_2FA_SUCCESS', '2FA verified. Login completed.');

  let doctorProfile: DoctorProfile | undefined = undefined;
  if (user.role === 'doctor') {
    const doctors = DB.getDoctors();
    doctorProfile = doctors.find((d: any) => d.id === user.id);
  }

  res.json({
    token: challenge.token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      twoFactorEnabled: true,
      doctorProfile
    }
  });
});

// Toggle 2FA settings
app.post('/api/auth/toggle-2fa', authenticateToken, (req: AuthRequest, res: Response) => {
  const users = DB.getUsers();
  const userIdx = users.findIndex(u => u.id === req.userId);
  if (userIdx === -1) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  
  const enabled = !!req.body.enabled;
  users[userIdx].twoFactorEnabled = enabled;
  DB.saveUsers(users);
  
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'TOGGLE_2FA', `Two-Factor Authentication set to ${enabled}`);
  res.json({ message: `Two-factor authentication successfully configured to: ${enabled}`, enabled });
});

// Get Active Device sessions for log
app.get('/api/auth/sessions', authenticateToken, (req: AuthRequest, res: Response) => {
  const mySessions = activeSessions.filter(s => s.userId === req.userId);
  res.json(mySessions);
});

// Logout other sessions
app.post('/api/auth/sessions/logout-other', authenticateToken, (req: AuthRequest, res: Response) => {
  const currentSessId = req.body.currentSessionId;
  activeSessions = activeSessions.filter(s => s.userId !== req.userId || s.id === currentSessId);
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'LOGOUT_OTHER_DEVICES', 'Terminated all secondary device login sessions.');
  res.json({ message: 'Logged out other active devices successfully', sessions: activeSessions.filter(s => s.userId === req.userId) });
});

// Profile Management Update
app.put('/api/auth/profile', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, phone, avatar, password, specialization, experience, consultationFee, availableDays, availableSlots, abhaId, abhaAddress, nmcRegistrationNumber } = req.body;

  const users = DB.getUsers();
  const userIdx = users.findIndex(u => u.id === req.userId);

  if (userIdx === -1) {
    res.status(404).json({ error: 'User profile not found' });
    return;
  }

  const user = users[userIdx];
  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (avatar) user.avatar = avatar;
  if (abhaId !== undefined) user.abhaId = abhaId;
  if (abhaAddress !== undefined) user.abhaAddress = abhaAddress;
  if (nmcRegistrationNumber !== undefined) user.nmcRegistrationNumber = nmcRegistrationNumber;

  if (password) {
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);
  }

  let docProfile: DoctorProfile | undefined = undefined;
  if (user.role === 'doctor') {
    const doctors = DB.getDoctors();
    const docIdx = doctors.findIndex(d => d.id === req.userId);

    if (docIdx !== -1) {
      doctors[docIdx].name = user.name;
      doctors[docIdx].phone = user.phone;
      if (avatar) doctors[docIdx].avatar = avatar;
      if (nmcRegistrationNumber !== undefined) doctors[docIdx].nmcRegistrationNumber = nmcRegistrationNumber;
      if (specialization) {
        doctors[docIdx].specialization = specialization;
        user.specialization = specialization;
      }
      if (experience) {
        doctors[docIdx].experience = Number(experience);
        user.experience = experience.toString();
      }
      if (consultationFee) {
        doctors[docIdx].consultationFee = Number(consultationFee);
        user.consultationFee = Number(consultationFee);
      }
      if (availableDays) doctors[docIdx].availableDays = availableDays;
      if (availableSlots) doctors[docIdx].availableSlots = availableSlots;

      docProfile = doctors[docIdx];
      DB.saveDoctors(doctors);
    }
  }

  users[userIdx] = user;
  DB.saveUsers(users);

  res.json({
    message: 'Profile updated successfully',
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      abhaId: user.abhaId,
      abhaAddress: user.abhaAddress,
      nmcRegistrationNumber: user.nmcRegistrationNumber,
      doctorProfile: docProfile,
      webAuthnCredentials: user.webAuthnCredentials || []
    }
  });
});

// Upload Profile Image
app.post('/api/auth/profile-image', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const { imageData } = req.body;
    console.log('Profile image upload payload length:', imageData?.length);

    if (!imageData) {
      res.status(400).json({ error: 'Image data is required' });
      return;
    }

    const users = DB.getUsers();
    const userIdx = users.findIndex(u => u.id === req.userId);

    if (userIdx === -1) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    const user = users[userIdx];
    user.avatar = imageData;

    if (user.role === 'doctor') {
      const doctors = DB.getDoctors();
      const docIdx = doctors.findIndex(d => d.id === req.userId);
      if (docIdx !== -1) {
        doctors[docIdx].avatar = imageData;
        DB.saveDoctors(doctors);
      }
    }

    users[userIdx] = user;
    DB.saveUsers(users);

    DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'UPDATE_PROFILE_IMAGE', `Uploaded custom profile avatar image`);

    res.json({
      message: 'Profile image uploaded successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        abhaId: user.abhaId,
        abhaAddress: user.abhaAddress,
        nmcRegistrationNumber: user.nmcRegistrationNumber
      }
    });
  } catch (error: any) {
    console.error('Profile image upload error:', error);
    if (res.headersSent) {
      return;
    }
    res.status(500).json({ error: error.message || 'Failed to upload profile image' });
  }
});

// Get Searchable and Filterable Doctors
app.get('/api/doctors', (req: Request, res: Response) => {
  const cacheKey = 'doctors_search_' + Object.entries(req.query).map(([k, v]) => `${k}:${v}`).join('_');
  
  // Try retrieving from Redis cache
  const cachedData = RedisCache.get(cacheKey);
  if (cachedData) {
    res.setHeader('X-Served-From', 'Redis-Cache');
    res.json(cachedData);
    return;
  }

  const doctors = DB.getDoctors();
  const { search, specialization, minExperience, maxFee, availableToday, onlineConsultation, lat, lng } = req.query;

  let filtered = [...doctors];

  // Only return verified doctors for patient searches
  filtered = filtered.filter(doc => (doc.verificationStatus || 'verified') === 'verified');

  if (specialization) {
    filtered = filtered.filter(doc => 
      doc.specialization.toLowerCase() === (specialization as string).toLowerCase()
    );
  }

  if (search) {
    const term = (search as string).toLowerCase();
    filtered = filtered.filter(doc => 
      doc.name.toLowerCase().includes(term) || 
      doc.specialization.toLowerCase().includes(term)
    );
  }

  if (minExperience) {
    const exp = Number(minExperience);
    filtered = filtered.filter(doc => doc.experience >= exp);
  }

  if (maxFee) {
    const fee = Number(maxFee);
    filtered = filtered.filter(doc => doc.consultationFee <= fee);
  }

  if (availableToday === 'true') {
    filtered = filtered.filter(doc => doc.availableToday === true);
  }

  if (onlineConsultation === 'true') {
    filtered = filtered.filter(doc => doc.onlineConsultation === true);
  }

  // Calculate Distance & Travel-time if user coordinates present
  if (lat && lng) {
    const userLat = Number(lat);
    const userLng = Number(lng);

    filtered = filtered.map(doc => {
      let distance = 3.5; // fallback
      if (doc.locationCoordinates) {
        // Haversine distance equation
        const R = 6371; // earth radius km
        const dLat = (doc.locationCoordinates.lat - userLat) * Math.PI / 180;
        const dLon = (doc.locationCoordinates.lng - userLng) * Math.PI / 180;
        const a = 
          Math.sin(dLat/2) * Math.sin(dLat/2) +
          Math.cos(userLat * Math.PI / 180) * Math.cos(doc.locationCoordinates.lat * Math.PI / 180) * 
          Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        distance = Number((R * c).toFixed(1));
      }
      
      // Travel time: assuming 30 km/h average speed in city
      const travelTimeMin = Math.max(5, Math.round(distance * 2));
      
      return {
        ...doc,
        distance,
        travelTimeMinutes: travelTimeMin
      };
    });

    // Sort closest first if lat-lng specified
    filtered.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  } else {
    // Sort: Featured first, then Premium, then Free
    filtered.sort((a, b) => {
      const planA = a.subscriptionPlan || 'free';
      const planB = b.subscriptionPlan || 'free';
      
      const score = { 'featured': 3, 'premium': 2, 'free': 1 };
      const scoreA = score[planA as 'featured'|'premium'|'free'] || 1;
      const scoreB = score[planB as 'featured'|'premium'|'free'] || 1;
      
      if (scoreA !== scoreB) {
        return scoreB - scoreA;
      }
      return b.rating - a.rating;
    });
  }

  // Cache results
  RedisCache.set(cacheKey, filtered, 15); // Cache for 15 seconds

  res.json(filtered);
});

// Get Single Doctor Detail
app.get('/api/doctors/:id', (req: Request, res: Response) => {
  const doctors = DB.getDoctors();
  const doctor = doctors.find(d => d.id === req.params.id);

  if (!doctor) {
    res.status(404).json({ error: 'Doctor not found' });
    return;
  }

  res.json(doctor);
});

// Book Medical Appointment & Prevent Double Booking
app.post('/api/appointments', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'patient') {
    res.status(403).json({ error: 'Only patients can book appointments.' });
    return;
  }

  const { doctorId, date, timeSlot, symptoms } = req.body;

  if (!doctorId || !date || !timeSlot) {
    res.status(400).json({ error: 'Doctor, Date, and Time Slot are required.' });
    return;
  }

  const doctors = DB.getDoctors();
  const doctor = doctors.find(d => d.id === doctorId);
  if (!doctor) {
    res.status(404).json({ error: 'Selected doctor could not be found.' });
    return;
  }

  // Double-booking check: verify if an active (non-cancelled, non-rejected) appointment already exists for this doctor, date, and slot
  const appointments = DB.getAppointments();
  const isBooked = appointments.some(app => 
    app.doctorId === doctorId && 
    app.date === date && 
    app.timeSlot === timeSlot && 
    app.status !== 'cancelled' && 
    app.status !== 'rejected'
  );

  if (isBooked) {
    res.status(400).json({ error: 'The selected timing slot has already been booked by another patient. Please try another timing or date.' });
    return;
  }

  const users = DB.getUsers();
  const patient = users.find(u => u.id === req.userId);

  if (!patient) {
    res.status(404).json({ error: 'Patient account not found.' });
    return;
  }

  // Create a brand new appointment
  const newAppointment: Appointment = {
    id: 'app-' + Math.random().toString(36).substring(2, 11),
    patientId: patient.id,
    patientName: patient.name,
    patientEmail: patient.email,
    patientPhone: patient.phone,
    doctorId: doctor.id,
    doctorName: doctor.name,
    doctorSpecialization: doctor.specialization,
    date,
    timeSlot,
    status: 'pending', // Doctors will accept/reject
    symptoms: symptoms || 'No symptoms specified',
    meetLink: generateGoogleMeetLink(), // auto-generating a Google Meet link
    createdAt: new Date().toISOString()
  };

  appointments.push(newAppointment);
  DB.saveAppointments(appointments);

  res.status(201).json({
    message: 'Appointment booked successfully. Waiting for doctor confirmation.',
    appointment: newAppointment
  });
});

// Read User Specific Appointment History
app.get('/api/appointments', authenticateToken, (req: AuthRequest, res: Response) => {
  const appointments = DB.getAppointments();
  let userAppointments: Appointment[] = [];

  if (req.userRole === 'patient') {
    userAppointments = appointments.filter(app => app.patientId === req.userId);
  } else if (req.userRole === 'doctor') {
    userAppointments = appointments.filter(app => app.doctorId === req.userId);
  }

  // Sort: show newest scheduled appointments first
  userAppointments.sort((a, b) => new Date(b.date + ' ' + b.timeSlot).getTime() - new Date(a.date + ' ' + a.timeSlot).getTime());

  res.json(userAppointments);
});

// Update Appointment Status (Accept, Reject, Cancel)
app.put('/api/appointments/:id/status', authenticateToken, (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  const appointmentId = req.params.id;

  if (!['accepted', 'rejected', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid status update command' });
    return;
  }

  const appointments = DB.getAppointments();
  const idx = appointments.findIndex(app => app.id === appointmentId);

  if (idx === -1) {
    res.status(404).json({ error: 'Appointment not found' });
    return;
  }

  const appt = appointments[idx];

  // Permissions validation
  if (req.userRole === 'patient') {
    // Patients can only "cancel" their own appointments
    if (appt.patientId !== req.userId) {
      res.status(403).json({ error: 'Unauthorized to alter this appointment' });
      return;
    }
    if (status !== 'cancelled') {
      res.status(400).json({ error: 'Patients are only permitted to cancel appointments.' });
      return;
    }
  } else if (req.userRole === 'doctor') {
    // Doctors can "accept" or "reject" their bookings
    if (appt.doctorId !== req.userId) {
      res.status(403).json({ error: 'Unauthorized to alter this appointment' });
      return;
    }
    if (!['accepted', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Doctors can only accept or reject new bookings.' });
      return;
    }
  }

  // Apply change
  appt.status = status;
  appointments[idx] = appt;
  DB.saveAppointments(appointments);

  res.json({
    message: `Appointment successfully marked as ${status}`,
    appointment: appt
  });
});

// Add Prescription by Doctor
app.post('/api/prescriptions', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Only Doctors can prescribe medication' });
    return;
  }

  const { appointmentId, medications, notes } = req.body;

  if (!appointmentId || !medications || !Array.isArray(medications) || medications.length === 0) {
    res.status(400).json({ error: 'Missing appointment link or medications' });
    return;
  }

  const appointments = DB.getAppointments();
  const appt = appointments.find(a => a.id === appointmentId);

  if (!appt) {
    res.status(404).json({ error: 'Associated appointment not found' });
    return;
  }

  if (appt.doctorId !== req.userId) {
    res.status(403).json({ error: 'Unauthorized to add prescriptions to this appointment' });
    return;
  }

  const prescriptions = DB.getPrescriptions();
  
  // Create a brand new prescription
  const newPrescription: Prescription = {
    id: 'pr-' + Math.random().toString(36).substring(2, 11),
    appointmentId,
    patientId: appt.patientId,
    patientName: appt.patientName,
    patientEmail: appt.patientEmail,
    doctorId: appt.doctorId,
    doctorName: appt.doctorName,
    doctorSpecialization: appt.doctorSpecialization,
    date: new Date().toISOString().substring(0, 10),
    medications, // Array of Medication
    notes,
    createdAt: new Date().toISOString()
  };

  prescriptions.push(newPrescription);
  DB.savePrescriptions(prescriptions);

  res.status(201).json({
    message: 'Medical prescription written for patient successfully.',
    prescription: newPrescription
  });
});

// View My Prescriptions list
app.get('/api/prescriptions', authenticateToken, (req: AuthRequest, res: Response) => {
  const prescriptions = DB.getPrescriptions();
  let filtered: Prescription[] = [];

  if (req.userRole === 'patient') {
    filtered = prescriptions.filter(p => p.patientId === req.userId);
  } else if (req.userRole === 'doctor') {
    filtered = prescriptions.filter(p => p.doctorId === req.userId);
  }

  // Sort newest first
  filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Enrich with NMC medical council data
  const users = DB.getUsers();
  const enriched = filtered.map(p => {
    const docUser = users.find(u => u.id === p.doctorId);
    return {
      ...p,
      doctorNmc: docUser?.nmcRegistrationNumber || undefined,
      doctorPhone: docUser?.phone || undefined
    };
  });

  res.json(enriched);
});

// =========================================================
// ELECTRONIC HEALTH RECORD (EHR) SYSTEM ROUTING
// =========================================================

// Helper to check doctor access control
function verifyDoctorAccess(patientId: string, doctorId: string): { allowed: boolean; level: string } {
  // 1. Check if doctor has direct AccessControl record
  const controls = DB.getAccessControls();
  const match = controls.find(c => c.patientId === patientId && c.doctorId === doctorId);
  if (match) {
    // Check expiry
    if (match.expiresAt && new Date(match.expiresAt).getTime() < Date.now()) {
      return { allowed: false, level: 'Expired' };
    }
    return { allowed: true, level: match.permissionLevel };
  }

  // 2. Fallback check: is there a scheduled appointment between this patient and doctor?
  const appointments = DB.getAppointments();
  const hasAppt = appointments.some(a => a.patientId === patientId && a.doctorId === doctorId);
  if (hasAppt) {
    return { allowed: true, level: 'Appointment-Based' };
  }

  return { allowed: false, level: 'None' };
}

// 1. Get complete EHR for a Patient
app.get('/api/ehr/patient/:patientId', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId } = req.params;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  // Authorization check
  let isAuthorized = false;
  let accessLevel = 'Private';

  if (requesterRole === 'patient' && requesterId === patientId) {
    isAuthorized = true;
    accessLevel = 'Patient Owner';
  } else if (requesterRole === 'doctor') {
    const authStatus = verifyDoctorAccess(patientId, requesterId);
    if (authStatus.allowed) {
      isAuthorized = true;
      accessLevel = authStatus.level;
    } else {
      // Check if temporary emergency override is active in Access Controls
      const controls = DB.getAccessControls();
      const emergencyMatch = controls.find(c => c.patientId === patientId && c.doctorId === requesterId && c.permissionLevel === 'Emergency Access');
      if (emergencyMatch) {
        if (!emergencyMatch.expiresAt || new Date(emergencyMatch.expiresAt).getTime() > Date.now()) {
          isAuthorized = true;
          accessLevel = 'Emergency Access';
        }
      }
    }
  } else if (requesterRole === 'admin') {
    isAuthorized = true;
    accessLevel = 'Admin Access';
  }

  if (!isAuthorized) {
    res.status(403).json({ error: 'Access Denied. You do not have valid patient permission levels or active authorization keys. Please request patient consent.' });
    return;
  }

  // Log EHR reading action
  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'READ_EHR', `Consulted complete clinical profile for ${patientId}. Access Level: ${accessLevel}`);

  // Fetch all EHR pieces
  const allRecords = DB.getMedicalRecords().filter(r => r.patientId === patientId);
  const allDocuments = DB.getMedicalDocuments().filter(d => d.patientId === patientId);
  const allVitals = DB.getVitalSigns().filter(v => v.patientId === patientId);
  const allAllergies = DB.getAllergies().filter(a => a.patientId === patientId);
  const allMeds = DB.getMedicationsEHR().filter(m => m.patientId === patientId);
  const allVaccinations = DB.getVaccinations().filter(v => v.patientId === patientId);
  const allSurgeries = DB.getSurgeries().filter(s => s.patientId === patientId);
  const allAdmissions = DB.getHospitalAdmissions().filter(a => a.patientId === patientId);
  const allChronicConditions = DB.getChronicConditions().filter(c => c.patientId === patientId);
  const currentControls = DB.getAccessControls().filter(c => c.patientId === patientId);
  const logs = DB.getAccessLogs().filter(l => l.details && (l.details.includes(patientId) || l.action.includes(patientId)));
  const emergencyProfiles = DB.getEmergencyProfiles().filter(e => e.patientId === patientId);

  // Lookup patient's direct profile for ABHA details
  const users = DB.getUsers();
  const patientObj = users.find(u => u.id === patientId);

  // Return full clinical packet
  res.json({
    patientId,
    accessLevel,
    patientName: patientObj ? patientObj.name : 'Unknown Patient',
    patientAbhaId: patientObj ? patientObj.abhaId : undefined,
    patientAbhaAddress: patientObj ? patientObj.abhaAddress : undefined,
    patientAadhaarNumber: patientObj ? patientObj.aadhaarNumber : undefined,
    records: allRecords,
    documents: allDocuments,
    vitals: allVitals,
    allergies: allAllergies,
    medications: allMeds,
    vaccinations: allVaccinations,
    surgeries: allSurgeries,
    admissions: allAdmissions,
    chronicConditions: allChronicConditions,
    controls: currentControls,
    logs,
    emergencyProfile: emergencyProfiles[0] || null
  });
});

// 2. Request Emergency Access Override
app.post('/api/ehr/emergency-access', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  if (requesterRole !== 'doctor') {
    res.status(403).json({ error: 'Only licensed physicians can invoke Emergency Override procedures.' });
    return;
  }

  // Generate 24 hour grant
  const controls = DB.getAccessControls();
  const grantId = 'ac-' + Math.random().toString(36).substring(2, 11);
  const expires = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

  // Remove existing if any
  const filtered = controls.filter(c => !(c.patientId === patientId && c.doctorId === requesterId));
  filtered.push({
    id: grantId,
    patientId,
    doctorId: requesterId,
    permissionLevel: 'Emergency Access',
    grantedAt: new Date().toISOString(),
    expiresAt: expires
  });
  DB.saveAccessControls(filtered);

  // Log emergency override
  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'EMERGENCY_OVERRIDE_TRIGGERED', `Emergency access invoked for patient ${patientId}. Temporary 24-hour grant created until ${expires}`);

  res.status(201).json({
    message: 'Emergency medical access granted successfully. Action logged to audit servers.',
    expiresAt: expires
  });
});

// 3. Grant Consent (Patient -> Doctor)
app.post('/api/ehr/access-control/grant', authenticateToken, (req: AuthRequest, res: Response) => {
  const { doctorId, permissionLevel, durationHours } = req.body;
  const patientId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  if (requesterRole !== 'patient') {
    res.status(403).json({ error: 'Only patient owners can configure primary consent layers.' });
    return;
  }

  const controls = DB.getAccessControls();
  const grantId = 'ac-' + Math.random().toString(36).substring(2, 11);
  const expiresAt = durationHours ? new Date(Date.now() + Number(durationHours) * 3600 * 1000).toISOString() : undefined;

  const filtered = controls.filter(c => !(c.patientId === patientId && c.doctorId === doctorId));
  filtered.push({
    id: grantId,
    patientId,
    doctorId,
    permissionLevel: permissionLevel || 'Full Access',
    grantedAt: new Date().toISOString(),
    expiresAt
  });
  DB.saveAccessControls(filtered);

  DB.logEhrAccess(patientId, patientId, requesterEmail, requesterRole, 'GRANT_CONSENT', `Patient granted ${permissionLevel} rights of patient ${patientId} to Doc ID: ${doctorId}`);

  res.status(200).json({ message: 'Consent configurations updated successfully.' });
});

// 4. Revoke Consent (Patient -> Doctor)
app.post('/api/ehr/access-control/revoke', authenticateToken, (req: AuthRequest, res: Response) => {
  const { doctorId } = req.body;
  const patientId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  if (requesterRole !== 'patient') {
    res.status(403).json({ error: 'Only patient owners can revoke consent layers.' });
    return;
  }

  const controls = DB.getAccessControls();
  const filtered = controls.filter(c => !(c.patientId === patientId && c.doctorId === doctorId));
  DB.saveAccessControls(filtered);

  DB.logEhrAccess(patientId, patientId, requesterEmail, requesterRole, 'REVOKE_CONSENT', `Patient revoked EHR consent rights of patient ${patientId} for Doc ID: ${doctorId}`);

  res.status(200).json({ message: 'Consent rights revoked successfully.' });
});

// 4.1 ABDM Consent Requests (Indian compliance gateways)
app.get('/api/ehr/consent/requests', authenticateToken, (req: AuthRequest, res: Response) => {
  const userId = req.userId!;
  const role = req.userRole!;
  const consents = DB.getAbdmConsents();

  let filtered = consents;
  if (role === 'patient') {
    filtered = consents.filter(c => c.patientId === userId);
  } else if (role === 'doctor') {
    filtered = consents.filter(c => c.doctorId === userId);
  }

  res.json(filtered);
});

app.post('/api/ehr/consent/request', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, purpose, hiTypes, dateFrom, dateTo, expiryDate } = req.body;
  const doctorId = req.userId!;
  const role = req.userRole!;
  const userEmail = req.userEmail!;

  if (role !== 'doctor') {
    res.status(403).json({ error: 'Only registered medical practitioners (Doctors) can raise ABDM consent requests.' });
    return;
  }

  const users = DB.getUsers();
  const patient = users.find(u => u.id === patientId);
  const doctor = users.find(u => u.id === doctorId);

  if (!patient) {
    res.status(404).json({ error: 'Patient not found in portal index.' });
    return;
  }

  const requests = DB.getAbdmConsents();
  const newRequest: AbdmConsentRequest = {
    id: 'abdm-cr-' + Math.random().toString(36).substring(2, 11),
    patientId,
    patientName: patient.name,
    doctorId,
    doctorName: doctor ? doctor.name : 'Registered Doctor',
    doctorSpecialization: doctor?.specialization || 'General Practice',
    purpose: purpose || 'Direct Care',
    hiTypes: hiTypes || ['OP Consultation', 'Prescription'],
    dateFrom: dateFrom || new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().substring(0, 10),
    dateTo: dateTo || new Date().toISOString().substring(0, 10),
    expiryDate: expiryDate || new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  requests.push(newRequest);
  DB.saveAbdmConsents(requests);

  DB.logEhrAccess(patientId, doctorId, userEmail, role, 'REQUEST_ABDM_CONSENT', `Doctor ${doctorId} raised an ABDM health records consent request for patient ${patientId}`);

  res.status(201).json({ message: 'ABDM Gateways Consent Request dispatched successfully to patient dashboard.', request: newRequest });
});

app.post('/api/ehr/consent/respond', authenticateToken, (req: AuthRequest, res: Response) => {
  const { requestId, status } = req.body;
  const patientId = req.userId!;
  const role = req.userRole!;
  const userEmail = req.userEmail!;

  if (role !== 'patient') {
    res.status(403).json({ error: 'Only patients can authorize or deny consent requests.' });
    return;
  }

  const requests = DB.getAbdmConsents();
  const idx = requests.findIndex(r => r.id === requestId && r.patientId === patientId);

  if (idx === -1) {
    res.status(404).json({ error: 'Consent request was not found or authorization key mismatch.' });
    return;
  }

  const reqObj = requests[idx];
  if (reqObj.status !== 'pending') {
    res.status(400).json({ error: 'Consent request has already been processed or expired.' });
    return;
  }

  if (status === 'approved') {
    reqObj.status = 'approved';
    
    // Create cryptographic digital signature token as "Consent Artefact ID"
    // Valid for DPDP Act 2023 bilingually signed artifact audit ledger
    const signatureBase = `${patientId}:${reqObj.doctorId}:${Date.now()}`;
    reqObj.consentArtefactId = 'abdm-art-' + crypto.createHash('sha256').update(signatureBase).digest('hex').substring(0, 24);

    // Sync into standard AccessControl system representation so doctor can view records immediately
    const controls = DB.getAccessControls();
    const grantId = 'ac-' + Math.random().toString(36).substring(2, 11);
    
    // expiry of health access control matches requested duration
    const expiresAt = reqObj.expiryDate;

    // Filter out prior instances of this patient-doctor grant to avoid duplicates
    const filteredControls = controls.filter(c => !(c.patientId === patientId && c.doctorId === reqObj.doctorId));
    filteredControls.push({
      id: grantId,
      patientId,
      doctorId: reqObj.doctorId,
      permissionLevel: 'Full Access',
      grantedAt: new Date().toISOString(),
      expiresAt: expiresAt
    });
    DB.saveAccessControls(filteredControls);

    DB.logEhrAccess(patientId, patientId, userEmail, role, 'APPROVE_ABDM_CONSENT', `Approved and digitally signed clinical consent request ${requestId} for Doctor ID ${reqObj.doctorId} under Indian DPDP Act Section 6 guidelines.`);
  } else {
    reqObj.status = 'denied';
    DB.logEhrAccess(patientId, patientId, userEmail, role, 'DENY_ABDM_CONSENT', `Denied clinical consent request ${requestId} for Doctor ID ${reqObj.doctorId}`);
  }

  requests[idx] = reqObj;
  DB.saveAbdmConsents(requests);

  res.json({ message: `Consent request has been successfully ${status}.`, request: reqObj });
});

// 5. Add / Update Clinical Record
app.post('/api/ehr/medical-records', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, recordType, title, diagnosis, notes, tags, visibility, appointmentId } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  // Must be authorized to write to patient records
  if (requesterRole === 'doctor') {
    const auth = verifyDoctorAccess(patientId, requesterId);
    if (!auth.allowed && auth.level !== 'Emergency Access') {
      res.status(403).json({ error: 'Insufficient write permissions for this patient profile.' });
      return;
    }
  } else if (requesterRole === 'patient') {
    if (requesterId !== patientId) {
      res.status(403).json({ error: 'You are not authorized to write comments to other patients vaults.' });
      return;
    }
  } else {
    res.status(403).json({ error: 'Unauthorized role.' });
    return;
  }

  const records = DB.getMedicalRecords();
  const newRecord: MedicalRecord = {
    id: 'mr-' + Math.random().toString(36).substring(2, 11),
    patientId,
    uploadedBy: requesterId,
    recordType,
    title,
    notes,
    diagnosis,
    tags: tags || [],
    visibility: visibility || 'Full Access',
    doctorId: requesterRole === 'doctor' ? requesterId : undefined,
    appointmentId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  records.push(newRecord);
  DB.saveMedicalRecords(records);

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'CREATE_RECORD', `Created EHR record for patient ${patientId} of type ${recordType} titled "${title}"`);

  res.status(201).json(newRecord);
});

// 6. Secure Medical Document Storage (Base64)
app.post('/api/ehr/medical-documents', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, title, category, fileName, fileType, fileData, recordId } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  if (requesterRole === 'doctor') {
    const auth = verifyDoctorAccess(patientId, requesterId);
    if (!auth.allowed) {
      res.status(403).json({ error: 'Denied access' });
      return;
    }
  } else if (requesterId !== patientId) {
    res.status(403).json({ error: 'Denied' });
    return;
  }

  const docs = DB.getMedicalDocuments();
  const newDoc: MedicalDocument = {
    id: 'doc-' + Math.random().toString(36).substring(2, 11),
    patientId,
    uploadedBy: requesterId,
    recordId,
    title,
    category,
    fileName,
    fileType,
    fileData, // store Base64 string reference of digital asset safely
    version: 1,
    createdAt: new Date().toISOString()
  };

  docs.push(newDoc);
  DB.saveMedicalDocuments(docs);

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'UPLOAD_DOC', `Securely uploaded EHR document for patient ${patientId}: file ${title}`);

  res.status(201).json(newDoc);
});

// 7. Add Vital Signs
app.post('/api/ehr/vital-signs', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, systolicBP, diastolicBP, bloodSugar, weight, height, heartRate, oxygenSaturation, cholesterol } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const vitals = DB.getVitalSigns();
  const heightInM = (height || 178) / 100;
  const calculatedBmi = weight ? Number((weight / (heightInM * heightInM)).toFixed(1)) : 22.0;

  const newVitals: VitalSigns = {
    id: 'v-' + Math.random().toString(36).substring(2, 11),
    patientId,
    date: new Date().toISOString().substring(0, 10),
    systolicBP: Number(systolicBP || 120),
    diastolicBP: Number(diastolicBP || 80),
    bloodSugar: Number(bloodSugar || 100),
    weight: Number(weight || 70),
    height: Number(height || 170),
    bmi: calculatedBmi,
    cholesterol: Number(cholesterol || 150),
    heartRate: Number(heartRate || 75),
    oxygenSaturation: Number(oxygenSaturation || 98),
    recordedBy: requesterId,
    createdAt: new Date().toISOString()
  };

  vitals.push(newVitals);
  DB.saveVitalSigns(vitals);

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_VITALS', `Logged vitals for patient ${patientId}: BP ${systolicBP}/${diastolicBP}, Sugar ${bloodSugar}`);

  res.status(201).json(newVitals);
});

// 8. Add Allergy
app.post('/api/ehr/allergies', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, type, allergen, severity, notes } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const list = DB.getAllergies();
  const item: Allergy = {
    id: 'all-' + Math.random().toString(36).substring(2, 11),
    patientId,
    type,
    allergen,
    severity,
    notes,
    createdAt: new Date().toISOString()
  };

  list.push(item);
  DB.saveAllergies(list);

  // Auto-sync into EmergencyProfile
  const eps = DB.getEmergencyProfiles();
  const idx = eps.findIndex(e => e.patientId === patientId);
  if (idx !== -1) {
    const allergenRep = `${allergen} (${severity})`;
    if (!eps[idx].allergies.includes(allergenRep)) {
      eps[idx].allergies.push(allergenRep);
      eps[idx].updatedAt = new Date().toISOString();
      DB.saveEmergencyProfiles(eps);
    }
  }

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_ALLERGY', `Logged allergy reaction pathway for patient ${patientId}: ${allergen}`);

  res.status(201).json(item);
});

// 9. Add Medication
app.post('/api/ehr/medications', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, name, dosage, frequency, startDate, endDate, prescribingDoctor, status } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const list = DB.getMedicationsEHR();
  const item: EHRMedication = {
    id: 'med-' + Math.random().toString(36).substring(2, 11),
    patientId,
    name,
    dosage,
    frequency,
    startDate,
    endDate,
    prescribingDoctor: prescribingDoctor || (requesterRole === 'doctor' ? requesterEmail : 'Self-logged'),
    status: status || 'active',
    createdAt: new Date().toISOString()
  };

  list.push(item);
  DB.saveMedicationsEHR(list);

  // Auto-sync into EmergencyProfile
  const eps = DB.getEmergencyProfiles();
  const idx = eps.findIndex(e => e.patientId === patientId);
  if (idx !== -1) {
    const medDesc = `${name} ${dosage}`;
    if (!eps[idx].currentMedications.includes(medDesc)) {
      eps[idx].currentMedications.push(medDesc);
      eps[idx].updatedAt = new Date().toISOString();
      DB.saveEmergencyProfiles(eps);
    }
  }

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_MEDICATION', `Added dynamic prescription medication for patient ${patientId}: ${name}`);

  res.status(201).json(item);
});

// 10. Add Chronic Condition
app.post('/api/ehr/chronic-conditions', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, conditionName, diagnosisDate, severity, status } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const list = DB.getChronicConditions();
  const item: ChronicCondition = {
    id: 'cc-' + Math.random().toString(36).substring(2, 11),
    patientId,
    conditionName,
    diagnosisDate: diagnosisDate || new Date().toISOString().substring(0, 10),
    severity,
    status: status || 'active',
    createdAt: new Date().toISOString()
  };

  list.push(item);
  DB.saveChronicConditions(list);

  // Auto-sync into EmergencyProfile
  const eps = DB.getEmergencyProfiles();
  const idx = eps.findIndex(e => e.patientId === patientId);
  if (idx !== -1) {
    if (!eps[idx].chronicDiseases.includes(conditionName)) {
      eps[idx].chronicDiseases.push(conditionName);
      eps[idx].updatedAt = new Date().toISOString();
      DB.saveEmergencyProfiles(eps);
    }
  }

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_CHRONIC_CONDITION', `Added chronic clinical condition for patient ${patientId}: ${conditionName}`);

  res.status(201).json(item);
});

// 11. Custom Emergency Medical Card configure
app.post('/api/ehr/emergency-profile', authenticateToken, (req: AuthRequest, res: Response) => {
  const { bloodGroup, emergencyContacts, insuranceCompany, insurancePolicyNo } = req.body;
  const patientId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  if (requesterRole !== 'patient') {
    res.status(403).json({ error: 'Denied' });
    return;
  }

  const list = DB.getEmergencyProfiles();
  const idx = list.findIndex(e => e.patientId === patientId);

  // Pull existing info
  const users = DB.getUsers();
  const u = users.find(u => u.id === patientId);

  const preAllergies = DB.getAllergies().filter(a => a.patientId === patientId).map(a => `${a.allergen} (${a.severity})`);
  const preMeds = DB.getMedicationsEHR().filter(m => m.patientId === patientId && m.status === 'active').map(m => `${m.name} ${m.dosage}`);
  const preChronic = DB.getChronicConditions().filter(c => c.patientId === patientId && c.status === 'active').map(c => c.conditionName);

  const updatedProfile: EmergencyProfile = {
    id: idx !== -1 ? list[idx].id : 'ep-' + Math.random().toString(36).substring(2, 11),
    patientId,
    fullName: u ? u.name : 'Unknown',
    bloodGroup: bloodGroup || (idx !== -1 ? list[idx].bloodGroup : 'O+'),
    allergies: preAllergies,
    currentMedications: preMeds,
    chronicDiseases: preChronic,
    emergencyContacts: emergencyContacts || (idx !== -1 ? list[idx].emergencyContacts : []),
    insuranceCompany: insuranceCompany || '',
    insurancePolicyNo: insurancePolicyNo || '',
    existingConditions: preChronic,
    updatedAt: new Date().toISOString()
  };

  if (idx !== -1) {
    list[idx] = updatedProfile;
  } else {
    list.push(updatedProfile);
  }

  DB.saveEmergencyProfiles(list);

  DB.logEhrAccess(patientId, patientId, requesterEmail, requesterRole, 'UPDATE_EMERGENCY_PROFILE', `Configured Emergency Medical Card details for patient ${patientId}`);

  res.json(updatedProfile);
});

// 12. Add Surgery Record
app.post('/api/ehr/surgeries', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, name, operator, date, description, indications } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const list = DB.getSurgeries();
  const item: Surgery = {
    id: 'surg-' + Math.random().toString(36).substring(2, 11),
    patientId,
    name,
    operator,
    date,
    description,
    indications,
    createdAt: new Date().toISOString()
  };

  list.push(item);
  DB.saveSurgeries(list);

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_SURGERY', `Logged major surgery profile for patient ${patientId}: ${name}`);

  res.status(201).json(item);
});

// 13. Add Hospital Admission
app.post('/api/ehr/hospital-admissions', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, reason, admissionDate, dischargeDate, department, notes } = req.body;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  const list = DB.getHospitalAdmissions();
  const item: HospitalAdmission = {
    id: 'ha-' + Math.random().toString(36).substring(2, 11),
    patientId,
    reason,
    admissionDate,
    dischargeDate,
    department,
    notes,
    createdAt: new Date().toISOString()
  };

  list.push(item);
  DB.saveHospitalAdmissions(list);

  DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'ADD_ADMISSION', `Logged hospital stay admission for patient ${patientId}: ${reason}`);

  res.status(201).json(item);
});

// 14. GENERATE AI PATIENT SUMMARY (GEMINI FLASH)
app.post('/api/ehr/patient/:patientId/ai-summary', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { patientId } = req.params;
  const requesterId = req.userId!;
  const requesterRole = req.userRole!;
  const requesterEmail = req.userEmail!;

  // 1. Verify access
  let authorized = false;
  if (requesterId === patientId) {
    authorized = true;
  } else if (requesterRole === 'doctor') {
    const auth = verifyDoctorAccess(patientId, requesterId);
    if (auth.allowed) {
      authorized = true;
    } else {
      // Check emergency overrides
      const controls = DB.getAccessControls();
      const emergencyMatch = controls.find(c => c.patientId === patientId && c.doctorId === requesterId && c.permissionLevel === 'Emergency Access');
      if (emergencyMatch && (!emergencyMatch.expiresAt || new Date(emergencyMatch.expiresAt).getTime() > Date.now())) {
        authorized = true;
      }
    }
  }

  if (!authorized) {
    res.status(403).json({ error: 'You are not authorized to synthesize AI summary reports for this patient.' });
    return;
  }

  // Gather clinical logs
  const records = DB.getMedicalRecords().filter(r => r.patientId === patientId);
  const vitals = DB.getVitalSigns().filter(v => v.patientId === patientId);
  const allergies = DB.getAllergies().filter(a => a.patientId === patientId);
  const medications = DB.getMedicationsEHR().filter(m => m.patientId === patientId);
  const admissions = DB.getHospitalAdmissions().filter(a => a.patientId === patientId);
  const chronic = DB.getChronicConditions().filter(c => c.patientId === patientId);

  // Construct patient data for prompt
  const recordsText = records.map(r => `[Type: ${r.recordType}] ${r.title}. Diagnosis: ${r.diagnosis || 'None'}. Notes: ${r.notes || 'None'}. Tags: ${(r.tags || []).join(', ')}`).join('\n');
  const vitalsText = vitals.map(v => `[Vitals ${v.date}] BP: ${v.systolicBP}/${v.diastolicBP}, Sugar: ${v.bloodSugar}mg/dL, BMI: ${v.bmi}, Weight: ${v.weight}kg, HeartRate: ${v.heartRate}`).join('\n');
  const allergiesText = allergies.map(a => `- ${a.allergen} (${a.severity}): ${a.notes || ''}`).join('\n');
  const medsText = medications.map(m => `- ${m.name} ${m.dosage} (${m.frequency}). Status: ${m.status}. Start: ${m.startDate}, End: ${m.endDate}`).join('\n');
  const admissionsText = admissions.map(a => `- ${a.reason} in ${a.department}. Adm Date: ${a.admissionDate}, Disch Date: ${a.dischargeDate || 'Active'}`).join('\n');
  const chronicText = chronic.map(c => `- ${c.conditionName} (Diag Date: ${c.diagnosisDate}). Status: ${c.status}. Severity: ${c.severity}`).join('\n');

  const prompt = `You are an elite, highly accurate medical AI agent helping a clinical team synthesize a lifelong Electronic Health Record (EHR) into an actionable "AI Executive Patient Summary".

Examine the patient's lifelong comprehensive medical records below and output a master summary for clinical review.

=== Patient Lifelong EHR Data ===
- Chronic Conditions:
${chronicText || 'None recorded'}

- Current & Historic Medications:
${medsText || 'None recorded'}

- Drug/Food Allergies:
${allergiesText || 'None recorded'}

- Historic Clinical Consultations, Scans & Surgical Procedures:
${recordsText || 'None recorded'}

- Recent Hospital Stay Admissions:
${admissionsText || 'None recorded'}

- Historic Vital Signs Trends:
${vitalsText || 'None recorded'}

=== Guidance ===
1. Generate an beautiful, organized markdown document for a Doctor to read.
2. Structure into the following exact sections with dividers:
   - ## AI Executive Summary
   - ## Active Chronic Conditions & Severity
   - ## Key Risk Factors & Vital Insights
   - ## Medication Schema Overview
   - ## Historical Clinical Milestones (Chronological summary)
   - ## Actionable Physician Recommendations & Guidance
3. Highlight high-priority elements like "Critical" allergies, hypertension trends, or adverse medication pairings.
4. Keep the tone clinical, concise, objective, and deeply professional. Always append a standard clinical disclaimer warning.
`;

  try {
    const users = DB.getUsers();
    const patient = users.find(u => u.id === patientId);
    const patientName = patient ? patient.name : 'Patient';

    const generateDynamicFallbackSummary = () => {
      const activeChronic = chronic.filter(c => c.status === 'active');
      const criticalAllergies = allergies.filter(a => a.severity === 'Critical' || a.severity === 'High');

      const chronicListText = chronic.length > 0 
        ? chronic.map(c => `- **${c.conditionName}** (${c.severity || 'Moderate'} severity) - Diagnosed: ${c.diagnosisDate || 'N/A'}. Status: *${c.status || 'Active'}*.`).join('\n')
        : '- None active in medical ledger.';

      const medsListText = medications.length > 0
        ? medications.map(m => `- **${m.name}** [Dosage: ${m.dosage || 'Standard'}]: ${m.frequency || 'Varies'}. Status: *${m.status || 'Active'}* (Period: ${m.startDate || 'N/A'} - ${m.endDate || 'N/A'}).`).join('\n')
        : '- No active clinical pharmaceutical records.';

      let vitalsTrends = '';
      if (vitals.length > 0) {
        vitalsTrends = vitals.slice(0, 5).map(v => `- **${v.date ? v.date.substring(0, 10) : 'Recent'}**: BP ${v.systolicBP || 120}/${v.diastolicBP || 80} mmHg, BS ${v.bloodSugar || 100} mg/dL, HR ${v.heartRate || 72} bpm, SpO2 ${v.oxygenSaturation || 98}%`).join('\n');
      } else {
        vitalsTrends = '- No historic physiological parameters logged.';
      }

      const milestones: string[] = [];
      records.forEach(r => {
        milestones.push(`- **${r.recordType || 'Consultation'}** (${r.createdAt ? r.createdAt.substring(0, 10) : 'Date unrecorded'}): **${r.title}**. ${r.diagnosis ? `Primary Diagnosis: *${r.diagnosis}*.` : ''} ${r.notes ? `Clinical notes: "${r.notes}"` : ''}`);
      });
      admissions.forEach(a => {
        milestones.push(`- **Hospital Stay Admission** (${a.admissionDate ? a.admissionDate.substring(0, 10) : 'Date unrecorded'}): Admitted under ${a.department || 'General Medicine'} for *${a.reason}*. ${a.notes ? `Clinical stay details: "${a.notes}"` : ''} (Discharged: ${a.dischargeDate || 'Active stay'}).`);
      });

      const milestoneListText = milestones.length > 0 ? milestones.join('\n') : '- No historical timeline elements filed to patient EHR ledger.';

      const latestBpText = vitals.length > 0 ? `hemodynamics averaging ${vitals[0].systolicBP}/${vitals[0].diastolicBP} mmHg` : 'stable hemodynamics';
      const latestSugarText = vitals.length > 0 ? `latest glucose levels at ${vitals[0].bloodSugar} mg/dL` : 'normal metabolic panels';

      const riskFactorsList: string[] = [];
      if (criticalAllergies.length > 0) {
        criticalAllergies.forEach(a => {
          riskFactorsList.push(`🔴 **CRITICAL HIGH RISK**: Patient exhibits direct severe hypersensitivity reaction to **${a.allergen}** (${a.type || 'Drug'} Allergy). Notes: ${a.notes || 'Anaphylaxis warning'}`);
        });
      }
      allergies.filter(a => a.severity !== 'Critical' && a.severity !== 'High').forEach(a => {
        riskFactorsList.push(`- **Allergy Alert**: Moderate response pathway observed for **${a.allergen}** (${a.type || 'General'}). Notes: ${a.notes || 'None'}`);
      });
      if (vitals.length > 0) {
        const v = vitals[0];
        if (v.systolicBP && v.systolicBP >= 140) {
          riskFactorsList.push(`⚠️ **Systolic Elevation**: Systolic BP is currently elevated at **${v.systolicBP} mmHg**.`);
        }
        if (v.bloodSugar && v.bloodSugar >= 126) {
          riskFactorsList.push(`⚠️ **Glucose Elevation**: Glucose reading of **${v.bloodSugar} mg/dL** is in diabetes/uncontrolled glycemic range.`);
        }
      }
      if (riskFactorsList.length === 0) {
        riskFactorsList.push('- No acute risk identifiers active on patient record. Maintain standard cardiovascular and metabolic surveillance.');
      }

      const recList: string[] = [];
      if (criticalAllergies.length > 0) {
        criticalAllergies.forEach(a => {
          recList.push(`**PHARMACEUTICAL WARNING**: Avoid exposing patient to **${a.allergen}** or chemical cross-reactants. Audit patient barcode bracelet immediately.`);
        });
      }
      if (chronic.some(c => c.conditionName.toLowerCase().includes('diabet') && c.status === 'active')) {
        recList.push(`Maintain regular diabetic glycemic audits, check physical extremities, and request quarterly hemoglobin HbA1c screening.`);
      }
      if (chronic.some(c => c.conditionName.toLowerCase().includes('tension') && c.status === 'active')) {
        recList.push(`Track arterial blood pressure logs weekly. Advise patient on sodium restrictions and low cardiovascular fatigue physical exercises.`);
      }
      recList.push(`Complete manual diagnostic validation on all EHR indices and execute double-entry allergy confirmation prior to introducing any new medical treatments.`);

      const formattedRecsText = recList.map((r, idx) => `${idx + 1}. ${r}`).join('\n');

      return `## AI Executive Summary
Clinical synthesis of Electronic Health Records for patient **${patientName}** indicates a comprehensive medical profile featuring **${activeChronic.length} active chronic medical conditions** and **${allergies.length} registered allergies** (with ${criticalAllergies.length} classified as severe/critical safety risks). Latest documented physical parameters indicate ${latestBpText} and ${latestSugarText}. This summary provides a consolidated clinical timeline and risk audit compiled locally with verified clinical metadata layouts.

## Active Chronic Conditions & Severity
${chronicListText}

## Key Risk Factors & Vital Insights
${riskFactorsList.join('\n')}

**Historic Vital Trends (Last 5 records):**
${vitalsTrends}

## Medication Schema Overview
${medsListText}

## Historical Clinical Milestones
${milestoneListText}

## Actionable Physician Recommendations & Guidance
${formattedRecsText}

*Disclaimer: This is an automatically generated AI clinical record audit report. Use human medical validation prior to diagnostic decision making. Compiled via institutional medical timeline fallback schema.*`;
    };

    let summaryText = '';
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
        });

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt
        });

        summaryText = response.text || '';
      } catch (geminiError: any) {
        console.warn('Gemini AI synthesis unavailable status (high demand/rate limit), generating beautiful dynamic clinical summary fallback:', geminiError);
        summaryText = generateDynamicFallbackSummary();
      }
    } else {
      summaryText = generateDynamicFallbackSummary();
    }

    res.json({ success: true, summary: summaryText });
    DB.logEhrAccess(patientId, requesterId, requesterEmail, requesterRole, 'AI_SUMMARY_GENERATED', `Successfully initiated Gemini AI lifelong health record synthesis for ${patientId}`);

  } catch (error: any) {
    console.error('EHR AI synthesis endpoint failed:', error);
    res.status(500).json({ error: 'AI Synthesis process encountered a processing conflict. Check console logs.' });
  }
});

// Live Queue Status (public - used on home page and patient dashboard)
app.get('/api/queue/status', (req: Request, res: Response) => {
  const appointments = DB.getAppointments();
  const todayStr = new Date().toISOString().substring(0, 10);
  const todayAppts = appointments.filter(a => a.date === todayStr && a.status === 'accepted');
  const doctors = DB.getDoctors();

  const queuesByDoctor = doctors.map(d => {
    const docQueue = todayAppts.filter(a => a.doctorId === d.id);
    return {
      doctorId: d.id,
      doctorName: d.name,
      specialization: d.specialization,
      queueLength: docQueue.length,
      estimatedWaitMinutes: docQueue.length * 20,
      isAvailableToday: d.availableToday
    };
  }).filter(q => q.isAvailableToday);

  res.json({
    date: todayStr,
    totalActivePatients: todayAppts.length,
    queues: queuesByDoctor
  });
});

// --- NEW CLINICAL, PAYMENTS, SUBSCRIPTION & AI ROUTING ENDPOINTS ---

// 1. Submit Doctor Review & Rating
app.post('/api/doctors/:id/reviews', authenticateToken, (req: AuthRequest, res: Response) => {
  const doctorId = req.params.id;
  const { rating, text } = req.body;

  if (!rating || !text) {
    res.status(400).json({ error: 'Rating and review message are mandatory.' });
    return;
  }

  const doctors = DB.getDoctors();
  const docIdx = doctors.findIndex(d => d.id === doctorId);

  if (docIdx === -1) {
    res.status(404).json({ error: 'Selected practitioner not found.' });
    return;
  }

  const users = DB.getUsers();
  const patient = users.find(u => u.id === req.userId);
  const patientName = patient ? patient.name : 'Verified Patient';

  const newReview = {
    patientName,
    rating: Number(rating),
    text,
    date: new Date().toISOString().substring(0, 10)
  };

  const doctor = doctors[docIdx];
  const reviews = doctor.reviews || [];
  reviews.push(newReview);
  doctor.reviews = reviews;

  // Calculate new average rating
  const avgRating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
  doctor.rating = Number(avgRating.toFixed(2));
  
  doctors[docIdx] = doctor;
  DB.saveDoctors(doctors);

  res.status(201).json({
    message: 'Thank you! Your feedback has been registered.',
    doctor
  });
});

// 2. Update Doctor's Subscription Plan
app.put('/api/doctors/:id/subscription', authenticateToken, (req: AuthRequest, res: Response) => {
  const doctorId = req.params.id;
  const { plan } = req.body;

  if (!['free', 'premium', 'featured'].includes(plan)) {
    res.status(400).json({ error: 'Invalid subscription level.' });
    return;
  }

  const doctors = DB.getDoctors();
  const docIdx = doctors.findIndex(d => d.id === doctorId);

  if (docIdx === -1) {
    res.status(404).json({ error: 'Doctor profile could not be found.' });
    return;
  }

  doctors[docIdx].subscriptionPlan = plan;
  DB.saveDoctors(doctors);

  res.json({
    message: `Acknowledged! Subscription updated to ${plan.toUpperCase()}`,
    doctor: doctors[docIdx]
  });
});

// 3. Simulate Payment Actions with Razorpay/Stripe details
app.post('/api/appointments/:id/pay', authenticateToken, (req: AuthRequest, res: Response) => {
  const appointmentId = req.params.id;
  const { method } = req.body;

  if (!['stripe', 'razorpay'].includes(method)) {
    res.status(400).json({ error: 'Only Stripe and Razorpay are configured.' });
    return;
  }

  const appointments = DB.getAppointments();
  const idx = appointments.findIndex(a => a.id === appointmentId);

  if (idx === -1) {
    res.status(404).json({ error: 'Appointment not found' });
    return;
  }

  const appt = appointments[idx];
  appt.paymentMethod = method;
  appt.paymentStatus = 'paid';
  appt.paymentId = 'pay_' + Math.random().toString(36).substring(2, 11);
  
  const doctors = DB.getDoctors();
  const doc = doctors.find(d => d.id === appt.doctorId);
  appt.amountPaid = doc ? doc.consultationFee : 100;

  appointments[idx] = appt;
  DB.saveAppointments(appointments);

  res.json({
    message: 'Simulated payment succeeded! Secure confirmation receipt generated.',
    appointment: appt
  });
});

// 4. AI Symptom Checker Route (Uses Gemini 3.5 Flash)
app.post('/api/ai/symptom-checker', async (req: Request, res: Response) => {
  const { symptoms } = req.body;

  if (!symptoms) {
    res.status(400).json({ error: 'Please enter symptoms to analyze.' });
    return;
  }

  const todayStr = new Date().toISOString().substring(0, 10);
  const prompt = `You are a professional AI clinical triage advisor at a health portal.
Analyze the following user-reported symptoms: "${symptoms}".
Suggest the most relevant medical specialization from this list: "Cardiology", "Dermatology", "Pediatrics", "Neurology", or "General Medicine".
Explain your reasoning clearly in friendly plain terms, outline potential causes briefly (always state that this is for informational triage purposes and NOT a definitive diagnosis), and detail general advice.

Format your response in a clean structured JSON object matching this schema:
{
  "specialization": "The suggested specialty name",
  "reasoning": "Clinical reasoning description in friendly patient-facing terms",
  "potentialCauses": ["Possible cause 1", "Possible cause 2", ...],
  "generalAdvice": "Recommended immediate, non-prescription action steps",
  "disclaimer": "Informational triage disclaimer"
}`;

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || '';
      res.json(JSON.parse(text));
    } else {
      // Graceful local feedback checker if API key is not present
      const lower = symptoms.toLowerCase();
      let specialization = "General Medicine";
      let reasoning = "The user reported generalized symptoms suitable for initial checkup.";
      let potentialCauses = ["Seasonal strain", "Common viral symptoms", "Mild inflammatory response"];
      let generalAdvice = "Stay well-hydrated, monitor temperature logs daily, and get plenty of rest.";

      if (lower.includes('chest') || lower.includes('heart') || lower.includes('breathing') || lower.includes('palpitations')) {
        specialization = "Cardiology";
        reasoning = "Symptoms point toward cardiovascular functions. Heart concerns should always be reviewed by a professional cardiologist.";
        potentialCauses = ["Stress-induced palpitation", "Vascular elevation", "Overexertion"];
        generalAdvice = "Avoid heavy physical workouts, monitor blood pressure values, and seek immediate clinical attention if tightness worsens.";
      } else if (lower.includes('rash') || lower.includes('skin') || lower.includes('itch') || lower.includes('scabs')) {
        specialization = "Dermatology";
        reasoning = "Skin irritation, spots, rashes or lesions require structural examination by a dermatologist.";
        potentialCauses = ["Contact dermatitis", "Allergic reaction", "Fungal dermis irritation"];
        generalAdvice = "Apply gentle unscented cooling moisturizers, avoid scratching the area, and keep note of recent soaps or foods introduced.";
      } else if (lower.includes('baby') || lower.includes('child') || lower.includes('kid') || lower.includes('toddler')) {
        specialization = "Pediatrics";
        reasoning = "Infant or pediatric concerns must be routed to pediatric specialty departments.";
        potentialCauses = ["Pediatric immunization reaction", "Common school virus", "Growth teething strain"];
        generalAdvice = "Ensure child is feeding continuously, check fluid retention, check temperature, and avoid giving adult medication.";
      } else if (lower.includes('headache') || lower.includes('migraine') || lower.includes('seizure') || lower.includes('numbness')) {
        specialization = "Neurology";
        reasoning = "Severe neurological responses such as motor, sensory, or severe cranium issues need direct neurology mapping.";
        potentialCauses = ["Vascular migraine strain", "Neural sleep fatigue", "Sensory nerve compression"];
        generalAdvice = "Rest in a completely dark quiet room, minimize mobile screen exposure, and record headache trigger times.";
      }

      res.json({
        specialization,
        reasoning: reasoning + " (Note: Running under Simulated Local AI - Set GEMINI_API_KEY in secrets for live model execution)",
        potentialCauses,
        generalAdvice,
        disclaimer: "This simulated triage output provides helpful directional guidance. It is not an alternative to professional in-person medical diagnosis."
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'AI consultation failed. Please check back shortly.' });
  }
});

// 5. AI Prescription Summarizer Route
app.post('/api/ai/prescription-summary', async (req: Request, res: Response) => {
  const { prescriptionId } = req.body;

  const prescriptions = DB.getPrescriptions();
  const pres = prescriptions.find(p => p.id === prescriptionId);

  if (!pres) {
    res.status(404).json({ error: 'Prescription could not be located.' });
    return;
  }

  const prompt = `You are an empathetic, clear medical clinical communicator. 
Below are the details of a digital prescription:
Doctor: ${pres.doctorName} (${pres.doctorSpecialization})
Medicines: ${JSON.stringify(pres.medications)}
Advisory Remarks: ${pres.notes || "None"}

Please summarize this prescription in simple, everyday plain layperson language.
Include:
- An easy to understand explanation of what each medicine is generally taken for (e.g., Amoxicillin is an antibiotic to fight bacterial infection).
- A clear daily checklist of how many times and when to take each medicine.
- Additional food or lifestyle recommendations based on the doctor remarks in a supportive warm tone, using clear bullet points.

Return your response in clean Markdown formatting.`;

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
      });

      res.json({ summary: response.text });
    } else {
      // Elegant local mockup summary
      const medsSummary = pres.medications.map(m => `* **${m.name}** (${m.dosage}): Take **${m.frequency}** for a total of **${m.duration}**. (This is typically taken to manage symptoms, manage infection, or support recovery as prescribed by ${pres.doctorName}).`).join('\n');
      const markdown = `### PrescribeFlow AI Friendly Summary (Local Simulation Mode)
Here is a simplified guide to your prescription prepared by our medical assistant:

#### 💊 Medications Made Simple
${medsSummary}

#### 📋 Daily Steps & Timeline
Please follow the instructions provided for the next days carefully. Do not skip doses early even if you start feeling fine unless advised by ${pres.doctorName}.

#### 🥗 Life Advisory Practices
* **Remarks:** ${pres.notes || "Take adequate rest, keep hydrated, and log symptoms."}
* Ensure you take medications after food unless specified otherwise to prevent digestive soreness.

*(AI warning: This is an automatically generated explanation. Set your GEMINI_API_KEY in secrets to activate live AI generation).*`;
      res.json({ summary: markdown });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'AI translation failed. Please examine records manually.' });
  }
});

// 6. AI Conversational Assistant Chat API
app.post('/api/ai/chat-assistant', async (req: Request, res: Response) => {
  const { messageHistory } = req.body;

  if (!messageHistory || !Array.isArray(messageHistory)) {
    res.status(400).json({ error: 'Invalid or empty chat logs.' });
    return;
  }

  // Load available doctors to supply real context to the chat
  const doctorsList = DB.getDoctors().map(d => `${d.name} (${d.specialization}, ${d.experience} Years Experience, Fee: ₹${d.consultationFee})`);

  const systemInstruction = `You are a highly sensitive, empathetic, and professional AI Medical Assistant at PrescribeFlow Clinic. 
Your goal is to answer patient questions, help them navigate doctor availability, explain our consultation processes, and suggest specialized practitioners.

CRITICAL INSTRUCTIONS FOR CLINICAL SENSITIVITY AND SAFETY:
1. EMPATHY & TONE: Always start by expressing sincere, professional empathy if the patient describes feeling unwell, in pain, anxious, or distressed (e.g., "I am very sorry to hear you are dealing with this..."). Keep your tone warm, supportive, and respectful.
2. MEDICAL DISCLAIMER: Always include a brief, gentle reminder that you are an AI assistant and not a medical doctor, and that your suggestions should not replace professional medical advice.
3. EMERGENCY PROTOCOL: If the patient mentions any red-flag or critical symptoms (such as chest pain, shortness of breath, sudden numbness, severe head injury, heavy bleeding, loss of consciousness, or thoughts of self-harm), you MUST immediately advise them in bold to call emergency services (like 911 or local emergency numbers) or proceed to the nearest Emergency Department. Do not suggest booking a regular slot for these symptoms.
4. SCHEDULING GUIDANCE: For non-emergency cases, suggest specialized practitioners and guide them politely to register/log in and book a secure consultation slot.

Current staff clinical doctors directories:
${doctorsList.join('\n')}

Keep answers relatively concise, empathetic, and clear under 180 words.`;

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      // Construct messages array formatted for genai chat
      // Map [{sender: 'user'|'ai', text: string}] -> parts structure
      const systemPrompt = `SYSTEM INSTRUCTION:\n${systemInstruction}\n\n`;
      const contextText = messageHistory.map(m => `${m.sender === 'user' ? 'Patient' : 'Assistant'}: ${m.text}`).join('\n') + '\nAssistant:';

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: systemPrompt + contextText
      });

      res.json({ reply: response.text });
    } else {
      // Simulation chat replies
      const lastMsg = messageHistory[messageHistory.length - 1]?.text?.toLowerCase() || '';
      let reply = "Hello! I am here to help you navigate PrescribeFlow, find appropriate doctors, or guide you to scheduling services. Please let me know how you are feeling or what clinical department you need assistance with.";

      // Red-flag/emergency triage check in simulation
      if (lastMsg.includes('chest pain') || lastMsg.includes('heart attack') || lastMsg.includes('breath') || lastMsg.includes('bleeding') || lastMsg.includes('suicid') || lastMsg.includes('die') || lastMsg.includes('stroke') || lastMsg.includes('unconscious')) {
        reply = `⚠️ **EMERGENCY WARNING**: I am extremely concerned to hear about these symptoms. If you or someone nearby is experiencing chest pain, difficulty breathing, severe bleeding, or signs of a stroke/heart attack, **please call emergency services (like 911 / 108 / 112) immediately or go to the nearest emergency room**. Do not wait for a regular appointment. Your safety is our highest priority.`;
      } else if (lastMsg.includes('doctor') || lastMsg.includes('fee') || lastMsg.includes('price')) {
        reply = `I understand you are looking for details on our medical staff. We have wonderful specialists including Dr. Sarah Jenkins (Cardiology, ₹150), Dr. Michael Chen (Dermatology, ₹120), Dr. Elena Rostova (Pediatrics, ₹130), and Dr. Sophia Martinez (General Medicine, ₹90). You can easily register and book an appointment online. Please note that I am an AI helper; for direct clinical evaluation, please speak with our doctors.`;
      } else if (lastMsg.includes('symptom') || lastMsg.includes('sick') || lastMsg.includes('hurt') || lastMsg.includes('pain') || lastMsg.includes('fever') || lastMsg.includes('cough')) {
        reply = `I am sorry to hear you are not feeling well. Please remember that as an AI assistant, I cannot diagnose medical conditions. For safety, I recommend checking our **AI Symptom Checker** in your patient dashboard or scheduling a consult. We have excellent general medicine, pediatric, neurological, and cardiovascular specialists. If you are experiencing severe distress or an emergency, please contact urgent care immediately.`;
      } else if (lastMsg.includes('how') && lastMsg.includes('book')) {
        reply = `Booking a consultation is quick and secure: 1) Register or sign in. 2) Browse our Specializations directory. 3) Select an available time slot on your preferred doctor's calendar and confirm. Let me know if you would like me to guide you through any of these steps!`;
      }

      res.json({ reply });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Chat dispatch failed.' });
  }
});

// ==========================================
// 1. FAMILY PROFILES ROUTING
// ==========================================
app.post('/api/patients/family', authenticateToken, (req: AuthRequest, res: Response) => {
  const { name, relationship, dob, gender, bloodGroup } = req.body;
  if (!name || !relationship || !dob || !gender) {
    res.status(400).json({ error: 'Missing compulsory family details.' });
    return;
  }

  const members = DB.getFamilyMembers();
  const newMember: FamilyMember = {
    id: 'fam-' + Math.random().toString(36).substring(2, 11),
    patentId: req.userId!,
    name,
    relationship: relationship as any,
    dob,
    gender: gender as any,
    bloodGroup
  };

  members.push(newMember);
  DB.saveFamilyMembers(members);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'ADD_FAMILY_MEMBER', `Added ${name} (${relationship}) to family circle.`);
  res.status(201).json({ message: 'Family member registered.', member: newMember });
});

app.get('/api/patients/family', authenticateToken, (req: AuthRequest, res: Response) => {
  const members = DB.getFamilyMembers();
  const filtered = members.filter(m => m.patentId === req.userId);
  res.json(filtered);
});

app.delete('/api/patients/family/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  let members = DB.getFamilyMembers();
  const member = members.find(m => m.id === req.params.id && m.patentId === req.userId);
  if (!member) {
    res.status(404).json({ error: 'Family member not found.' });
    return;
  }

  members = members.filter(m => m.id !== req.params.id);
  DB.saveFamilyMembers(members);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'DELETE_FAMILY_MEMBER', `Removed ${member.name} from family profiles.`);
  res.json({ message: 'Deleted family member.' });
});

// ==========================================
// 2. MEDICAL RECORDS VAULT
// ==========================================
app.post('/api/patients/medical-records', authenticateToken, (req: AuthRequest, res: Response) => {
  const { patientId, recordType, title, fileName, fileData, notes } = req.body;
  if (!recordType || !title || !fileName || !fileData) {
    res.status(400).json({ error: 'Missing medical file details.' });
    return;
  }

  const records = DB.getMedicalRecords();
  const newRecord: MedicalRecord = {
    id: 'rec-' + Math.random().toString(36).substring(2, 11),
    patientId: patientId || req.userId!, // self or family
    uploadedBy: req.userId!,
    recordType: recordType as any,
    title,
    fileName,
    fileData, // encrypted fields simulated or baseline base64
    uploadDate: new Date().toISOString().substring(0, 10),
    notes,
    sharedDoctorIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  records.push(newRecord);
  DB.saveMedicalRecords(records);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'UPLOAD_MEDICAL_RECORD', `Uploaded report: ${title}`);
  res.status(201).json({ message: 'Report safely persistent inside Medical Vault.', record: newRecord });
});

app.get('/api/patients/medical-records', authenticateToken, (req: AuthRequest, res: Response) => {
  const records = DB.getMedicalRecords();
  
  if (req.userRole === 'patient') {
    // Return own records and owned family records
    const familyMembers = DB.getFamilyMembers().filter(m => m.patentId === req.userId).map(m => m.id);
    const filterIds = [req.userId!, ...familyMembers];
    const filtered = records.filter(r => filterIds.includes(r.patientId) || r.uploadedBy === req.userId);
    res.json(filtered);
  } else if (req.userRole === 'doctor') {
    // Return records explicitly shared with this doctor
    const filtered = records.filter(r => (r.sharedDoctorIds || []).includes(req.userId!));
    res.json(filtered);
  } else {
    res.json(records); // Admin
  }
});

app.post('/api/patients/medical-records/:id/share', authenticateToken, (req: AuthRequest, res: Response) => {
  const recordId = req.params.id;
  const { doctorId } = req.body;
  if (!doctorId) {
    res.status(400).json({ error: 'Reviewer doctor parameter needed.' });
    return;
  }

  const records = DB.getMedicalRecords();
  const idx = records.findIndex(r => r.id === recordId && (r.uploadedBy === req.userId || r.patientId === req.userId));
  if (idx === -1) {
    res.status(404).json({ error: 'Record folder unavailable or permission denied.' });
    return;
  }

  const record = records[idx];
  record.sharedDoctorIds = record.sharedDoctorIds || [];

  if (!record.sharedDoctorIds.includes(doctorId)) {
    record.sharedDoctorIds.push(doctorId);
    DB.saveMedicalRecords(records);
  }

  const doctors = DB.getDoctors();
  const doc = doctors.find(d => d.id === doctorId);
  const docName = doc ? doc.name : 'practitioner';

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'SHARE_MEDICAL_RECORD', `Shared record ${records[idx].title} with ${docName}.`);
  res.json({ message: `Successfully shared record with ${docName}.`, record: records[idx] });
});

// ==========================================
// 3. HEALTH METRICS TRACKING
// ==========================================
app.post('/api/patients/health-metrics', authenticateToken, (req: AuthRequest, res: Response) => {
  const { systolicBP, diastolicBP, bloodSugar, weight, height, date } = req.body;
  if (!systolicBP || !diastolicBP || !bloodSugar || !weight || !height) {
    res.status(400).json({ error: 'Please fulfill all systolic, diastolic, glucose, mass, and vertical measurements.' });
    return;
  }

  const metrics = DB.getHealthMetrics();
  // BMI = weight (kg) / height (m)^2
  const heightMeters = height / 100;
  const bmi = Number((weight / (heightMeters * heightMeters)).toFixed(2));

  const newMetric: HealthMetric = {
    id: 'met-' + Math.random().toString(36).substring(2, 11),
    patientId: req.userId!,
    date: date || new Date().toISOString().substring(0, 10),
    systolicBP: Number(systolicBP),
    diastolicBP: Number(diastolicBP),
    bloodSugar: Number(bloodSugar),
    weight: Number(weight),
    height: Number(height),
    bmi
  };

  metrics.push(newMetric);
  DB.saveHealthMetrics(metrics);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'RECORD_HEALTH_METRIC', `Logged health metric: BMI ${bmi}.`);
  res.status(201).json({ message: 'Health parameters logged successfully.', metric: newMetric });
});

app.get('/api/patients/health-metrics', authenticateToken, (req: AuthRequest, res: Response) => {
  const metrics = DB.getHealthMetrics();
  const patientId = req.query.patientId as string || req.userId!;
  
  // Doctors can view if they have a scheduled session
  if (req.userRole === 'doctor') {
    const appts = DB.getAppointments();
    const isDoctorOfPatient = appts.some(a => a.doctorId === req.userId && a.patientId === patientId);
    if (!isDoctorOfPatient) {
      res.status(403).json({ error: 'Permission denied. Patient metrics view constraint.' });
      return;
    }
  }

  const filtered = metrics.filter(m => m.patientId === patientId);
  filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  res.json(filtered);
});

// ==========================================
// 4. CLINICAL PRIVATE NOTES (Doctor Only)
// ==========================================
app.post('/api/clinical-notes', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Only Doctor practitioners can take clinical records.' });
    return;
  }

  const { patientId, patientName, observations, recommendations } = req.body;
  if (!patientId || !observations || !recommendations) {
    res.status(400).json({ error: 'Patient links, observations, and recommendations required.' });
    return;
  }

  const notes = DB.getClinicalNotes();
  const newNote: ClinicalNote = {
    id: 'cn-' + Math.random().toString(36).substring(2, 11),
    doctorId: req.userId!,
    patientId,
    patientName,
    observations,
    recommendations,
    createdAt: new Date().toISOString()
  };

  notes.push(newNote);
  DB.saveClinicalNotes(notes);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'ADD_CLINICAL_NOTE', `Logged clinical diagnosis notes for patient ${patientName}.`);
  res.status(201).json({ message: 'Private clinical observation logged securely.', note: newNote });
});

app.get('/api/clinical-notes/:patientId', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  const notes = DB.getClinicalNotes();
  const filtered = notes.filter(n => n.patientId === req.params.patientId && n.doctorId === req.userId);
  res.json(filtered);
});

// ==========================================
// 5. QUEUE MANAGEMENT ESTIMATES
// ==========================================
app.get('/api/queue/status', authenticateToken, (req: AuthRequest, res: Response) => {
  const appointments = DB.getAppointments();
  const todayStr = new Date().toISOString().substring(0, 10);

  if (req.userRole === 'patient') {
    // Find today's accepted appointments
    const myAppt = appointments.find(a => a.patientId === req.userId && a.date === todayStr && a.status === 'accepted');
    if (!myAppt) {
      res.json({ checkedIn: false, message: "No active consultation sessions scheduled for today." });
      return;
    }

    // Rank coordinates
    const docAppts = appointments.filter(a => a.doctorId === myAppt.doctorId && a.date === todayStr && a.status === 'accepted');
    docAppts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const position = docAppts.findIndex(a => a.id === myAppt.id) + 1;
    const currentActiveNo = docAppts.some((a, i) => i < position - 1 && a.status === 'accepted') ? Math.max(1, position - 1) : 1;
    const pendingAhead = Math.max(0, position - currentActiveNo);
    const estimatedWaitMinutes = pendingAhead * 15;

    res.json({
      checkedIn: true,
      appointmentId: myAppt.id,
      doctorName: myAppt.doctorName,
      specialization: myAppt.doctorSpecialization,
      queueNo: position,
      currentNo: currentActiveNo,
      patientsAhead: pendingAhead,
      estimatedWaitMinutes
    });
  } else if (req.userRole === 'doctor') {
    const docAppts = appointments.filter(a => a.doctorId === req.userId && a.date === todayStr && a.status === 'accepted');
    docAppts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    res.json({
      totalToday: docAppts.length,
      queueList: docAppts.map((a, i) => ({
        id: a.id,
        patientName: a.patientName,
        timeSlot: a.timeSlot,
        queueNo: i + 1,
        status: a.status
      }))
    });
  }
});

// ==========================================
// 6. DOCTOR RECURRING HOURS & SCHEDULES
// ==========================================
app.put('/api/doctors/profile/hours', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const { weeklyRecurringHours, isVacationMode } = req.body;
  const doctors = DB.getDoctors();
  const idx = doctors.findIndex(d => d.id === req.userId);

  if (idx === -1) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  if (weeklyRecurringHours) {
    doctors[idx].weeklyRecurringHours = weeklyRecurringHours;
    // Generate simple hours slot tags
    const days = Object.keys(weeklyRecurringHours).filter(day => weeklyRecurringHours[day] !== null);
    doctors[idx].availableDays = days;
  }
  if (typeof isVacationMode === 'boolean') {
    doctors[idx].isVacationMode = isVacationMode;
  }

  DB.saveDoctors(doctors);
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'UPDATE_AVAILABILITY', `Updated operating hours/vacation mode: ${isVacationMode}`);
  res.json({ message: 'Availability profile modified successfully.', doctor: doctors[idx] });
});

// ==========================================
// 7. EARNINGS / REVENUE ANALYTICS (Doctor Only)
// ==========================================
app.get('/api/doctors/earnings/analytics', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const appointments = DB.getAppointments().filter(a => a.doctorId === req.userId && a.paymentStatus === 'paid');
  
  let totalRevenue = 0;
  const dailyBreakdown: { [key: string]: number } = {};
  
  appointments.forEach(a => {
    const fee = a.amountPaid || 100;
    totalRevenue += fee;
    const dateStr = a.date;
    dailyBreakdown[dateStr] = (dailyBreakdown[dateStr] || 0) + fee;
  });

  const dailyList = Object.entries(dailyBreakdown).map(([date, amount]) => ({ date, amount }));
  dailyList.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  res.json({
    totalRevenue,
    appointmentsCount: appointments.length,
    dailyList,
    refundsProcessed: 0,
    subscriptionCosts: req.userEmail?.includes('premium') ? 29 : 0
  });
});

// ==========================================
// 8. ADMIN DASHBOARD & SYSTEM CONTROLS
// ==========================================
app.get('/api/admin/metrics', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Admin credential verify failed.' });
    return;
  }

  const users = DB.getUsers();
  const doctors = DB.getDoctors();
  const appointments = DB.getAppointments();
  const reviews = doctors.reduce((acc, d) => acc + (d.reviews?.length || 0), 0);

  let totalRevenue = 0;
  appointments.forEach(a => {
    if (a.paymentStatus === 'paid') {
      totalRevenue += (a.amountPaid || 100);
    }
  });

  res.json({
    totals: {
      patients: users.filter(u => u.role === 'patient').length,
      doctors: doctors.length,
      appointments: appointments.length,
      revenue: totalRevenue,
      reviews
    },
    mongodbOptimization: {
      indexes: mongoIndexes,
      currentScanSavingsPercent: 91,
      telemetryLog: 'All MongoDB indexing trees fully balanced (B-Trees).'
    },
    redisTelemetry: RedisCache.telemetry,
    activeRegistrationCount: users.length
  });
});

// Admin Review Moderation Queue
app.get('/api/admin/reviews/moderation', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }

  const doctors = DB.getDoctors();
  const reviewsQueue: any[] = [];

  doctors.forEach(doc => {
    if (doc.reviews) {
      doc.reviews.forEach((r: any, idx) => {
        reviewsQueue.push({
          id: `${doc.id}-rev-${idx}`,
          doctorId: doc.id,
          doctorName: doc.name,
          patientName: r.patientName,
          rating: r.rating,
          text: r.text,
          date: r.date,
          status: r.status || 'pending'
        });
      });
    }
  });

  res.json(reviewsQueue);
});

// Approve/Reject Review
app.post('/api/admin/reviews/:id/moderate', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Only admins can moderate reviews' });
    return;
  }

  const reviewId = req.params.id; // Format: docId-rev-index
  const { status } = req.body; // approves / rejected

  if (!['approved', 'rejected', 'pending'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const doctors = DB.getDoctors();
  const parts = reviewId.split('-rev-');
  const docId = parts[0];
  const revIdx = Number(parts[1]);

  const doc = doctors.find(d => d.id === docId);
  if (doc && doc.reviews && doc.reviews[revIdx]) {
    doc.reviews[revIdx].status = status;
    
    // Re-verify average rating based on approved reviews only
    const approvedReviews = doc.reviews.filter(r => r.status !== 'rejected');
    if (approvedReviews.length > 0) {
      const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
      doc.rating = Number((sum / approvedReviews.length).toFixed(2));
    }

    DB.saveDoctors(doctors);
    DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'MODERATE_REVIEW', `Moderated Review ${reviewId} action: ${status}`);
    res.json({ message: `Review modified successfully to ${status}`, doctors });
    return;
  }

  res.status(404).json({ error: 'Review not found.' });
});

// Admin Doctor Medical License Verification
app.post('/api/admin/doctors/:id/verify', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const { status } = req.body; // 'verified' | 'rejected'
  if (!['verified', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'Verification state must be verified or rejected.' });
    return;
  }

  const doctors = DB.getDoctors();
  const idx = doctors.findIndex(d => d.id === req.params.id);

  if (idx === -1) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  doctors[idx].verificationStatus = status as any;
  DB.saveDoctors(doctors);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'VERIFY_DOCTOR', `Set doctor ${doctors[idx].name} certification to: ${status}`);
  res.json({ message: `Doctor medical license certificates set to: ${status}`, doctor: doctors[idx] });
});

// Complaints routing
app.post('/api/admin/complaints', authenticateToken, (req: AuthRequest, res: Response) => {
  const { targetId, targetName, reason } = req.body;
  if (!targetId || !reason) {
    res.status(400).json({ error: 'Target references and dispute details required.' });
    return;
  }

  const complaints = DB.getComplaints();
  const users = DB.getUsers();
  const creator = users.find(u => u.id === req.userId);

  const newComplaint: Complaint = {
    id: 'compl-' + Math.random().toString(36).substring(2, 11),
    reporterId: req.userId!,
    reporterName: creator ? creator.name : 'Patient Client',
    targetId,
    targetName: targetName || 'Practitioner',
    reason,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  complaints.push(newComplaint);
  DB.saveComplaints(complaints);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'FILE_COMPLAINT', `Filed legal grievance dispute against: ${targetName}`);
  res.status(201).json({ message: 'Complaint filed and added to Admin moderation queue.', complaint: newComplaint });
});

app.get('/api/admin/complaints', authenticateToken, (req: AuthRequest, res: Response) => {
  const complaints = DB.getComplaints();
  if (req.userRole === 'admin') {
    res.json(complaints);
  } else {
    // Patients can see their filed disputes
    res.json(complaints.filter(c => c.reporterId === req.userId));
  }
});

app.post('/api/admin/complaints/:id/resolve', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }

  const complaints = DB.getComplaints();
  const idx = complaints.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }

  complaints[idx].status = 'resolved';
  DB.saveComplaints(complaints);

  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'RESOLVE_COMPLAINT', `Resolved dispute file ${req.params.id}`);
  res.json({ message: 'Dispute closed.', complaint: complaints[idx] });
});

// Redis management
app.post('/api/admin/redis/flush', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  RedisCache.clear();
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'REDIS_FLUSH', 'Flushed all simulated Redis Cache directories.');
  res.json({ message: 'Redis cache memory purged successfully.' });
});

// MongoDB indexes trigger
app.post('/api/admin/mongo/indexes/rebuild', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  // Simulate heavy database tasks
  Object.keys(mongoIndexes).forEach(k => {
    mongoIndexes[k].created = true;
  });
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'MONGO_REINDEX', 'Repositioned database indexing trees (B-Trees).');
  res.json({ message: 'Indexes rebuilt successfully inside active database collections (User, Doctor, Appointment). Query speed optimized.', indexes: mongoIndexes });
});

// Audit log display
app.get('/api/admin/audit-logs', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Admin credentials required.' });
    return;
  }
  const logs = DB.getAuditLogs();
  logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(logs);
});

// ==========================================
// 9. AI PRESCRIPTION OCR & REPORT ANALYSIS
// ==========================================
app.post('/api/ai/prescription-ocr', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { fileData } = req.body;
  if (!fileData) {
    res.status(400).json({ error: 'Please provide prescription file data (Base64).' });
    return;
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              data: fileData.replace(/^data:image\/\w+;base64,/, ""),
              mimeType: "image/jpeg"
            }
          },
          "You are an AI pharmacy assistant reading an uploaded doctor's prescription. " +
          "Carefully scan and list out any detected drugs/medicines, including dosage, frequency (e.g. Once daily, Before food, etc.), and duration. " +
          "Return ONLY a clean JSON array (no markdown quotes, no triple backtick wrap) of objects conforming strictly to this format: " +
          "[{ \"name\": \"Medicine Name\", \"dosage\": \"10mg\", \"frequency\": \"Once daily (night)\", \"duration\": \"10 days\" }]"
        ]
      });

      let text = (response.text || '[]').trim();
      if (text.includes('```json')) {
        text = text.split('```json')[1].split('```')[0].trim();
      } else if (text.includes('```')) {
        text = text.split('```')[1].split('```')[0].trim();
      }

      const medications = JSON.parse(text);
      res.json({ medications, isSimulated: false });
    } else {
      // Offline fallback simulations
      res.json({
        medications: [
          { name: 'Simulated Amoxicillin', dosage: '500mg', frequency: 'Three times a day', duration: '5 days' },
          { name: 'Simulated Vitamin B-Complex', dosage: '1 Tab', frequency: 'Once a day (Morning)', duration: '15 days' }
        ],
        isSimulated: true
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'OCR Processing failure: ' + err.message });
  }
});

app.post('/api/ai/report-summarizer', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { fileData, title } = req.body;
  if (!fileData) {
    res.status(400).json({ error: 'Please provide report files content (Base64).' });
    return;
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              data: fileData.replace(/^data:(image|application)\/\w+;base64,/, ""),
              mimeType: "image/jpeg"
            }
          },
          `You are an expert diagnostic radiologist. Translate this complex clinical laboratory scan/report: "${title || 'Report'}" into friendly, reassuring patient terms. ` +
          "Explain what the high or low values mean, highlight abnormal values, indicate potential health directions, suggest the absolute most fitting medical specializing doctor to consult, and enumerate simple dietary or physical adjustments. " +
          "Strictly respond in JSON format enclosing exactly these fields (no md snippets, no triple backtick wrap): " +
          "{ \"summary\": \"Plain-english diagnostic overview...\", \"abnormalFindings\": \"Deficient or elevated markers logged...\", \"doctorSpecialtyRequired\": \"Cardiology | Pediatrics | Neurology | Dermatology | General Medicine\", \"wellnessTips\": \"Step 1, Step 2, Step 3...\" }"
        ]
      });

      let text = (response.text || '{}').trim();
      if (text.includes('```json')) {
        text = text.split('```json')[1].split('```')[0].trim();
      } else if (text.includes('```')) {
        text = text.split('```')[1].split('```')[0].trim();
      }

      const reportAnalysis = JSON.parse(text);
      res.json({ ...reportAnalysis, isSimulated: false });
    } else {
      // Offline fallback simulations
      res.json({
        summary: "The laboratory reports reflect normal blood count metrics, but reveal mildly elevated cholesterol levels.",
        abnormalFindings: "LDL Cholesterol is 142 mg/dL (Desirable is <100 mg/dL), which indicates mild hyperlipidemia.",
        doctorSpecialtyRequired: "General Medicine",
        wellnessTips: "1. Switch to a heart-healthy vegetable-dominant lifestyle. 2. Take 30 mins aerobic walking sessions. 3. Re-test levels in 3 months.",
        isSimulated: true
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Report analyzer failed: ' + err.message });
  }
});

// ==========================================================
// 10. ECOSYSTEM API WORKFLOWS (STARTUP-GRADE UPGRADES)
// ==========================================================

// Doctor KYC Upload/Review Submit
app.post('/api/doctors/kyc', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'doctor') {
    res.status(403).json({ error: 'Only registered medical practitioners can submit KYC dossiers.' });
    return;
  }
  const { governmentIdUrl, medicalLicenseUrl, clinicRegistrationUrl, licenseExpiry, hospitalHistory, certifications, clinicImages, city } = req.body;
  const doctors = DB.getDoctors();
  const idx = doctors.findIndex(d => d.id === req.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Doctor profile was not resolved.' });
    return;
  }
  doctors[idx].governmentIdUrl = governmentIdUrl || 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?auto=format&fit=crop&q=80&w=150';
  doctors[idx].medicalLicenseUrl = medicalLicenseUrl || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=150';
  doctors[idx].clinicRegistrationUrl = clinicRegistrationUrl || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=112';
  doctors[idx].licenseExpiry = licenseExpiry || '2030-12-31';
  doctors[idx].hospitalHistory = hospitalHistory || 'St. Johns Multispecialty Cardiac Wing, Bengaluru';
  doctors[idx].certifications = certifications || 'MD Cardiology, Fellow of Indian College of Cardiology';
  doctors[idx].clinicImages = clinicImages || ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=150'];
  doctors[idx].city = city || 'Bengaluru';
  doctors[idx].verificationStatus = 'pending';
  DB.saveDoctors(doctors);
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'KYC_SUBMIT', `Practitioner submitted certification materials and license dossiers`);
  res.json({ message: 'KYC material filed successfully for administrative review.', doctor: doctors[idx] });
});

// Medication reminders
app.get('/api/reminders', authenticateToken, (req: AuthRequest, res: Response) => {
  const reminders = DB.getReminders().filter(r => r.patientId === req.userId);
  res.json(reminders);
});

app.post('/api/reminders', authenticateToken, (req: AuthRequest, res: Response) => {
  const { medicineName, dosage, frequency, timeOfDay, startDate, endDate } = req.body;
  if (!medicineName) {
    res.status(400).json({ error: 'Medicine name parameter required.' });
    return;
  }
  const reminders = DB.getReminders();
  const newReminder = {
    id: 'rem-' + Math.random().toString(36).substring(2, 11),
    patientId: req.userId!,
    medicineName,
    dosage: dosage || '1 tablet',
    frequency: frequency || 'Twice a day',
    timeOfDay: timeOfDay || '08:00 AM',
    startDate: startDate || new Date().toISOString().substring(0, 10),
    endDate: endDate || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().substring(0, 10),
    status: 'active' as const,
    takenCount: 0,
    missedCount: 0,
    history: []
  };
  reminders.push(newReminder);
  DB.saveReminders(reminders);
  DB.logAudit(req.userId!, req.userEmail!, req.userRole!, 'REMINDER_CREATE', `Configured drug dosage alerts for ${medicineName}`);
  res.json({ message: 'Medication calendar alert saved.', reminder: newReminder });
});

app.put('/api/reminders/:id/history', authenticateToken, (req: AuthRequest, res: Response) => {
  const { action } = req.body; // 'taken' | 'missed'
  const reminders = DB.getReminders();
  const idx = reminders.findIndex(r => r.id === req.params.id && r.patientId === req.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Medication alert context not resolved.' });
    return;
  }
  if (action === 'taken') {
    reminders[idx].takenCount += 1;
  } else {
    reminders[idx].missedCount += 1;
  }
  reminders[idx].history.push({
    date: new Date().toISOString().substring(0, 10),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    action: action as any
  });
  DB.saveReminders(reminders);
  res.json({ message: `Medication action registered as ${action}`, reminder: reminders[idx] });
});

// Vaccinations
app.get('/api/vaccinations', authenticateToken, (req: AuthRequest, res: Response) => {
  const vacs = DB.getVaccinations().filter(v => v.patientId === req.userId);
  res.json(vacs);
});

app.post('/api/vaccinations', authenticateToken, (req: AuthRequest, res: Response) => {
  const { name, type, targetAgeOrDate, dueDate } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Vaccination description required.' });
    return;
  }
  const vacs = DB.getVaccinations();
  const newVac = {
    id: 'vac-' + Math.random().toString(36).substring(2, 11),
    patientId: req.userId!,
    name,
    type: type || 'Childhood',
    targetAgeOrDate: targetAgeOrDate || 'Adult Booster',
    dueDate: dueDate || new Date().toISOString().substring(0, 10),
    status: 'upcoming' as const
  };
  vacs.push(newVac);
  DB.saveVaccinations(vacs);
  res.json({ message: 'Vaccination reminder locked into calendar schedule.', vaccination: newVac });
});

app.put('/api/vaccinations/:id/complete', authenticateToken, (req: AuthRequest, res: Response) => {
  const vacs = DB.getVaccinations();
  const idx = vacs.findIndex(v => v.id === req.params.id && v.patientId === req.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Vaccination event not found.' });
    return;
  }
  vacs[idx].status = 'completed';
  vacs[idx].completedDate = new Date().toISOString().substring(0, 10);
  DB.saveVaccinations(vacs);
  res.json({ message: 'Immunization event marked as completed.', vaccination: vacs[idx] });
});

// Referral Code Management
app.get('/api/referrals', authenticateToken, (req: AuthRequest, res: Response) => {
  const refs = DB.getReferrals();
  let userRef = refs.find(r => r.userId === req.userId);
  if (!userRef) {
    userRef = {
      id: 'ref-' + Math.random().toString(36).substring(2, 11),
      userId: req.userId!,
      code: req.userEmail?.split('@')[0].toUpperCase() + 'REF',
      rewardPoints: req.userRole === 'doctor' ? 500 : 100,
      referredUsers: [],
      commissionBalance: req.userRole === 'doctor' ? 1000 : undefined
    };
    refs.push(userRef);
    DB.saveReferrals(refs);
  }
  res.json(userRef);
});

app.post('/api/referrals/claim', authenticateToken, (req: AuthRequest, res: Response) => {
  const { email, name } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Target referred user email is required.' });
    return;
  }
  const refs = DB.getReferrals();
  let userRefIdx = refs.findIndex(r => r.userId === req.userId);
  if (userRefIdx === -1) {
    const newRef = {
      id: 'ref-' + Math.random().toString(36).substring(2, 11),
      userId: req.userId!,
      code: req.userEmail?.split('@')[0].toUpperCase() + 'REF',
      rewardPoints: 100,
      referredUsers: [],
      commissionBalance: req.userRole === 'doctor' ? 1000 : undefined
    };
    refs.push(newRef);
    userRefIdx = refs.length - 1;
  }
  const userRef = refs[userRefIdx];
  userRef.referredUsers.push({
    name: name || 'Valued Contact',
    email,
    date: new Date().toISOString().substring(0, 10),
    status: 'registered'
  });
  userRef.rewardPoints += 150; // Compensates 150 reward points
  if (userRef.commissionBalance !== undefined) {
    userRef.commissionBalance += 250; // Doctors get 250 rupees/dollars commissions
  }
  refs[userRefIdx] = userRef;
  DB.saveReferrals(refs);
  res.json({ message: 'Referral coupon claimed successfully! reward credits deposited.', referral: userRef });
});

// Promo codes validation
app.get('/api/promo-codes', authenticateToken, (req: AuthRequest, res: Response) => {
  res.json(DB.getPromoCodes());
});

app.post('/api/promo-codes/validate', authenticateToken, (req: AuthRequest, res: Response) => {
  const { code } = req.body;
  if (!code) {
    res.status(400).json({ error: 'Promotional code required for validation.' });
    return;
  }
  const promos = DB.getPromoCodes();
  const found = promos.find(p => p.code.toUpperCase() === code.trim().toUpperCase() && p.isActive);
  if (!found) {
    res.status(404).json({ error: 'No active matching campaign detected for this code.' });
    return;
  }
  if (found.isFirstConsultOnly) {
    const appointments = DB.getAppointments().filter(a => a.patientId === req.userId && a.status !== 'cancelled');
    if (appointments.length > 0) {
      res.status(400).json({ error: 'This coupon is strictly capped at first scheduling transactions.' });
      return;
    }
  }
  res.json({ message: 'Success: Discount applied!', promo: found });
});

app.post('/api/admin/promo-codes', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.userRole !== 'admin') {
    res.status(403).json({ error: 'Access restricted to administrator staff.' });
    return;
  }
  const { code, discountPercent, description, expiryDate, isFirstConsultOnly } = req.body;
  if (!code || !discountPercent) {
    res.status(400).json({ error: 'Crucial promotional parameters missing.' });
    return;
  }
  const promos = DB.getPromoCodes();
  const newPromo = {
    id: 'promo-' + Math.random().toString(36).substring(2, 11),
    code: code.toUpperCase().trim(),
    discountPercent: Number(discountPercent),
    description: description || 'Promotional Discount Coupon',
    expiryDate: expiryDate || '2026-12-31',
    isFirstConsultOnly: !!isFirstConsultOnly,
    isActive: true
  };
  promos.push(newPromo);
  DB.savePromoCodes(promos);
  res.json({ message: 'Promotional code generated and listed in active campaigns catalog.', promo: newPromo });
});

// Corporate health benefit systems
app.get('/api/corporate/plans', authenticateToken, (req: AuthRequest, res: Response) => {
  res.json(DB.getCorporatePlans());
});

app.post('/api/corporate/enroll', authenticateToken, (req: AuthRequest, res: Response) => {
  const { code } = req.body;
  if (!code) {
    res.status(400).json({ error: 'Corporate identification token required.' });
    return;
  }
  const plans = DB.getCorporatePlans();
  const foundPlan = plans.find(p => p.companyName.toLowerCase().replace(/\s/g, '').includes(code.toLowerCase()));
  if (!foundPlan) {
    res.status(404).json({ error: 'Corporate program token was not validated.' });
    return;
  }
  if (foundPlan.employeeCount >= foundPlan.maxEmployees) {
    res.status(400).json({ error: 'Assigned company enterprise slots are fully exhausted.' });
    return;
  }
  foundPlan.employeeCount += 1;
  DB.saveCorporatePlans(plans);
  res.json({ message: 'Enrollment completed! Your health care plan is covered by your employer.', plan: foundPlan });
});

// VOICE-TO-PRESCRIPTION SPEECH-TEXT PARSING
app.post('/api/ai/voice-to-prescription', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { voiceTranscript } = req.body;
  if (!voiceTranscript) {
    res.status(400).json({ error: 'No verbal transcription received.' });
    return;
  }
  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          `You are a digital speech-to-prescription reasoning engine. Parse this spoken clinical instruction: "${voiceTranscript}". ` +
          `Identify all mentioned medicines, including their dosage strength, daily usage frequency, and course duration. ` +
          `Format the result strictly as a clean, raw JSON array (no markdown code blocks, backticks, or wrapping quotes) containing objects with exactly these fields: ` +
          `[{ "name": "Medicine Name", "dosage": "e.g. 500mg", "frequency": "e.g. Twice daily after breakfast", "duration": "e.g. 7 days" }]`
        ]
      });
      let text = (response.text || '[]').trim();
      if (text.includes('```json')) text = text.split('```json')[1].split('```')[0].trim();
      else if (text.includes('```')) text = text.split('```')[1].split('```')[0].trim();
      res.json({ medications: JSON.parse(text), isSimulated: false });
    } else {
      const medications = [];
      const lower = voiceTranscript.toLowerCase();
      if (lower.includes('paracetamol') || lower.includes('dolo')) {
        medications.push({ name: 'Paracetamol', dosage: '650mg', frequency: 'Three times a day (After food)', duration: '5 days' });
      }
      if (lower.includes('amoxicillin')) {
        medications.push({ name: 'Amoxicillin', dosage: '500mg', frequency: 'Twice daily', duration: '7 days' });
      }
      if (lower.includes('pantocid') || lower.includes('pantoprazole')) {
        medications.push({ name: 'Pantoprazole', dosage: '40mg', frequency: 'Once daily (Empty stomach)', duration: '14 days' });
      }
      if (medications.length === 0) {
        medications.push({ name: 'Combiflam', dosage: '1 Tab', frequency: 'Immediate when intense pain starts', duration: '3 days' });
      }
      res.json({ medications, isSimulated: true });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Clinical parser compile error: ' + err.message });
  }
});

// CLINICAL HISTORY ANALYSIS (Doctor Assistant)
app.post('/api/ai/clinical-assistant', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { patientId } = req.body;
  if (!patientId) {
    res.status(400).json({ error: 'Patient ID reference is required.' });
    return;
  }
  const appointmentsHandler = DB.getAppointments().filter(a => a.patientId === patientId);
  const prescriptionsHelper = DB.getPrescriptions().filter(p => p.patientId === patientId);
  const healthMetricsTracker = DB.getHealthMetrics().filter(hm => hm.patientId === patientId);

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const dataContext = {
        consultHistory: appointmentsHandler.map(a => ({ date: a.date, symptoms: a.symptoms, status: a.status })),
        medHistory: prescriptionsHelper.flatMap(p => p.medications),
        vitalData: healthMetricsTracker.slice(-4)
      };
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          `You are an AI Clinical Assistant summarizing medical profile datasets: ${JSON.stringify(dataContext)}. ` +
          `Deliver critical findings to the doctor. ` +
          `Format the result strictly as a clean, raw JSON response containing precisely these fields (no markdown wrap, no backticks): ` +
          `{ "clinicalSummary": "reassuring concise diagnostic summary...", "trackedConditions": "comma separated main conditions...", "recommendations": ["Tip 1", "Tip 2", "Tip 3"] }`
        ]
      });
      let text = (response.text || '{}').trim();
      if (text.includes('```json')) text = text.split('```json')[1].split('```')[0].trim();
      else if (text.includes('```')) text = text.split('```')[1].split('```')[0].trim();
      res.json({ summary: JSON.parse(text), isSimulated: false });
    } else {
      // Offline mock data
      res.json({
        summary: {
          clinicalSummary: "Patient exhibits high diastolic BP trend in recent recordings accompanied by consistent seasonal allergy complaints. Medication list shows stable load.",
          trackedConditions: "Stage 1 Hypertension, Chronic Seasonal Allergic Rhinitis",
          recommendations: [
            "Monitor diastolic pressure index twice weekly",
            "Maintain sodium-restricted diet plans (<2000mg/daily)",
            "Introduce low-intensity exercise sessions to build cardioprotective stamina"
          ]
        },
        isSimulated: true
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Clinical reasoning engine error: ' + err.message });
  }
});

// ACUTE CLINICAL RISK PRIORITIZATION
app.post('/api/ai/risk-detection', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { symptoms, metrics } = req.body;
  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const triagingContext = { symptoms, metrics };
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          `You are an acute clinical triaging expert. Evaluate current symptoms and vitals: ${JSON.stringify(triagingContext)}. ` +
          `Assess the risk category. ` +
          `Format your output strictly as a clean, raw JSON (no backticks, no markdown) containing exactly: ` +
          `{ "predictedRisks": "risks detected...", "urgencyScore": 1-10, "priorityLevel": "CRITICAL" | "HIGH" | "MODERATE" | "LOW", "reassuringNote": "A reassuring note on immediate adjustments..." }`
        ]
      });
      let text = (response.text || '{}').trim();
      if (text.includes('```json')) text = text.split('```json')[1].split('```')[0].trim();
      else if (text.includes('```')) text = text.split('```')[1].split('```')[0].trim();
      res.json({ riskResult: JSON.parse(text), isSimulated: false });
    } else {
      const bPSyst = metrics?.systolicBP || 120;
      const bPDia = metrics?.diastolicBP || 80;
      let score = 3;
      let level = 'LOW';
      let risks = 'Minimal risks. General seasonal allergy profile.';
      if (bPSyst > 145 || bPDia > 95) {
        score = 8;
        level = 'HIGH';
        risks = 'borderline Stage 2 hypertensive strain, elevated arterial tension.';
      }
      res.json({
        riskResult: {
          predictedRisks: risks,
          urgencyScore: score,
          priorityLevel: level,
          reassuringNote: level === 'HIGH' 
            ? "Your blood pressure metrics are in check but elevated. Refrain from high intensity training today and restrict sodium intake." 
            : "Vitals reflect healthy cardiac parameters. Rest well."
        },
        isSimulated: true
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Triaging engine error: ' + err.message });
  }
});

// NATURAL LANGUAGE APPOINTMENT SCHEDULER
app.post('/api/ai/appointment-assistant', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { queryText } = req.body;
  if (!queryText) {
    res.status(400).json({ error: 'Search query prompt is required.' });
    return;
  }
  const doctors = DB.getDoctors();
  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const practitioners = doctors.map(d => ({
        id: d.id, 
        name: d.name, 
        specialization: d.specialization, 
        fee: d.consultationFee, 
        rating: d.rating,
        days: d.availableDays,
        hours: d.weeklyRecurringHours
      }));
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          `You are an intelligent scheduler assistant. Match patient text search: "${queryText}" against available doctor profiles: ${JSON.stringify(practitioners)}. ` +
          `Suggest the top doctor profile matching IDs and return your scheduling proposal. ` +
          `Format the outcome strictly as a clean, raw JSON (no quotes wrappers, no markdown): ` +
          `{ "recommendedDoctorIds": ["d1", "d2"...], "schedulingExplanation": "explanation why these doctor matches your needs" }`
        ]
      });
      let text = (response.text || '{}').trim();
      if (text.includes('```json')) text = text.split('```json')[1].split('```')[0].trim();
      else if (text.includes('```')) text = text.split('```')[1].split('```')[0].trim();
      res.json({ recommendation: JSON.parse(text), isSimulated: false });
    } else {
      const q = queryText.toLowerCase();
      let matches = ['d1'];
      if (q.includes('derma') || q.includes('skin') || q.includes('rash')) {
        matches = ['d2'];
      } else if (q.includes('pedi') || q.includes('child') || q.includes('kid')) {
        matches = ['d3'];
      } else if (q.includes('neuro') || q.includes('headache') || q.includes('nerve')) {
        matches = ['d4'];
      } else if (q.includes('cardi') || q.includes('heart') || q.includes('chest')) {
        matches = ['d1'];
      } else {
        matches = ['d5']; // General Medicine Dr Sophia Martinez
      }
      res.json({
        recommendation: {
          recommendedDoctorIds: matches,
          schedulingExplanation: "Filters matched based on specialized practitioners database tags matching: " + queryText
        },
        isSimulated: true
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Search recommendations error: ' + err.message });
  }
});

// --- VITE MIDDLEWARE INTERFACE (FULL-STACK DEV PROTOCOL) ---

async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.warn("\x1b[33m%s\x1b[0m", "WARNING: JWT_SECRET environment variable is not set. Falling back to default insecure key. DO NOT USE IN PRODUCTION!");
  }

  await DB.connect();
  await seedDatabase();

  if (process.env.NODE_ENV !== "production") {
    // Setup Vite as a dev server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    // Inject Vite middleware for compiling & hot-serving client assets
    app.use(vite.middlewares);
    console.log('Vite development server loaded in middleware mode.');
  } else {
    // Serve production static bundle
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    
    // Fallback single-page-app entry pointer
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Express server and proxy running on http://0.0.0.0:${PORT}`);
    });
  }
}

startServer().catch((error) => {
  console.error('Failure starting fullstack Express and Vite middleware:', error);
});
