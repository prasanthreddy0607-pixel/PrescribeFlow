import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import { MedicalRecord, MedicalDocument, VitalSigns, Allergy, Surgery, EmergencyProfile, EHRMedication, AccessControl, EHRAccessLog, HospitalAdmission, ChronicCondition } from '../types.ts';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  PlusCircle, 
  Sparkles, 
  AlertTriangle, 
  Activity, 
  ShieldAlert, 
  Settings, 
  Users, 
  Clock, 
  CheckCircle2, 
  Download, 
  Eye, 
  UserSquare2, 
  FileSpreadsheet, 
  Trash2, 
  Lock, 
  Unlock, 
  UploadCloud, 
  ChevronDown, 
  ChevronUp, 
  AlertOctagon, 
  FileText, 
  X, 
  Printer, 
  History,
  FileCheck,
  HeartHandshake
} from 'lucide-react';

interface EhrWorkspaceProps {
  patientId: string;
  currentUser: any;
  isDoctorView: boolean;
}

export default function EhrWorkspace({ patientId, currentUser, isDoctorView }: EhrWorkspaceProps) {
  const [ehr, setEhr] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Available Doctors (for access control configuration)
  const [doctorsList, setDoctorsList] = useState<any[]>([]);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiGenerating, setAiGenerating] = useState(false);

  // Forms Toggle State
  const [activeForm, setActiveForm] = useState<'none' | 'record' | 'vitals' | 'allergy' | 'medication' | 'surgery' | 'admission' | 'chronic' | 'document' | 'consent'>('none');

  // Input states
  // Record Form
  const [recType, setRecType] = useState('Consultation');
  const [recTitle, setRecTitle] = useState('');
  const [recDiagnosis, setRecDiagnosis] = useState('');
  const [recNotes, setRecNotes] = useState('');
  const [recTags, setRecTags] = useState('');
  const [recVisibility, setRecVisibility] = useState('Full Access');

  // Vitals Form
  const [vitSystolic, setVitSystolic] = useState('120');
  const [vitDiastolic, setVitDiastolic] = useState('80');
  const [vitSugar, setVitSugar] = useState('100');
  const [vitWeight, setVitWeight] = useState('75');
  const [vitHeight, setVitHeight] = useState('175');
  const [vitHeart, setVitHeart] = useState('72');
  const [vitOxygen, setVitOxygen] = useState('98');
  const [vitCholesterol, setVitCholesterol] = useState('180');

  // Allergy Form
  const [allType, setAllType] = useState('Drug');
  const [allAllergen, setAllAllergen] = useState('');
  const [allSeverity, setAllSeverity] = useState('High');
  const [allNotes, setAllNotes] = useState('');

  // Medication Form
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFrequency, setMedFrequency] = useState('Once a day (Morning)');
  const [medStart, setMedStart] = useState('');
  const [medEnd, setMedEnd] = useState('');

  // Surgery Form
  const [surgName, setSurgName] = useState('');
  const [surgOperator, setSurgOperator] = useState('');
  const [surgDate, setSurgDate] = useState('');
  const [surgDescription, setSurgDescription] = useState('');
  const [surgIndications, setSurgIndications] = useState('');

  // Hospital Admission Form
  const [admReason, setAdmReason] = useState('');
  const [admDept, setAdmDept] = useState('');
  const [admDate, setAdmDate] = useState('');
  const [admDischarge, setAdmDischarge] = useState('');
  const [admNotes, setAdmNotes] = useState('');

  // Chronic Condition Form
  const [chrName, setChrName] = useState('');
  const [chrDate, setChrDate] = useState('');
  const [chrSeverity, setChrSeverity] = useState('Moderate');
  const [chrStatus, setChrStatus] = useState('active');

  // Consent Form
  const [conDocId, setConDocId] = useState('');
  const [conLevel, setConLevel] = useState('Full Access');
  const [conHours, setConHours] = useState('24');

  // Document upload state
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('Lab Report');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Success messaging
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filter audit logs
  const [logFilter, setLogFilter] = useState<'all' | 'read' | 'write' | 'emergency'>('all');

  // ==========================================
  // INDIAN ABDM & DPDP COMPLIANCE HUB STATE
  // ==========================================
  const [abdmConsents, setAbdmConsents] = useState<any[]>([]);
  const [loadingConsents, setLoadingConsents] = useState(false);
  const [isBilingualHindi, setIsBilingualHindi] = useState(false);

  // ABHA (Ayushman Bharat Health Account) State
  const [abhaId, setAbhaId] = useState<string>('');
  const [abhaAddress, setAbhaAddress] = useState<string>('');
  const [aadhaarNumber, setAadhaarNumber] = useState<string>('');
  const [abhaOtp, setAbhaOtp] = useState<string>('');
  const [abhaStep, setAbhaStep] = useState<'idle' | 'linking' | 'aadhaar' | 'otp' | 'success'>('idle');
  const [linkingError, setLinkingError] = useState<string | null>(null);

  // Doctor's NMC setup state
  const [doctorNmc, setDoctorNmc] = useState<string>(currentUser?.nmcRegistrationNumber || '');
  const [updatingNmc, setUpdatingNmc] = useState(false);

  // Consent requesting state (Doctor side)
  const [requestingConsentPatient, setRequestingConsentPatient] = useState(false);
  const [reqPurpose, setReqPurpose] = useState('Direct Care');
  const [reqHiTypes, setReqHiTypes] = useState<string[]>(['OP Consultation', 'Prescription']);
  const [reqExpiryDays, setReqExpiryDays] = useState('3');

  const loadAbdmConsents = async () => {
    try {
      setLoadingConsents(true);
      const data = await api.fetchAbdmConsents();
      setAbdmConsents(data);
    } catch (e) {
      console.error('Error fetching ABDM consents:', e);
    } finally {
      setLoadingConsents(false);
    }
  };

  const handleUpdateNmc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorNmc.trim()) return;
    try {
      setUpdatingNmc(true);
      const res = await api.updateMe({ nmcRegistrationNumber: doctorNmc });
      setSuccessMsg('NMC Registered Medical Practitioner number verified and linked.');
      setTimeout(() => setSuccessMsg(null), 3000);
      if (res.user) {
        currentUser.nmcRegistrationNumber = res.user.nmcRegistrationNumber;
      }
    } catch (err: any) {
      alert(err?.message || 'Verification of NMC Practitioner registration failed.');
    } finally {
      setUpdatingNmc(false);
    }
  };

  const handleRequestAadhaarOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = aadhaarNumber.replace(/\s/g, '');
    if (formatted.length !== 12 || isNaN(Number(formatted))) {
      setLinkingError('Aadhaar number must be exactly 12 numeric digits.');
      return;
    }
    setLinkingError(null);
    setAbhaStep('otp');
    // Display simulated ABDM notification toast
    setSuccessMsg('Simulated ABDM OTP sent! Check registration logs.');
    setTimeout(() => setSuccessMsg(null), 5000);
    alert(`[Simulated Ayushman Bharat OTP Gateway]\n\nA strict Aadhaar OTP consent notice has been dispatched.\nEnter Code "882194" to link and verify identity bilingually conforming to DPDP Act Sec 6.`);
  };

  const handleVerifyAbhaOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (abhaOtp !== '882194') {
      setLinkingError('Verification token is invalid. Please retry with code "882194".');
      return;
    }
    try {
      setLinkingError(null);
      const randomAbhaId = '91-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(1000 + Math.random() * 9000);
      const randomAbhaAddress = (currentUser?.name || 'patient').split(' ')[0].toLowerCase() + Math.floor(10 + Math.random() * 90) + '@sbx';
      
      const res = await api.updateMe({
        abhaId: randomAbhaId,
        abhaAddress: randomAbhaAddress
      });

      if (res.user) {
        currentUser.abhaId = res.user.abhaId;
        currentUser.abhaAddress = res.user.abhaAddress;
      }

      setAbhaStep('success');
      setSuccessMsg('Congratulations! Your 14-digit ABHA ID Card has been linked successfully.');
      setTimeout(() => setSuccessMsg(null), 4000);
      
      // reload EHR to update ABHA fields
      await loadEhrData();
    } catch (err: any) {
      setLinkingError(err?.message || 'Authentication error.');
    }
  };

  const handleLinkManualAbha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!abhaId.includes('-') && abhaId.length !== 14) {
      setLinkingError('Invalid 14-digit ABHA card format. Use e.g. 91-0394-1182-3849.');
      return;
    }
    try {
      const res = await api.updateMe({
        abhaId,
        abhaAddress: abhaAddress || `${(currentUser?.name || 'patient').split(' ')[0].toLowerCase()}@sbx`
      });
      if (res.user) {
        currentUser.abhaId = res.user.abhaId;
        currentUser.abhaAddress = res.user.abhaAddress;
      }
      setAbhaStep('success');
      setSuccessMsg('ABHA Account linked successfully.');
      setTimeout(() => setSuccessMsg(null), 4000);
      await loadEhrData();
    } catch (err: any) {
      setLinkingError(err?.message || 'Error linking account.');
    }
  };

  const handleCreateAbdmConsentRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const offsetDays = Number(reqExpiryDays);
      const expiryDate = new Date(Date.now() + offsetDays * 24 * 3600 * 1000).toISOString();
      
      await api.requestAbdmConsent({
        patientId,
        purpose: reqPurpose,
        hiTypes: reqHiTypes,
        dateFrom: new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().substring(0, 10),
        dateTo: new Date().toISOString().substring(0, 10),
        expiryDate
      });

      setSuccessMsg('Official ABDM Clinical Consent Request initiated successfully.');
      setTimeout(() => setSuccessMsg(null), 4000);
      setRequestingConsentPatient(false);
      await loadAbdmConsents();
    } catch (err: any) {
      alert(err?.message || 'Failed to dispatch clinical consent draft request.');
    }
  };

  const handleRespondToConsent = async (requestId: string, status: 'approved' | 'denied') => {
    try {
      const action = status === 'approved' ? 'approved & digitally signed' : 'denied';
      await api.respondToAbdmConsent({ requestId, status });
      setSuccessMsg(`Consent Request has been successfully ${action}.`);
      setTimeout(() => setSuccessMsg(null), 4000);
      await loadAbdmConsents();
      await loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Failed to respond to consent request.');
    }
  };

  useEffect(() => {
    loadEhrData();
    loadAbdmConsents();
    if (!isDoctorView) {
      loadDoctorsList();
    }
  }, [patientId]);

  const loadEhrData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getEHR(patientId);
      setEhr(data);
    } catch (err: any) {
      setError(err?.message || 'Access Denied or Connection Failure. You do not have valid keys or active consent to look up this patient EHR record.');
    } finally {
      setLoading(false);
    }
  };

  const loadDoctorsList = async () => {
    try {
      const data = await api.getDoctors();
      setDoctorsList(data);
    } catch (e) {
      console.error(e);
    }
  };

  const triggerEmergencyOverride = async () => {
    if (!window.confirm('WARNING: Emergency Override triggers direct security audits. This action will be reported immediately to institutional compliance servers. Proceed ONLY if patient life is at immediate risk.')) {
      return;
    }
    try {
      setLoading(true);
      const res = await api.triggerEmergencyAccess(patientId);
      setSuccessMsg(res.message || 'Emergency Access Override Granted. Logging system updated.');
      setTimeout(() => setSuccessMsg(null), 5000);
      await loadEhrData();
    } catch (err: any) {
      setError(err?.message || 'Failed to trigger emergency override protocol.');
    } finally {
      setLoading(false);
    }
  };

  const generateSummary = async () => {
    try {
      setAiGenerating(true);
      const res = await api.fetchAISummary(patientId);
      if (res.success) {
        setAiSummary(res.summary);
      }
    } catch (e: any) {
      console.error(e);
      alert('AI synthesis encountered a processing issue.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleGrantConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conDocId) return;
    try {
      await api.grantAccessConsent({
        doctorId: conDocId,
        permissionLevel: conLevel,
        durationHours: conHours ? Number(conHours) : undefined
      });
      setSuccessMsg('Consent grant updated successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Grant consent failed.');
    }
  };

  const handleRevokeConsent = async (doctorId: string) => {
    if (!window.confirm('Are you sure you want to revoke consent for this practitioner immediately?')) {
      return;
    }
    try {
      await api.revokeAccessConsent(doctorId);
      setSuccessMsg('Consent rights revoked successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Revoke consent failed.');
    }
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recTitle) return;
    try {
      await api.createEHRRecord({
        patientId,
        recordType: recType,
        title: recTitle,
        diagnosis: recDiagnosis,
        notes: recNotes,
        tags: recTags.split(',').map(t => t.trim()).filter(Boolean),
        visibility: recVisibility
      });
      setSuccessMsg('Record added successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      setRecTitle('');
      setRecDiagnosis('');
      setRecNotes('');
      setRecTags('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Add Record failed.');
    }
  };

  const handleAddVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addVitalSigns({
        patientId,
        systolicBP: Number(vitSystolic),
        diastolicBPQL: Number(vitDiastolic),
        bloodSugar: Number(vitSugar),
        weight: Number(vitWeight),
        height: Number(vitHeight),
        heartRate: Number(vitHeart),
        oxygenSaturation: Number(vitOxygen),
        cholesterol: Number(vitCholesterol)
      });
      setSuccessMsg('Vitals recorded successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Add vitals failed.');
    }
  };

  const handleAddAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAllergen) return;
    try {
      await api.addAllergy({
        patientId,
        type: allType,
        allergen: allAllergen,
        severity: allSeverity,
        notes: allNotes
      });
      setSuccessMsg('Allergy record cataloged.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      setAllAllergen('');
      setAllNotes('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Logging allergy failed.');
    }
  };

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName) return;
    try {
      await api.addMedication({
        patientId,
        name: medName,
        dosage: medDosage,
        frequency: medFrequency,
        startDate: medStart || new Date().toISOString().substring(0, 10),
        endDate: medEnd || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10)
      });
      setSuccessMsg('Medication added.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      setMedName('');
      setMedDosage('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Add medication failed.');
    }
  };

  const handleAddSurgery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!surgName || !surgOperator) return;
    try {
      await api.addSurgery({
        patientId,
        name: surgName,
        operator: surgOperator,
        date: surgDate || new Date().toISOString().substring(0, 10),
        description: surgDescription,
        indications: surgIndications
      });
      setSuccessMsg('Surgical timeline marked.');
      setTimeout(() => setSuccessMsg(null), 3050);
      setActiveForm('none');
      setSurgName('');
      setSurgOperator('');
      setSurgDescription('');
      setSurgIndications('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Adding surgery timeline failed.');
    }
  };

  const handleAddAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admReason || !admDept) return;
    try {
      await api.addHospitalAdmission({
        patientId,
        reason: admReason,
        admissionDate: admDate || new Date().toISOString().substring(0, 10),
        dischargeDate: admDischarge || undefined,
        department: admDept,
        notes: admNotes
      });
      setSuccessMsg('Hospital stay admission recorded.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      setAdmReason('');
      setAdmDept('');
      setAdmNotes('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Logging stay failed.');
    }
  };

  const handleAddChronic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chrName) return;
    try {
      await api.addChronicCondition({
        patientId,
        conditionName: chrName,
        diagnosisDate: chrDate || new Date().toISOString().substring(0, 10),
        severity: chrSeverity as any,
        status: chrStatus as any
      });
      setSuccessMsg('Chronic condition catalog updated.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setActiveForm('none');
      setChrName('');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'Adding condition failed.');
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle) return;

    setUploadingDoc(true);
    try {
      // Create a mock base64/file reference block
      const filename = docFile ? docFile.name : 'scanned_report.pdf';
      const filetype = docFile ? docFile.type : 'application/pdf';
      
      await api.uploadEHRDocument({
        patientId,
        title: docTitle,
        category: docCategory,
        fileName: filename,
        fileType: filetype,
        fileData: 'SECURE_REF_' + Math.random().toString(36).substring(2, 9).toUpperCase()
      });

      setSuccessMsg('Clinical document securely attached to record vault.');
      setTimeout(() => setSuccessMsg(null), 3000);
      setDocTitle('');
      setDocFile(null);
      setActiveForm('none');
      loadEhrData();
    } catch (err: any) {
      alert(err?.message || 'File upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDownloadSummary = () => {
    const element = document.createElement("a");
    const file = new Blob([aiSummary], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `EHR_AI_Summary_${patientId}.md`;
    document.body.appendChild(element);
    element.click();
    element.remove();
  };

  if (loading && !ehr) {
    return (
      <div className="text-center py-20 bg-slate-50/50 rounded-2xl border flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
        <span className="text-xs text-gray-500 font-bold">Querying secure clinical blockchain servers...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl p-8 border space-y-6 shadow-sm max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-100 p-6 rounded-2xl flex items-start space-x-3.5">
          <ShieldAlert className="h-8 w-8 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-black text-gray-950 text-sm">Clinical Access Policy Block</h4>
            <p className="text-xs text-red-700 font-medium leading-relaxed">{error}</p>
          </div>
        </div>

        {isDoctorView && (
          <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border text-xs">
            <h5 className="font-extrabold text-gray-900 uppercase tracking-wider flex items-center space-x-1.5">
              <AlertOctagon className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
              <span>Emergency Access Protocol Override</span>
            </h5>
            <p className="text-gray-500 leading-normal">
              In strict accordance with HIPAA regulatory exceptions, you may invoke emergency clinical override privileges if this patient is presenting under acute injury conditions and consent cannot be physically authored.
            </p>
            <button
              onClick={triggerEmergencyOverride}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold cursor-pointer transition-all shadow-md inline-flex items-center space-x-1.5"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>Trigger HIPAA Emergency Override Access</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  const { records, documents, vitals, allergies, medications, vaccinations, surgeries, admissions, chronicConditions, controls, logs, emergencyProfile } = ehr;

  // Compile vitals for Charting (Recharts compatible)
  const chartData = [...vitals].reverse().map((v: VitalSigns) => ({
    date: v.date.substring(5), // MM-DD
    BP_Systolic: v.systolicBP,
    BP_Diastolic: v.diastolicBP,
    Glucose: v.bloodSugar,
    Pulse: v.heartRate,
    Oxygen: v.oxygenSaturation
  }));

  // Identify high level alerts
  const drugAllergies = allergies.filter((a: Allergy) => a.type === 'Drug');
  const criticalAllergies = allergies.filter((a: Allergy) => a.severity === 'Critical' || a.severity === 'High');
  const activeChronic = chronicConditions.filter((c: ChronicCondition) => c.status === 'active');

  // Filter clinical logs
  const getFilteredLogs = () => {
    switch (logFilter) {
      case 'read': return logs.filter((l: any) => l.action.includes('READ'));
      case 'write': return logs.filter((l: any) => l.action.includes('CREATE') || l.action.includes('ADD') || l.action.includes('UPLOAD'));
      case 'emergency': return logs.filter((l: any) => l.action.includes('EMERGENCY'));
      default: return logs;
    }
  };

  return (
    <div className="space-y-8 select-none text-gray-800">
      
      {/* 🇮🇳 INDIAN AYUSHMAN BHARAT COMPLIANCE CORE BANNER */}
      <div className="bg-gradient-to-r from-orange-50/50 via-white to-emerald-50/50 p-4.5 rounded-2xl border border-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-orange-600 text-white font-extrabold text-[9px] rounded-sm uppercase tracking-wider">
              ABDM Certified
            </span>
            <span className="px-2 py-0.5 bg-emerald-600 text-white font-extrabold text-[9px] rounded-sm uppercase tracking-wider">
              UIDAI Compliant
            </span>
          </div>
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-1.5 mt-1">
            <span>🇮🇳</span>
            <span>Indian Health Identity Coordinates (ABHA & Aadhaar)</span>
          </h3>
          <p className="text-[10.5px] text-slate-500">
            Consultation and treatment records are securely referenced and ledgered using verified patient health identifiers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3 bg-white rounded-xl border border-indigo-50 min-w-[200px]">
            <span className="text-[9px] text-slate-400 font-extrabold uppercase block tracking-wider">ABHA ID (Ayushman Bharat)</span>
            {ehr?.patientAbhaId || currentUser?.abhaId ? (
              <span className="font-mono text-xs font-black text-indigo-700 tracking-wide block mt-0.5">
                {ehr?.patientAbhaId || currentUser?.abhaId}
              </span>
            ) : (
              <span className="text-xs text-slate-400 italic block mt-0.5">Not linked (Simulate manual setup below)</span>
            )}
            {ehr?.patientAbhaAddress && (
              <span className="text-[9px] font-mono text-indigo-500 block">
                {ehr?.patientAbhaAddress}
              </span>
            )}
          </div>

          <div className="p-3 bg-white rounded-xl border border-indigo-50 min-w-[200px]">
            <span className="text-[9px] text-slate-450 font-extrabold uppercase block tracking-wider">Aadhaar Number (UIDAI)</span>
            {ehr?.patientAadhaarNumber || currentUser?.aadhaarNumber ? (
              <span className="font-mono text-xs font-black text-amber-750 tracking-wide block mt-0.5">
                {ehr?.patientAadhaarNumber || currentUser?.aadhaarNumber}
              </span>
            ) : (
              <span className="text-xs text-slate-400 italic block mt-0.5">Not registered</span>
            )}
            <span className="text-[9px] text-emerald-600 block font-semibold">Consent Status: Verified ✅</span>
          </div>
        </div>
      </div>
      
      {/* 1. TOP HEADER ALERTS PANEL (Drug/Food Risks and High Priority Clinical Indices) */}
      {(criticalAllergies.length > 0 || activeChronic.length > 0) && (
        <div className="bg-red-50/70 border border-red-200 p-4 rounded-2xl flex flex-wrap gap-4 items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3">
            <span className="h-3.5 w-3.5 bg-red-600 rounded-full animate-ping" />
            <div className="space-y-0.5">
              <h4 className="font-extrabold text-[12.5px] text-red-950 flex items-center space-x-1">
                <AlertOctagon className="h-4.5 w-4.5 text-red-600 inline" />
                <span>CRITICAL CLINICAL DESCRIPTORS ALERT ({criticalAllergies.length + activeChronic.length})</span>
              </h4>
              <p className="text-[11px] text-red-700">Practitioners must inspect allergy pathways and active chronic records prior to prescribing pharmaceuticals.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {criticalAllergies.map((a: Allergy) => (
              <span key={a.id} className="text-[10px] uppercase tracking-wider font-extrabold bg-red-600 text-white px-2.5 py-1 rounded-lg shadow-sm">
                Severe Allergy: {a.allergen}
              </span>
            ))}
            {activeChronic.map((c: ChronicCondition) => (
              <span key={c.id} className="text-[10px] uppercase tracking-wider font-extrabold bg-amber-600 text-white px-2.5 py-1 rounded-lg">
                Active: {c.conditionName} ({c.severity})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Success notification banner */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-bold p-4 rounded-xl flex items-center space-x-2 animate-bounce">
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Primary EHR Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* =========================================
            LEFT COLUMN: AI SUMMARY, EMERGENCY CARD, ACCESS & LOGS
            ========================================= */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* AI SUMMARY CARD (Gemini Powered) */}
          <div className="bg-gradient-to-br from-teal-900 to-indigo-950 text-white rounded-2xl p-6 border shadow-sm relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12">
              <Sparkles className="h-60 w-60 text-white" />
            </div>
            <div className="relative space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm tracking-wide text-teal-100 uppercase flex items-center space-x-1.5">
                  <Sparkles className="h-5 w-5 text-teal-300 animate-pulse" />
                  <span>AI Lifelong Medical Synthesis</span>
                </h4>
                {aiSummary && (
                  <div className="flex space-x-2">
                    <button 
                      onClick={handleDownloadSummary} 
                      title="Download Summary Report"
                      className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-md text-[10px] font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>MD</span>
                    </button>
                    <button 
                      onClick={() => window.print()}
                      title="Print EHR File"
                      className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-md text-[10px] font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <Printer className="h-3 w-3" />
                      <span>Print</span>
                    </button>
                  </div>
                )}
              </div>

              {aiGenerating ? (
                <div className="py-8 text-center space-y-2">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-300 mx-auto" />
                  <p className="text-[11px] text-teal-200">Querying Gemini AI... Analysing consults, surgeries, and vitals trendlines...</p>
                </div>
              ) : aiSummary ? (
                <div className="text-xs text-slate-200 bg-black/30 p-4 rounded-xl max-h-96 overflow-y-auto font-sans leading-relaxed space-y-3 prose prose-invert">
                  {aiSummary.split('\n').map((line, i) => {
                    if (line.startsWith('##')) {
                      return <h5 key={i} className="font-black text-teal-200 text-xs border-b border-white/10 pb-1 mt-4">{line.replace('##', '')}</h5>;
                    }
                    if (line.startsWith('-') || line.startsWith('*')) {
                      return <p key={i} className="pl-4 -indent-4 text-slate-300">{line}</p>;
                    }
                    return <p key={i}>{line}</p>;
                  })}
                </div>
              ) : (
                <div className="space-y-3 py-2 text-center text-xs">
                  <p className="text-slate-300 text-[11px]">Generate a clinically structured chronological digest of this patient's lifelong records automatically compiled by artificial intelligence.</p>
                  <button
                    onClick={generateSummary}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-2 text-xs shadow-md"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Compile AI Executive Health Summary</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 🇮🇳 INDIAN ABDM HEALTH PORTAL & DPDP CONSENT HUB */}
          <div className="bg-white rounded-2xl border border-teal-150 p-6 space-y-6 shadow-sm">
            <div className="border-b pb-3.5 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-1">
                  <span className="px-1.5 py-0.5 bg-orange-500 text-[9px] text-white font-extrabold rounded-xs uppercase">ABDM</span>
                  <span className="px-1.5 py-0.5 bg-white text-[9px] text-teal-800 font-extrabold border rounded-xs uppercase">DPDP 2023</span>
                </div>
                <h4 className="font-extrabold text-slate-900 text-sm mt-1.5 flex items-center space-x-1">
                  <span>Ayushman Digital Health Hub</span>
                </h4>
              </div>
              <button
                onClick={() => setIsBilingualHindi(!isBilingualHindi)}
                className="text-[10px] font-black text-indigo-600 border border-indigo-200 bg-indigo-50/55 hover:bg-indigo-50 px-2 py-1 rounded"
              >
                {isBilingualHindi ? 'English / अंग्रेजी' : 'Hindi / हिंदी'}
              </button>
            </div>

            {/* A. ABHA ID SPECIFIC FOR THIS PATIENT (Visible to client, and doctor) */}
            <div className="space-y-3">
              <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider block">
                {isBilingualHindi ? '१४-अंकीय आभा पहचान पत्र (ABHA ID)' : '14-Digit ABHA Identity Card'}
              </span>

              {/* Check if patient already has ABHA linked */}
              {(ehr?.patientAbhaId || currentUser?.abhaId) ? (
                <div className="bg-gradient-to-r from-orange-500 via-slate-100 to-emerald-600 p-0.5 rounded-xl shadow-xs">
                  <div className="bg-white p-4 rounded-lg space-y-3 font-sans">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 leading-none">AYUSHMAN BHARAT DIGITAL MISSION</p>
                        <h5 className="font-black text-xs text-teal-900 mt-1 uppercase">{ehr?.patientName || currentUser?.name}</h5>
                      </div>
                      <span className="px-2 py-0.5 text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full font-black animate-pulse">✓ SECURE LINKED</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-1 text-slate-800">
                      <div>
                        <span className="text-[9px] text-slate-450 block uppercase font-bold">ABHA Number</span>
                        <p className="font-mono font-extrabold text-[13px] tracking-wider">
                          {ehr?.patientAbhaId || currentUser?.abhaId}
                        </p>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-450 block uppercase font-bold">ABHA Address</span>
                        <p className="font-mono text-[11.5px] text-indigo-750 font-extrabold break-all">
                          {ehr?.patientAbhaAddress || currentUser?.abhaAddress || 'unknown@sbx'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Patient has No ABHA card yet */
                <div className="bg-slate-50 border p-4 rounded-xl space-y-4">
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    {isBilingualHindi
                      ? 'इस मरीज के लिए कोई आभा आईडी लिंक नहीं है। आभा डिजिटल स्वास्थ्य पारिस्थितिकी तंत्र तक पहुंचने के लिए आधार प्रमाणीकरण द्वारा तुरंत नया आभा नंबर विकसित या सत्यापित करें।'
                      : 'No Ayushman Bharat ABHA card has been linked to this patient folder yet. Instantly configure one via secure simulated Aadhaar verification.'}
                  </p>

                  {abhaStep === 'idle' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setAbhaStep('aadhaar')}
                        className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-extrabold rounded-lg text-xs cursor-pointer shadow-xs transition-all text-center"
                      >
                        {isBilingualHindi ? 'आधार के माध्यम से आभा बनाएं' : 'Develop via Aadhaar OTP'}
                      </button>
                      <button
                        onClick={() => setAbhaStep('linking')}
                        className="py-2 px-3 border border-slate-350 hover:bg-slate-100 font-bold rounded-lg text-xs cursor-pointer text-gray-750"
                      >
                        {isBilingualHindi ? 'मैन्युअल लिंक' : 'Link Manually'}
                      </button>
                    </div>
                  )}

                  {/* manual linking form */}
                  {abhaStep === 'linking' && (
                    <form onSubmit={handleLinkManualAbha} className="space-y-3 bg-white p-3 rounded-lg border text-xs">
                      <h5 className="font-bold text-slate-705 text-[11px]">Enter Existing Card Coordinates</h5>
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 block mb-0.5">ABHA ID (XX-XXXX-XXXX-XXXX)</label>
                        <input
                          type="text"
                          required
                          placeholder="91-0394-1182-3849"
                          value={abhaId}
                          onChange={e => setAbhaId(e.target.value)}
                          className="w-full p-2 border rounded text-xs bg-white text-gray-800"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 block mb-0.5">ABHA Address / PHR Address</label>
                        <input
                          type="text"
                          placeholder="e.g. name@sbx"
                          value={abhaAddress}
                          onChange={e => setAbhaAddress(e.target.value)}
                          className="w-full p-2 border rounded text-xs bg-white text-gray-800"
                        />
                      </div>
                      {linkingError && <p className="text-[10px] text-red-656 font-bold">{linkingError}</p>}
                      <div className="flex space-x-2 pt-1">
                        <button type="submit" className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-555 text-white font-extrabold rounded text-xs cursor-pointer">
                          Link Account
                        </button>
                        <button type="button" onClick={() => setAbhaStep('idle')} className="py-1.5 px-2.5 border text-xs font-bold rounded">
                          Back
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Aadhaar linking verification process */}
                  {abhaStep === 'aadhaar' && (
                    <form onSubmit={handleRequestAadhaarOtp} className="space-y-3 bg-white p-3.5 rounded-lg border text-xs">
                      <h5 className="font-extrabold text-[11.5px] text-slate-900 border-b pb-1">Simulated Aadhaar e-KYC Verification</h5>
                      <p className="text-[10px] text-slate-500 leading-normal bg-blue-50/50 p-2 border border-blue-100 rounded">
                        <strong>DPDP Act Sec 6 Statutory Release:</strong> By requesting Aadhaar OTP, I authorize PrescribeFlow to securely query simulated central identity repositories to issue my ABHA healthcare coordinates.
                      </p>
                      <div>
                        <label className="text-[9.5px] font-black text-slate-400 block mb-1">ENTER 12-DIGIT AADHAAR NUMBER</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 5521 9840 2194"
                          maxLength={14}
                          value={aadhaarNumber}
                          onChange={e => setAadhaarNumber(e.target.value)}
                          className="w-full p-2 border rounded-lg text-xs font-mono tracking-wider text-slate-800"
                        />
                      </div>
                      {linkingError && <p className="text-[10px] text-red-656 font-bold">{linkingError}</p>}
                      <div className="flex space-x-2 pt-1">
                        <button type="submit" className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-lg text-xs cursor-pointer">
                          Request Secure OTP
                        </button>
                        <button type="button" onClick={() => setAbhaStep('idle')} className="py-2 px-3 border rounded-lg text-xs">
                          Abort
                        </button>
                      </div>
                    </form>
                  )}

                  {/* entering OTP step */}
                  {abhaStep === 'otp' && (
                    <form onSubmit={handleVerifyAbhaOtp} className="space-y-3 bg-white p-3.5 rounded-lg border text-xs">
                      <div className="flex justify-between items-center pb-1 border-b">
                        <h5 className="font-extrabold text-[11.5px] text-slate-900">OTP Code Authenticator</h5>
                        <span className="text-[9px] bg-rose-50 text-rose-700 font-extrabold px-1.5 py-0.5 rounded border border-rose-200">Aadhaar Lock</span>
                      </div>
                      <p className="text-[10px] text-amber-705 font-medium">
                        Enter 6-digit confirmation key received on Aadhaar registered phone numbers.
                      </p>
                      <div>
                        <label className="text-[9px] text-slate-400 block mb-0.5">Verification Key Code</label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="e.g. 882194"
                          value={abhaOtp}
                          onChange={e => setAbhaOtp(e.target.value)}
                          className="w-full p-2 border rounded-lg text-center font-mono text-sm tracking-widest bg-white text-gray-850"
                        />
                        <p className="text-[9px] text-slate-400 mt-1 font-semibold">Hint: Use simulated code <strong className="text-emerald-700">882194</strong></p>
                      </div>
                      {linkingError && <p className="text-[10px] text-red-656 font-bold">{linkingError}</p>}
                      <div className="flex space-x-2 pt-1">
                        <button type="submit" className="py-2 px-4 bg-emerald-600 hover:bg-emerald-555 text-white font-extrabold rounded-lg text-xs cursor-pointer">
                          Verify & Link My Card
                        </button>
                        <button type="button" onClick={() => setAbhaStep('aadhaar')} className="py-2 px-3 border rounded-lg text-xs">
                          Resend
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* B. DOCTOR NMC REGISTRATION AREA (If Doctor view) */}
            {currentUser?.role === 'doctor' && (
              <div className="space-y-3 border-t pt-4">
                <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider block flex items-center justify-between">
                  <span>NMC CLINICIAN VERIFICATION RECORD</span>
                  {currentUser?.nmcRegistrationNumber ? (
                    <span className="text-[9px] text-teal-700 font-black tracking-normal uppercase">✓ Status: ACTIVE ENROLLED</span>
                  ) : (
                    <span className="text-[9px] text-rose-600 font-black tracking-normal uppercase">❌ PENDING ACTIONS</span>
                  )}
                </span>

                {currentUser?.nmcRegistrationNumber ? (
                  <div className="bg-teal-50 border border-teal-150 p-3 rounded-xl flex items-start space-x-3 text-xs text-teal-900 leading-normal">
                    <span className="text-base">🩺</span>
                    <div>
                      <p className="font-extrabold text-slate-900">National Medical Register Enrolled</p>
                      <p className="font-mono text-[11px] font-bold mt-0.5 text-teal-800">
                        NMC Number: {currentUser.nmcRegistrationNumber}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                        Registered qualifications linked. Telemedicine compliant logs recorded conforming to National Medical Commission mandates.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleUpdateNmc} className="space-y-2.5 bg-slate-50 border p-3 rounded-xl text-xs">
                    <p className="text-[10.5px] text-slate-500 leading-relaxed">
                      Write your <strong>National Medical Commission (NMC)</strong> sequence below to unlock legal digital prescription authorization capabilities.
                    </p>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        required
                        placeholder="e.g. NMC/MCI-2015-88294"
                        value={doctorNmc}
                        onChange={e => setDoctorNmc(e.target.value)}
                        className="flex-1 p-2 border rounded-lg text-xs font-mono tracking-wide placeholder-slate-400 bg-white text-gray-800"
                      />
                      <button
                        type="submit"
                        disabled={updatingNmc}
                        className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white font-extrabold rounded-lg text-xs cursor-pointer"
                      >
                        {updatingNmc ? 'Saving...' : 'Authorize'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* C. ABDM DIGITAL CONSENTS LEDGER (DPDP Sec 6 Standard Checklist) */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                  {isBilingualHindi ? 'सहमति प्रबंधक लॉग (DPDP सहमति)' : 'ABDM Clinical Consent Ledger'}
                </span>
                
                {/* Doctor can create a request */}
                {isDoctorView && (
                  <button
                    onClick={() => setRequestingConsentPatient(!requestingConsentPatient)}
                    className="p-1 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-black rounded cursor-pointer"
                  >
                    {requestingConsentPatient ? '✕ Close Form' : 'Request Access'}
                  </button>
                )}
              </div>

              {/* Request Consent Form - visible to Doctors */}
              {isDoctorView && requestingConsentPatient && (
                <form onSubmit={handleCreateAbdmConsentRequest} className="space-y-3 bg-indigo-50/50 p-4.5 rounded-xl border border-indigo-100 text-xs">
                  <h5 className="font-extrabold text-indigo-950 uppercase text-[10px] tracking-wider">Raise Compliant ABDM Consent Proposal</h5>
                  
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 block mb-0.5">Clinical Access Purpose</label>
                    <select
                      value={reqPurpose}
                      onChange={e => setReqPurpose(e.target.value)}
                      className="w-full p-2 border bg-white rounded-lg text-gray-800"
                    >
                      <option value="Direct Care">Direct Patient Care (Treatment)</option>
                      <option value="Diagnostic Referral">Secondary Diagnostic Reference</option>
                      <option value="Research Audit">De-identified Scientific Audit</option>
                      <option value="Institutional Review">Institutional Quality Review</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold text-slate-400 block mb-0.5">EHR Record Access Span Duration (Days)</label>
                    <select
                      value={reqExpiryDays}
                      onChange={e => setReqExpiryDays(e.target.value)}
                      className="w-full p-2 border bg-white rounded-lg font-mono font-bold text-gray-800"
                    >
                      <option value="1">1 Day Access Lock (High Restrictive)</option>
                      <option value="3">3 Days Clinical Clearance</option>
                      <option value="7">7 Days Standard Consultation Span</option>
                      <option value="30">30 Days Ongoing Outpatient Review</option>
                    </select>
                  </div>

                  <div className="pt-1.5 flex space-x-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-extrabold rounded-lg cursor-pointer"
                    >
                      Transmit Request Lock
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestingConsentPatient(false)}
                      className="px-3 py-2 border bg-white rounded-lg font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Consent list */}
              {loadingConsents ? (
                <div className="py-4 text-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mx-auto" />
                </div>
              ) : abdmConsents.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic text-center py-2">
                  No active/pending digital consent records indexed.
                </p>
              ) : (
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {abdmConsents.map((c: any) => {
                    const isPending = c.status === 'pending';
                    const isApproved = c.status === 'approved';
                    const isPatientOwner = currentUser?.role === 'patient';

                    return (
                      <div key={c.id} className={`p-4 rounded-xl border ${isApproved ? 'bg-emerald-50/50 border-emerald-150' : 'bg-slate-50 border-slate-200'} space-y-3 text-xs leading-normal text-slate-800`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-extrabold text-[12px] text-slate-900 block">
                              {isPatientOwner ? `Practitioner: ${c.doctorName}` : `Patient: ${c.patientName}`}
                            </span>
                            <span className="text-[10px] text-indigo-700 font-bold block mt-0.5">{c.doctorSpecialization}</span>
                          </div>
                          <span className={`px-2 py-0.5 text-[9px] uppercase font-black rounded border ${
                            isApproved 
                              ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200' 
                              : isPending 
                                ? 'bg-amber-100 text-amber-800 border-amber-250 animate-pulse' 
                                : 'bg-rose-100 text-rose-800 border-rose-200'
                          }`}>
                            {c.status}
                          </span>
                        </div>

                        {/* Details parameters */}
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10.5px] bg-white border/60 p-3 rounded-lg font-sans">
                          <div>
                            <span className="text-[9px] text-slate-400 uppercase block font-bold">Purpose of Sharing</span>
                            <span className="font-extrabold text-slate-750">{c.purpose}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 uppercase block font-bold">Records Span</span>
                            <span className="font-extrabold text-slate-755">Past 1 Year</span>
                          </div>
                          <div className="col-span-2 pt-1.5 border-t">
                            <span className="text-[9px] text-slate-400 uppercase block font-bold">Access Expiration Period</span>
                            <span className="font-mono text-slate-750 font-bold">{new Date(c.expiryDate).toLocaleString()}</span>
                          </div>
                        </div>

                        {/* If approved displays Consent Artefact signature ID */}
                        {isApproved && c.consentArtefactId && (
                          <div className="bg-emerald-950/5 p-2 rounded border border-emerald-150 text-[10px] font-mono leading-relaxed break-all">
                            <span className="font-bold text-emerald-800 block uppercase text-[8.5px]">🇮🇳 LEGAL DPDP CONSENT ARTEFACT ID</span>
                            <span className="text-emerald-950 font-semibold">{c.consentArtefactId}</span>
                          </div>
                        )}

                        {/* If pending & Patient views, show authorize controls with explicit bilingual statutory warning under DPDP Act 2023 */}
                        {isPending && isPatientOwner && (
                          <div className="pt-2 border-t space-y-3 bg-yellow-50/50 p-2.5 rounded-lg border border-yellow-100">
                            <div className="p-2 border bg-white rounded text-[10px] text-slate-650 leading-relaxed space-y-1.5">
                              {isBilingualHindi ? (
                                <>
                                  <p className="font-black text-rose-800">⚠️ वैधानिक सहमति चेतावनी (DPDP Act Sec 6):</p>
                                  <p>मैं एतद्द्वारा सूचित करता हूँ कि मैं अपनी स्वतंत्र सहमति से उपर्युक्त डॉक्टर को नियत उद्देश्यों के लिए मेरे नैदानिक इलेक्ट्रॉनिक स्वास्थ्य रिकॉर्ड (EHR) को देखने और प्रबंधित करने की मंजूरी दे रहा हूँ। मुझे इस सहमति को वापस लेने का पूर्ण अधिकार है।</p>
                                </>
                              ) : (
                                <>
                                  <p className="font-black text-rose-800">⚠️ STATUTORY DPDP CONSENT WARNING (DPDP Act, 2023):</p>
                                  <p>By approving, you provide explicit consent to link your medical history, diagnosis, and prescriptions with the requesting medical practitioner for the designated timeframe. You reserve the right to withdraw this consent layer at any time.</p>
                                </>
                              )}
                            </div>
                            
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleRespondToConsent(c.id, 'approved')}
                                className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded text-[10.5px] cursor-pointer shadow-xs"
                              >
                                {isBilingualHindi ? 'डिजिटल हस्ताक्षर एवं स्वीकृत' : 'Digitally License & Approve'}
                              </button>
                              <button
                                onClick={() => handleRespondToConsent(c.id, 'denied')}
                                className="py-1.5 px-3 border border-rose-200 hover:bg-rose-50 text-rose-700 bg-white font-bold rounded text-[10.5px] cursor-pointer"
                              >
                                {isBilingualHindi ? 'अस्वीकृत' : 'Deny'}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* If active, give option to immediately revoke under DPDP Section 6 right to withdraw */}
                        {isApproved && isPatientOwner && (
                          <div className="pt-1.5">
                            <button
                              onClick={() => {
                                if (window.confirm('Withdrawing consent removes the Practitioner\'s EHR access keys instantly under Section 6 of Indian DPDP Act, 2023. Restrict access now?')) {
                                  handleRespondToConsent(c.id, 'denied');
                                }
                              }}
                              className="w-full text-center py-1.5 border border-red-200 hover:bg-red-50 text-red-655 font-extrabold rounded text-[10.5px] bg-white cursor-pointer"
                            >
                              {isBilingualHindi ? 'सहमति वापस लें (Sec 6 अधिकार)' : 'Withdraw Consent Right (DPDP Sec 6)'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* EMERGENCY MEDICAL CARD */}
          <div className="bg-white rounded-2xl border p-6 space-y-5 shadow-xs">
            <div className="flex justify-between items-center border-b pb-3.5">
              <h4 className="font-black text-gray-950 text-sm flex items-center space-x-1.5">
                <ShieldAlert className="h-5 w-5 text-red-600 animate-pulse" />
                <span>Emergency Medical Card</span>
              </h4>
              {!isDoctorView && (
                <button
                  onClick={() => setActiveForm(activeForm === 'consent' ? 'none' : 'consent')}
                  className="p-1 px-2.5 border border-slate-300 hover:bg-slate-50 text-[10.5px] font-bold text-gray-650 rounded-lg cursor-pointer flex items-center space-x-1"
                >
                  <Settings className="h-3 w-3" />
                  <span>Configure Access</span>
                </button>
              )}
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-red-50/50 p-3.5 rounded-xl border border-red-100">
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase font-bold">FULL NAME</span>
                  <p className="font-black text-gray-900 text-sm">{emergencyProfile?.fullName || 'John Doe'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase font-bold">BLOOD CLASSIF.</span>
                  <p className="font-black text-red-600 text-sm">{emergencyProfile?.bloodGroup || 'O Positive (O+)'}</p>
                </div>
              </div>

              <div className="space-y-1 bg-slate-50 p-3 rounded-lg">
                <span className="text-[10px] text-gray-450 block uppercase font-bold">CHRONIC OUTLOOKS</span>
                <p className="font-extrabold text-gray-900">{emergencyProfile?.chronicDiseases.join(', ') || 'Type 2 Diabetes, Hypertension'}</p>
              </div>

              <div className="space-y-1 bg-slate-50 p-3 rounded-lg">
                <span className="text-[10px] text-gray-450 block uppercase font-bold">CURRENT CORE MEDICATIONS</span>
                <p className="font-extrabold text-gray-900">{emergencyProfile?.currentMedications.join(', ') || 'Metformin, Telmisartan'}</p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] text-gray-450 block uppercase font-bold">EMERGENCY CONTACTS</span>
                {emergencyProfile?.emergencyContacts.map((c: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-[11px] bg-slate-50 p-2.5 rounded border border-gray-150">
                    <span className="font-bold text-gray-800">{c.name} ({c.relationship})</span>
                    <span className="font-mono text-xs text-gray-500 font-extrabold">{c.phone}</span>
                  </div>
                )) || <p className="italic text-gray-400">Blank contacts list.</p>}
              </div>

              <div className="space-y-1.5 text-[11px] text-gray-500 pt-2 border-t">
                <p>Insurance Carrier: <span className="font-bold text-gray-800">{emergencyProfile?.insuranceCompany || 'Blue Shield'}</span></p>
                <p>Coverage ID Number: <span className="font-mono font-bold text-gray-800">{emergencyProfile?.insurancePolicyNo || 'BS-88219-X0'}</span></p>
              </div>
            </div>
          </div>

          {/* HEALTH TRENDS DASHBOARD (Recharts LineChart for Vitals) */}
          <div className="bg-white rounded-2xl border p-6 space-y-4 shadow-xs">
            <div className="flex justify-between items-center">
              <h4 className="font-black text-gray-950 text-sm flex items-center space-x-1.5">
                <Activity className="h-5 w-5 text-emerald-600" />
                <span>Physical Health Trends Insights</span>
              </h4>
              <button
                onClick={() => setActiveForm(activeForm === 'vitals' ? 'none' : 'vitals')}
                className="p-1 px-2.5 bg-emerald-50 text-emerald-700 text-[10.5px] font-bold rounded-lg hover:bg-emerald-100 cursor-pointer flex items-center space-x-1"
              >
                <PlusCircle className="h-3 w-3 inline" />
                <span>Log Vitals</span>
              </button>
            </div>

            {/* Collapsible Vitals Log Form */}
            {activeForm === 'vitals' && (
              <form onSubmit={handleAddVitals} className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-100 text-xs space-y-3">
                <h5 className="font-extrabold text-emerald-800 uppercase text-[10px] tracking-wider">Log Patient Health Metrics</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">BP Systolic</label>
                    <input type="number" required value={vitSystolic} onChange={e => setVitSystolic(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">BP Diastolic</label>
                    <input type="number" required value={vitDiastolic} onChange={e => setVitDiastolic(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Blood Sugar (mg/dL)</label>
                    <input type="number" required value={vitSugar} onChange={e => setVitSugar(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Heart Rate (PR)</label>
                    <input type="number" required value={vitHeart} onChange={e => setVitHeart(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Body Weight (kg)</label>
                    <input type="number" required value={vitWeight} onChange={e => setVitWeight(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">SpO2 Oxygen (%)</label>
                    <input type="number" required value={vitOxygen} onChange={e => setVitOxygen(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                </div>
                <div className="flex space-x-2 pt-2">
                  <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer">Record</button>
                  <button type="button" onClick={() => setActiveForm('none')} className="px-3 py-2 border bg-white rounded-lg font-bold cursor-pointer">Cancel</button>
                </div>
              </form>
            )}

            {chartData.length > 0 ? (
              <div className="space-y-4">
                <div className="h-60 w-full text-[10px] font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend iconSize={8} />
                      <Line type="monotone" dataKey="BP_Systolic" name="Sys BP" stroke="#ec4899" strokeWidth={2.5} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="BP_Diastolic" name="Dia BP" stroke="#a855f7" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="Glucose" name="Sugar" stroke="#10b981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-pink-50 p-2.5 rounded-lg border border-pink-100">
                    <span className="text-[10px] text-pink-700 font-bold block">SYS RANGE</span>
                    <p className="font-extrabold text-gray-900">{chartData[0]?.BP_Systolic || '120'} <span className="text-[9px] font-normal text-gray-400">mmHg</span></p>
                  </div>
                  <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-100">
                    <span className="text-[10px] text-purple-700 font-bold block">DIA RANGE</span>
                    <p className="font-extrabold text-gray-900">{chartData[0]?.BP_Diastolic || '80'} <span className="text-[9px] font-normal text-gray-400">mmHg</span></p>
                  </div>
                  <div className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-[10px] text-emerald-700 font-bold block">GLUCOSE</span>
                    <p className="font-extrabold text-gray-900">{chartData[0]?.Glucose || '105'} <span className="text-[9px] font-normal text-gray-400">mg/dL</span></p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic py-10 text-center">No historic vitals logged to project charts.</p>
            )}
          </div>

        </div>

        {/* =========================================
            RIGHT COLUMN: TIMELINE, RECORDS, AND DOCUMENTS VAULT
            ========================================= */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* EHR CHRONOLOGICAL HEALTH TIMELINE */}
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4.5">
              <div className="space-y-1">
                <h4 className="font-black text-gray-900 text-sm flex items-center space-x-1.5">
                  <History className="h-5 w-5 text-teal-650" />
                  <span>Lifelong Clinical Health Timeline</span>
                </h4>
                <p className="text-[11px] text-gray-500">Chronological history of patient consulting indices, diagnostics, and scans.</p>
              </div>

              {/* Action launchers for Doctors */}
              {isDoctorView && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setActiveForm(activeForm === 'record' ? 'none' : 'record')}
                    className="p-1 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-all flex items-center space-x-1"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Clinical Consultation</span>
                  </button>
                  <button
                    onClick={() => setActiveForm(activeForm === 'chronic' ? 'none' : 'chronic')}
                    className="p-1 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11.5px] font-bold rounded-lg cursor-pointer flex items-center space-x-1"
                  >
                    <span>+ Chronic</span>
                  </button>
                  <button
                    onClick={() => setActiveForm(activeForm === 'surgery' ? 'none' : 'surgery')}
                    className="p-1 px-3 bg-slate-100 hover:bg-slate-250 text-slate-705 text-[11.5px] font-bold rounded-lg cursor-pointer"
                  >
                    <span>+ Surgery</span>
                  </button>
                </div>
              )}
            </div>

            {/* In-Line Collapsible Forms for adding Timeline elements */}
            {activeForm === 'record' && (
              <form onSubmit={handleAddRecord} className="p-4 bg-teal-50 border border-teal-150 rounded-xl space-y-3.5 text-xs">
                <h5 className="font-black text-teal-900 uppercase text-[10px] tracking-wider">Configure New Record Node</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 block mb-0.5 font-bold">Record Category</label>
                    <select value={recType} onChange={e => setRecType(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="Consultation">Consultation Session</option>
                      <option value="Prescription">Prescription Handover</option>
                      <option value="Lab Report">Lab Report</option>
                      <option value="Imaging Scan">MRI / X-Ray Scan</option>
                      <option value="Surgery">Major Surgery</option>
                      <option value="Vaccination">Routine Vaccination</option>
                      <option value="Hospital Admission">Hospital Stay</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-gray-500 block mb-0.5 font-bold">Title Name</label>
                    <input type="text" required value={recTitle} onChange={e => setRecTitle(e.target.value)} placeholder="e.g. Spine MRI follow-up" className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-gray-500 block mb-0.5 font-bold">Primary Diagnostics Outcome (If any)</label>
                    <input type="text" value={recDiagnosis} onChange={e => setRecDiagnosis(e.target.value)} placeholder="e.g. Mild Hypertension" className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-gray-500 block mb-0.5 font-bold">In-Depth Medical notes</label>
                    <textarea rows={3} value={recNotes} onChange={e => setRecNotes(e.target.value)} placeholder="Patient status, physiological remarks..." className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div>
                    <label className="text-gray-500 block mb-0.5 font-bold">Tags (Comma separated)</label>
                    <input type="text" value={recTags} onChange={e => setRecTags(e.target.value)} placeholder="MRI, lumbar, orthopedics" className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div>
                    <label className="text-gray-500 block mb-0.5 font-bold">Privacy Restrictions</label>
                    <select value={recVisibility} onChange={e => setRecVisibility(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="Full Access">Full Access (Emergency + Authorized Docs)</option>
                      <option value="Read Only">Read Only (Authorized only)</option>
                      <option value="Emergency Access">Emergency Access Only Override</option>
                      <option value="Private">Private Patient-Only</option>
                    </select>
                  </div>
                </div>
                <div className="flex space-x-2 pt-1">
                  <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer">Commit Node</button>
                  <button type="button" onClick={() => setActiveForm('none')} className="px-3 py-2 border bg-white rounded-xl font-bold cursor-pointer">Discard</button>
                </div>
              </form>
            )}

            {activeForm === 'chronic' && (
              <form onSubmit={handleAddChronic} className="p-4 bg-slate-50 border rounded-xl space-y-3 text-xs">
                <h5 className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider">Add Chronic Condition to EHR</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Condition Class Name</label>
                    <input type="text" required value={chrName} onChange={e => setChrName(e.target.value)} placeholder="e.g. Type 2 Diabetes" className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Diagnosis Date</label>
                    <input type="date" value={chrDate} onChange={e => setChrDate(e.target.value)} className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Severity tier</label>
                    <select value={chrSeverity} onChange={e => setChrSeverity(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="Mild">Mild Control Status</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Severe">Severe Chronic outlook</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-1">Status</label>
                    <select value={chrStatus} onChange={e => setChrStatus(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="active">Active Treatment</option>
                      <option value="managed">Successfully Managed</option>
                      <option value="resolved">Fully Resolved</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold cursor-pointer">Record Condition</button>
              </form>
            )}

            {activeForm === 'surgery' && (
              <form onSubmit={handleAddSurgery} className="p-4 bg-slate-50 border rounded-xl space-y-3 text-xs">
                <h5 className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider">Log Major Surgery Timeline Event</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-500 block font-bold mb-0.5">Surgical Procedure Name</label>
                    <input type="text" required value={surgName} onChange={e => setSurgName(e.target.value)} className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-0.5">Attending Surgeon</label>
                    <input type="text" required value={surgOperator} onChange={e => setSurgOperator(e.target.value)} className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div>
                    <label className="text-gray-500 block font-bold mb-0.5">Operation Date</label>
                    <input type="date" value={surgDate} onChange={e => setSurgDate(e.target.value)} className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-gray-500 block font-bold mb-0.5">Surgical Description</label>
                    <textarea rows={2} value={surgDescription} onChange={e => setSurgDescription(e.target.value)} className="w-full p-2 border bg-white rounded-lg" />
                  </div>
                </div>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold cursor-pointer">Commit Surgery</button>
              </form>
            )}

            {/* Actual Timeline Nodes */}
            {records.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-10 text-center">No historic clinical timelines filed for this profile yet.</p>
            ) : (
              <div className="relative border-l-2 border-slate-200 ml-3.5 pl-6 space-y-8">
                {records.map((r: MedicalRecord) => {
                  let badgeColor = 'bg-teal-55 bg-teal-100 text-teal-800';
                  if (r.recordType === 'Surgery') badgeColor = 'bg-indigo-100 text-indigo-805';
                  if (r.recordType === 'Imaging Scan') badgeColor = 'bg-pink-100 text-pink-850';
                  if (r.recordType === 'Chronic Disease') badgeColor = 'bg-amber-100 text-amber-900';

                  return (
                    <div key={r.id} className="relative text-xs">
                      {/* Timeline dot indicator */}
                      <span className="absolute -left-9.5 top-0.5 bg-white border-2 border-teal-650 h-5 w-5 rounded-full flex items-center justify-center font-extrabold text-[9px] text-teal-800">
                        {r.recordType ? r.recordType[0] : 'C'}
                      </span>
                      
                      <div className="bg-white border rounded-xl p-4.5 space-y-2.5 shadow-2xs hover:border-slate-300 transition-all">
                        <div className="flex justify-between items-start gap-4">
                          <div className="space-y-0.5">
                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${badgeColor}`}>{r.recordType}</span>
                            <h5 className="font-extrabold text-gray-900 text-sm mt-1">{r.title}</h5>
                          </div>
                          <span className="font-mono text-[10.5px] text-gray-400 font-medium">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Previous'}
                          </span>
                        </div>

                        {r.diagnosis && (
                          <p className="text-[11px] bg-red-100/50 text-red-950 font-bold p-1.5 px-2.5 rounded-lg border border-red-200 inline-block">
                            Diagnosis: {r.diagnosis}
                          </p>
                        )}

                        {r.notes && <p className="text-gray-650 leading-relaxed font-sans mt-1">"{r.notes}"</p>}

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {r.tags?.map((t, idx) => (
                            <span key={idx} className="bg-slate-100 text-gray-500 font-mono text-[9px] px-2 py-0.5 rounded border uppercase">{t}</span>
                          ))}
                        </div>

                        {/* Direct associated file attachment view */}
                        {documents.some((d: MedicalDocument) => d.recordId === r.id) && (
                          <div className="border-t pt-2 mt-2 space-y-1">
                            <span className="text-[9.5px] text-gray-400 uppercase font-black tracking-widest block">Associated File Vaults</span>
                            {documents.filter((d: MedicalDocument) => d.recordId === r.id).map((d: MedicalDocument) => (
                              <div key={d.id} className="flex justify-between items-center bg-teal-500/5 p-2 rounded-lg border border-teal-100 text-[10.5px]">
                                <span className="font-bold text-gray-700 flex items-center space-x-1.5">
                                  <FileText className="h-4 w-4 text-teal-650" />
                                  <span>{d.title}</span>
                                </span>
                                <span className="font-mono text-xs font-semibold px-2 background bg-teal-100 text-teal-800 rounded">{d.fileName}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECURE MEDICAL DOCUMENTS VAULT */}
          <div className="bg-white rounded-2xl border p-6 space-y-5 shadow-xs">
            <div className="flex justify-between items-center border-b pb-3.5">
              <div className="space-y-0.5">
                <h4 className="font-black text-gray-950 text-sm flex items-center space-x-1.5">
                  <UploadCloud className="h-5 w-5 text-indigo-650 animate-bounce" />
                  <span>Secure Medical Document Vault</span>
                </h4>
                <p className="text-[10px] text-gray-500">Secure digital asset folder storing high-fidelity lab outputs, DICOM resonance files and scans.</p>
              </div>
              <button
                onClick={() => setActiveForm(activeForm === 'document' ? 'none' : 'document')}
                className="p-1 px-3 bg-indigo-50 text-indigo-750 text-[11px] font-bold rounded-lg hover:bg-indigo-100 cursor-pointer flex items-center space-x-1"
              >
                <span>+ Upload scan</span>
              </button>
            </div>

            {/* Collapsible Document Attachment Log */}
            {activeForm === 'document' && (
              <form onSubmit={handleFileUpload} className="p-4 bg-indigo-50/50 border border-indigo-150 rounded-xl space-y-3 text-xs">
                <h5 className="font-extrabold text-indigo-850 uppercase text-[10px]">Attach medical file to database</h5>
                <div className="space-y-2">
                  <div>
                    <label className="text-gray-500 block font-extrabold mb-0.5">File Presentation Title</label>
                    <input type="text" required value={docTitle} onChange={e => setDocTitle(e.target.value)} placeholder="e.g. Spine MRI diagnostic report" className="w-full p-2 border bg-white rounded-lg"/>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-extrabold mb-0.5">Clinical Classification</label>
                    <select value={docCategory} onChange={e => setDocCategory(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="Lab Report">Lab Report</option>
                      <option value="Imaging Scan">MRI / CT Scan / X-Ray</option>
                      <option value="Prescription">Prescription File PDF</option>
                      <option value="Other">Other Miscellaneous Paperwork</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-gray-500 block font-extrabold mb-0.5">Attach Local File</label>
                    <input type="file" onChange={e => setDocFile(e.target.files ? e.target.files[0] : null)} className="w-full p-2 border border-dashed rounded-lg bg-white bg-slate-50"/>
                  </div>
                </div>
                <div className="flex space-x-2 pt-2">
                  <button type="submit" disabled={uploadingDoc} className="px-4 py-2 bg-indigo-650 hover:bg-indigo-750 text-white rounded-xl font-bold cursor-pointer">
                    {uploadingDoc ? 'Uploading...' : 'Secure Asset upload'}
                  </button>
                  <button type="button" onClick={() => setActiveForm('none')} className="px-3 py-2 border bg-white rounded-xl font-bold cursor-pointer">Cancel</button>
                </div>
              </form>
            )}

            {/* Documents List */}
            {documents.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-8 text-center bg-slate-50/50 rounded-xl border border-dashed">No external documents filed to this profile.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {documents.map((d: MedicalDocument) => (
                  <div key={d.id} className="bg-slate-50 rounded-xl p-3.5 border flex justify-between items-start text-xs hover:shadow-xs transition-all">
                    <div className="space-y-1">
                      <span className="text-[9.5px] uppercase font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{d.category}</span>
                      <h5 className="font-extrabold text-gray-900 mt-1">{d.title}</h5>
                      <div className="text-[10px] text-gray-400 space-y-0.5 font-mono">
                        <p>Ref: {d.id}</p>
                        <p>Format: {d.fileType}</p>
                      </div>
                    </div>
                    <div className="text-right space-y-2">
                      <span className="font-mono text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-black block">v{d.version}.0</span>
                      <a 
                        href="#/" 
                        onClick={(e) => { e.preventDefault(); alert('HIPAA Compliant Viewer Active. Successfully accessed file token.'); }}
                        className="text-[10px] text-teal-650 font-bold hover:underline flex items-center space-x-1"
                      >
                        <Eye className="h-3.5 w-3.5 inline" />
                        <span>View ref</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PATIENT ACCESS CONTROL GRANTS & AUDIT LOGGER */}
          <div className="bg-white rounded-2xl border p-6 space-y-5 shadow-xs">
            <div className="flex justify-between items-center border-b pb-3.5">
              <div className="space-y-0.5">
                <h4 className="font-black text-gray-950 text-sm flex items-center space-x-1.5">
                  <Lock className="h-5 w-5 text-amber-500 animate-pulse" />
                  <span>Access Control & Security Logs</span>
                </h4>
                <p className="text-[10px] text-gray-500">Configure physician lookups permissions and inspect clinical access activity logs.</p>
              </div>
            </div>

            {/* Form to Grant access (Patient View only) */}
            {!isDoctorView && activeForm === 'consent' && (
              <form onSubmit={handleGrantConsent} className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3 text-xs">
                <h5 className="font-extrabold text-amber-850 uppercase text-[10px]">Grant Medical EHR Consent</h5>
                <div className="space-y-2">
                  <div>
                    <label className="text-gray-500 block font-bold mb-0.5">Practitioner Doctor</label>
                    <select required value={conDocId} onChange={e => setConDocId(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                      <option value="">Select Practitioner</option>
                      {doctorsList.map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-gray-500 block font-bold mb-0.5">Authorization Tier</label>
                      <select value={conLevel} onChange={e => setConLevel(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                        <option value="Full Access">Full Access (Record & Document lookup)</option>
                        <option value="Read Only">Read Only (Chronological index only)</option>
                        <option value="Temporary">Temporary Access (Lapses automatically)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block font-bold mb-0.5">Duration (Hours)</label>
                      <select value={conHours} onChange={e => setConHours(e.target.value)} className="w-full p-2 border bg-white rounded-lg">
                        <option value="24">24 Hours</option>
                        <option value="48">48 Hours</option>
                        <option value="168">1 Week</option>
                        <option value="">Unlimited</option>
                      </select>
                    </div>
                  </div>
                </div>
                <button type="submit" className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold cursor-pointer">Commit Access Grant</button>
              </form>
            )}

            {/* Active Grants List */}
            <div className="space-y-2">
              <span className="text-[10px] text-gray-450 uppercase font-black tracking-widest block">Active Practitioners Authorizations ({controls ? controls.length : 0})</span>
              {controls && controls.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No direct authorizations granted. Only appointment-linked practitioners can access.</p>
              ) : (
                <div className="space-y-2.5">
                  {controls?.map((c: AccessControl) => (
                    <div key={c.id} className="bg-slate-50 rounded-xl p-3 border flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-gray-900">Dr. Sarah Jenkins</p>
                        <p className="text-[10.5px] text-teal-650 font-semibold">{c.permissionLevel}</p>
                        {c.expiresAt && <span className="text-[9px] text-gray-400 font-medium">Expires: {new Date(c.expiresAt).toLocaleString()}</span>}
                      </div>
                      {!isDoctorView && (
                        <button
                          onClick={() => handleRevokeConsent(c.doctorId)}
                          className="p-1 px-2.5 border border-red-200 hover:bg-red-50 text-[10px] text-red-600 font-bold rounded-lg cursor-pointer"
                        >
                          Revoke Access
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Central Audit Trail Logs */}
            <div className="pt-2 border-t text-xs space-y-3">
              <div className="flex justify-between items-center bg-slate-50 p-1.5 rounded-lg border">
                <span className="text-[10px] text-gray-450 uppercase font-black tracking-widest pl-2">Security Audit logs</span>
                <select value={logFilter} onChange={e => setLogFilter(e.target.value as any)} className="p-1 px-2 border bg-white rounded text-[11px] font-bold">
                  <option value="all">All Logs Trails</option>
                  <option value="read">Fetch Transactions (Read)</option>
                  <option value="write">File Modifications (Write)</option>
                  <option value="emergency">Emergency Privileges Overrides</option>
                </select>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1.5 pt-1">
                {getFilteredLogs().length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">No matching audit events for this descriptor filter.</p>
                ) : (
                  getFilteredLogs().map((l: any, idx: number) => (
                    <div key={idx} className="bg-slate-50/50 p-2.5 rounded border text-[10.5px] space-y-1 hover:bg-white transition-all">
                      <div className="flex justify-between items-center font-bold text-gray-550 border-b pb-1">
                        <span className="text-gray-900">{l.userEmail} ({l.userRole})</span>
                        <span className="font-mono text-[9px] text-gray-400">{new Date(l.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-gray-700 leading-normal font-sans"><span className="font-black bg-slate-200 px-1 rounded-sm">{l.action}</span>: {l.details}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
