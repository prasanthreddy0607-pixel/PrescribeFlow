/**
 * Client API Manager for Healthcare Appointment Portal
 * Handles user persistence, authorization tokens, and API requests.
 */

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('hc_token');
}

export function setAuthToken(token: string): void {
  localStorage.setItem('hc_token', token);
}

export function clearAuth(): void {
  localStorage.removeItem('hc_token');
  localStorage.removeItem('hc_user');
}

export function getSavedUser() {
  const data = localStorage.getItem('hc_user');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function saveUser(user: any): void {
  localStorage.setItem('hc_user', JSON.stringify(user));
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headersObj: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headersObj['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...headersObj,
      ...(options.headers || {}),
    } as any,
  });

  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  let data: any = {};
  if (text) {
    if (contentType.includes('application/json')) {
      try {
        data = JSON.parse(text);
      } catch (err) {
        console.error('Failed to parse JSON response:', err, 'Status:', response.status, 'Body:', text);
        throw new Error(`Server returned invalid JSON (Status: ${response.status})`);
      }
    } else {
      data = { text };
    }
  }

  if (!response.ok) {
    throw new Error(data.error || data.text || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  // Authentication
  async login(email: string, password: string, device?: string): Promise<any> {
    const data = await request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, device }),
    });
    if (data.token) {
      setAuthToken(data.token);
      saveUser(data.user);
    }
    return data;
  },

  async register(payload: any): Promise<any> {
    const data = await request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token) {
      setAuthToken(data.token);
      saveUser(data.user);
    }
    return data;
  },

  async getMe(): Promise<any> {
    const data = await request<any>('/auth/me');
    if (data.user) {
      saveUser(data.user);
    }
    return data;
  },

  async updateMe(payload: any): Promise<any> {
    const data = await request<any>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (data.user) {
      saveUser(data.user);
    }
    return data;
  },

  async uploadProfileImage(fileData: string): Promise<any> {
    const data = await request<any>('/auth/profile-image', {
      method: 'POST',
      body: JSON.stringify({ imageData: fileData }),
    });
    if (data.user) {
      saveUser(data.user);
    }
    return data;
  },

  // Two-Factor & Devices Security
  async verify2FA(challengeId: string, code: string, device?: string): Promise<any> {
    const data = await request<any>('/auth/verify-2fa', {
      method: 'POST',
      body: JSON.stringify({ challengeId, code, device }),
    });
    if (data.token) {
      setAuthToken(data.token);
      saveUser(data.user);
    }
    return data;
  },

  async toggle2FA(enabled: boolean): Promise<any> {
    return request<any>('/auth/toggle-2fa', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  },

  async getSessions(): Promise<any[]> {
    return request<any[]>('/auth/sessions');
  },

  async logoutOtherSessions(currentSessionId: string): Promise<any> {
    return request<any>('/auth/sessions/logout-other', {
      method: 'POST',
      body: JSON.stringify({ currentSessionId }),
    });
  },

  // WebAuthn / Biometrics API calls
  async getWebAuthnRegisterOptions(): Promise<any> {
    return request<any>('/auth/webauthn/register/options', {
      method: 'POST',
    });
  },

  async verifyWebAuthnRegister(payload: { credential?: any; deviceName: string }): Promise<any> {
    const data = await request<any>('/auth/webauthn/register/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.user) {
      saveUser(data.user);
    }
    return data;
  },

  async getWebAuthnLoginOptions(email: string): Promise<any> {
    return request<any>('/auth/webauthn/login/options', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async verifyWebAuthnLogin(payload: { email: string; credentialId: string; device?: string }): Promise<any> {
    const data = await request<any>('/auth/webauthn/login/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token) {
      setAuthToken(data.token);
      saveUser(data.user);
    }
    return data;
  },

  async getAssociatedWebAuthnCredentials(): Promise<any[]> {
    return request<any[]>('/auth/webauthn/credentials');
  },

  async deleteWebAuthnCredential(id: string): Promise<any> {
    return request<any>(`/auth/webauthn/credentials/${id}`, {
      method: 'DELETE',
    });
  },

  // Doctors Search (with Location capability)
  async getDoctors(filters: { search?: string; specialization?: string; minExperience?: string; maxFee?: string; availableToday?: boolean; onlineConsultation?: boolean; lat?: number; lng?: number } = {}): Promise<any[]> {
    let url = '/doctors';
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.specialization) params.append('specialization', filters.specialization);
    if (filters.minExperience) params.append('minExperience', filters.minExperience);
    if (filters.maxFee) params.append('maxFee', filters.maxFee);
    if (filters.availableToday) params.append('availableToday', 'true');
    if (filters.onlineConsultation) params.append('onlineConsultation', 'true');
    if (filters.lat) params.append('lat', filters.lat.toString());
    if (filters.lng) params.append('lng', filters.lng.toString());
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }
    return request<any[]>(url);
  },

  async getDoctor(id: string): Promise<any> {
    return request<any>(`/doctors/${id}`);
  },

  async addDoctorReview(doctorId: string, rating: number, text: string): Promise<any> {
    return request<any>(`/doctors/${doctorId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, text }),
    });
  },

  async updateDoctorSubscription(doctorId: string, plan: 'free' | 'premium' | 'featured'): Promise<any> {
    return request<any>(`/doctors/${doctorId}/subscription`, {
      method: 'PUT',
      body: JSON.stringify({ plan }),
    });
  },

  // Family Members Management 
  async getFamily(): Promise<any[]> {
    return request<any[]>('/patients/family');
  },

  async addFamily(member: { name: string; relationship: string; dob: string; gender: string; bloodGroup?: string }): Promise<any> {
    return request<any>('/patients/family', {
      method: 'POST',
      body: JSON.stringify(member),
    });
  },

  async deleteFamily(id: string): Promise<any> {
    return request<any>(`/patients/family/${id}`, {
      method: 'DELETE',
    });
  },

  // Records Vault
  async getMedicalRecords(): Promise<any[]> {
    return request<any[]>('/patients/medical-records');
  },

  async uploadMedicalRecord(payload: { patientId?: string; recordType: string; title: string; fileName: string; fileData: string; notes?: string }): Promise<any> {
    return request<any>('/patients/medical-records', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async shareMedicalRecord(recordId: string, doctorId: string): Promise<any> {
    return request<any>(`/patients/medical-records/${recordId}/share`, {
      method: 'POST',
      body: JSON.stringify({ doctorId }),
    });
  },

  // Health Metrics (BP, sugar, weight tracker)
  async getHealthMetrics(patientId?: string): Promise<any[]> {
    let url = '/patients/health-metrics';
    if (patientId) url += `?patientId=${patientId}`;
    return request<any[]>(url);
  },

  async recordHealthMetric(payload: { systolicBP: number; diastolicBP: number; bloodSugar: number; weight: number; height: number; date?: string }): Promise<any> {
    return request<any>('/patients/health-metrics', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Clinical Private notes (Doctor only)
  async addClinicalNote(payload: { patientId: string; patientName: string; observations: string; recommendations: string }): Promise<any> {
    return request<any>('/clinical-notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getClinicalNotes(patientId: string): Promise<any[]> {
    return request<any[]>(`/clinical-notes/${patientId}`);
  },

  // Live Queue info
  async getQueueStatus(): Promise<any> {
    return request<any>('/queue/status');
  },

  // Schedule management (Doctor only)
  async updateDoctorAvailability(payload: { weeklyRecurringHours?: any; isVacationMode?: boolean }): Promise<any> {
    return request<any>('/doctors/profile/hours', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // Earnings Analytics (Doctor only)
  async getEarningsAnalytics(): Promise<any> {
    return request<any>('/doctors/earnings/analytics');
  },

  // Admin Controls
  async getAdminMetrics(): Promise<any> {
    return request<any>('/api/admin/metrics');
  },

  async getReviewsModeration(): Promise<any[]> {
    return request<any[]>('/api/admin/reviews/moderation');
  },

  async moderateReview(id: string, status: 'approved' | 'rejected'): Promise<any> {
    return request<any>(`/api/admin/reviews/${id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async approveDoctorLicense(doctorId: string, status: 'verified' | 'rejected'): Promise<any> {
    return request<any>(`/api/admin/doctors/${doctorId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async getComplaints(): Promise<any[]> {
    return request<any[]>('/api/admin/complaints');
  },

  async fileComplaint(payload: { targetId: string; targetName: string; reason: string }): Promise<any> {
    return request<any>('/api/admin/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async resolveComplaint(id: string): Promise<any> {
    return request<any>(`/api/admin/complaints/${id}/resolve`, {
      method: 'POST',
    });
  },

  async rebuildDatabaseIndexes(): Promise<any> {
    return request<any>('/api/admin/mongo/indexes/rebuild', {
      method: 'POST',
    });
  },

  async flushServiceCache(): Promise<any> {
    return request<any>('/api/admin/redis/flush', {
      method: 'POST',
    });
  },

  async getAuditLogs(): Promise<any[]> {
    return request<any[]>('/api/admin/audit-logs');
  },

  // Payments
  async simulatePayment(appointmentId: string, method: 'stripe' | 'razorpay'): Promise<any> {
    return request<any>(`/appointments/${appointmentId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    });
  },

  // AI Services & File Analyzers
  async analyzeSymptoms(symptoms: string): Promise<any> {
    return request<any>('/ai/symptom-checker', {
      method: 'POST',
      body: JSON.stringify({ symptoms }),
    });
  },

  async translatePrescriptionOCR(fileData: string): Promise<any> {
    return request<any>('/ai/prescription-ocr', {
      method: 'POST',
      body: JSON.stringify({ fileData }),
    });
  },

  async prescriptionOcr(fileData: string): Promise<any> {
    return this.translatePrescriptionOCR(fileData);
  },

  async summarizeScansPDF(fileData: string, title?: string): Promise<any> {
    return request<any>('/ai/report-summarizer', {
      method: 'POST',
      body: JSON.stringify({ fileData, title }),
    });
  },

  async summarizePrescription(prescriptionId: string): Promise<any> {
    return request<any>('/ai/prescription-summary', {
      method: 'POST',
      body: JSON.stringify({ prescriptionId }),
    });
  },

  async chatWithAssistant(messageHistory: any[]): Promise<any> {
    return request<any>('/ai/chat-assistant', {
      method: 'POST',
      body: JSON.stringify({ messageHistory }),
    });
  },

  // Appointments
  async getMyAppointments(): Promise<any[]> {
    return request<any[]>('/appointments');
  },

  async bookAppointment(payload: { doctorId: string; date: string; timeSlot: string; symptoms?: string; familyMemberId?: string; familyMemberName?: string }): Promise<any> {
    return request<any>('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAppointmentStatus(id: string, status: 'accepted' | 'rejected' | 'cancelled'): Promise<any> {
    return request<any>(`/appointments/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  // Prescriptions
  async getPrescriptions(): Promise<any[]> {
    return request<any[]>('/prescriptions');
  },

  async addPrescription(payload: { appointmentId: string; medications: any[]; notes?: string }): Promise<any> {
    return request<any>('/prescriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // 1. Doctor KYC Workflow & Profile
  async submitDoctorKyc(payload: {
    governmentIdUrl?: string;
    medicalLicenseUrl?: string;
    clinicRegistrationUrl?: string;
    licenseExpiry?: string;
    hospitalHistory?: string;
    certifications?: string;
    clinicImages?: string[];
    city?: string;
  }): Promise<any> {
    return request<any>('/doctors/kyc', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 2. Medication Reminders System
  async getMedicationReminders(): Promise<any[]> {
    return request<any[]>('/reminders');
  },

  async addMedicationReminder(payload: {
    medicineName: string;
    dosage?: string;
    frequency?: string;
    timeOfDay?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<any> {
    return request<any>('/reminders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async logMedicationAdherence(id: string, action: 'taken' | 'missed'): Promise<any> {
    return request<any>(`/reminders/${id}/history`, {
      method: 'POST',
      body: JSON.stringify({ action })
    });
  },

  // 3. Vaccination Tracker
  async getVaccinations(): Promise<any[]> {
    return request<any[]>('/vaccinations');
  },

  async addVaccination(payload: {
    name: string;
    type?: string;
    targetAgeOrDate?: string;
    dueDate?: string;
  }): Promise<any> {
    return request<any>('/vaccinations', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async completeVaccination(id: string): Promise<any> {
    return request<any>(`/vaccinations/${id}/complete`, {
      method: 'PUT'
    });
  },

  // 4. Referral Program
  async getReferralInfo(): Promise<any> {
    return request<any>('/referrals');
  },

  async claimReferralPoint(payload: { email: string; name?: string }): Promise<any> {
    return request<any>('/referrals/claim', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 5. Promo Codes System
  async getPromoCodes(): Promise<any[]> {
    return request<any[]>('/promo-codes');
  },

  async validatePromoCode(code: string): Promise<any> {
    return request<any>('/promo-codes/validate', {
      method: 'POST',
      body: JSON.stringify({ code })
    });
  },

  async addPromoCode(payload: {
    code: string;
    discountPercent: number;
    description?: string;
    expiryDate?: string;
    isFirstConsultOnly?: boolean;
  }): Promise<any> {
    return request<any>('/admin/promo-codes', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 6. Corporate Health Benefits
  async getCorporatePlans(): Promise<any[]> {
    return request<any[]>('/corporate/plans');
  },

  async enrollCorporatePlan(code: string): Promise<any> {
    return request<any>('/corporate/enroll', {
      method: 'POST',
      body: JSON.stringify({ code })
    });
  },

  // 7. Advanced AI Doctors Suite
  async compileVoiceToPrescription(voiceTranscript: string): Promise<any> {
    return request<any>('/ai/voice-to-prescription', {
      method: 'POST',
      body: JSON.stringify({ voiceTranscript })
    });
  },

  async getClinicalAssistantAnalysis(patientId: string): Promise<any> {
    return request<any>('/ai/clinical-assistant', {
      method: 'POST',
      body: JSON.stringify({ patientId })
    });
  },

  async getClinicalRiskPrioritization(symptoms: string, metrics: { systolicBP?: number; diastolicBP?: number; bloodSugar?: number; weight?: number }): Promise<any> {
    return request<any>('/ai/risk-detection', {
      method: 'POST',
      body: JSON.stringify({ symptoms, metrics })
    });
  },

  async queryAppointmentAssistant(queryText: string): Promise<any> {
    return request<any>('/ai/appointment-assistant', {
      method: 'POST',
      body: JSON.stringify({ queryText })
    });
  },

  // ========================================================
  // ELECTRONIC HEALTH RECORD (EHR) SYSTEM ACTIONS
  // ========================================================
  async getEHR(patientId: string): Promise<any> {
    return request<any>(`/ehr/patient/${patientId}`);
  },

  async triggerEmergencyAccess(patientId: string): Promise<any> {
    return request<any>('/ehr/emergency-access', {
      method: 'POST',
      body: JSON.stringify({ patientId })
    });
  },

  async grantAccessConsent(payload: { doctorId: string; permissionLevel?: string; durationHours?: number }): Promise<any> {
    return request<any>('/ehr/access-control/grant', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async revokeAccessConsent(doctorId: string): Promise<any> {
    return request<any>('/ehr/access-control/revoke', {
      method: 'POST',
      body: JSON.stringify({ doctorId })
    });
  },

  async createEHRRecord(payload: {
    patientId: string;
    recordType: string;
    title: string;
    diagnosis?: string;
    notes?: string;
    tags?: string[];
    visibility?: string;
    appointmentId?: string;
  }): Promise<any> {
    return request<any>('/ehr/medical-records', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async uploadEHRDocument(payload: {
    patientId: string;
    title: string;
    category: string;
    fileName: string;
    fileType: string;
    fileData: string; // Base64 content
    recordId?: string;
  }): Promise<any> {
    return request<any>('/ehr/medical-documents', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addVitalSigns(payload: {
    patientId: string;
    systolicBP?: number;
    diastolicBPQL?: number;
    bloodSugar?: number;
    weight?: number;
    height?: number;
    heartRate?: number;
    oxygenSaturation?: number;
    cholesterol?: number;
  }): Promise<any> {
    return request<any>('/ehr/vital-signs', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addAllergy(payload: {
    patientId: string;
    type: string;
    allergen: string;
    severity: string;
    notes?: string;
  }): Promise<any> {
    return request<any>('/ehr/allergies', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addMedication(payload: {
    patientId: string;
    name: string;
    dosage: string;
    frequency: string;
    startDate: string;
    endDate: string;
    prescribingDoctor?: string;
    status?: string;
  }): Promise<any> {
    return request<any>('/ehr/medications', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addChronicCondition(payload: {
    patientId: string;
    conditionName: string;
    diagnosisDate?: string;
    severity: string;
    status?: string;
  }): Promise<any> {
    return request<any>('/ehr/chronic-conditions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addSurgery(payload: {
    patientId: string;
    name: string;
    operator: string;
    date: string;
    description: string;
    indications: string;
  }): Promise<any> {
    return request<any>('/ehr/surgeries', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async addHospitalAdmission(payload: {
    patientId: string;
    reason: string;
    admissionDate: string;
    dischargeDate?: string;
    department: string;
    notes: string;
  }): Promise<any> {
    return request<any>('/ehr/hospital-admissions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateEmergencyCard(payload: {
    bloodGroup?: string;
    emergencyContacts?: any[];
    insuranceCompany?: string;
    insurancePolicyNo?: string;
  }): Promise<any> {
    return request<any>('/ehr/emergency-profile', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async fetchAISummary(patientId: string): Promise<{ success: boolean; summary: string }> {
    return request<any>(`/ehr/patient/${patientId}/ai-summary`, {
      method: 'POST'
    });
  },

  // ABDM / DPDP Indian Compliance consent operations
  async fetchAbdmConsents(): Promise<any[]> {
    return request<any[]>('/ehr/consent/requests');
  },

  async requestAbdmConsent(payload: {
    patientId: string;
    purpose: string;
    hiTypes: string[];
    dateFrom: string;
    dateTo: string;
    expiryDate: string;
  }): Promise<any> {
    return request<any>('/ehr/consent/request', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async respondToAbdmConsent(payload: {
    requestId: string;
    status: 'approved' | 'denied';
  }): Promise<any> {
    return request<any>('/ehr/consent/respond', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};
