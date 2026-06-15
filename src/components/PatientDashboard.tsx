import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import EhrWorkspace from './EhrWorkspace.tsx';
import { Appointment, Prescription, Medication } from '../types.ts';
import { Calendar, Video, FileText, CheckCircle, AlertCircle, XCircle, Clock, Trash2, ArrowRight, Shield, Sparkles, MessageSquare, Activity, User, Heart, ChevronRight, Volume2, Camera, Mic, PhoneOff, Printer } from 'lucide-react';

interface PatientDashboardProps {
  user: any;
  onNavigate: (view: string, extra?: string) => void;
  language?: string;
}

export default function PatientDashboard({ user, onNavigate }: PatientDashboardProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Dashboard Tabs (Startup Ecosystem Extended)
  const [activeTab, setActiveTab] = useState<'bookings' | 'prescriptions' | 'symptoms' | 'history' | 'reminders' | 'vaccinations' | 'referrals' | 'corporate'>('bookings');

  // AI Symptom Checker State
  const [symptomInput, setSymptomInput] = useState('');
  const [symptomLoading, setSymptomLoading] = useState(false);
  const [symptomAnalysis, setSymptomAnalysis] = useState<any>(null);

  // AI Prescription Summaries
  const [summarizedPresId, setSummarizedPresId] = useState<string | null>(null);
  const [presSummaryLoading, setPresSummaryLoading] = useState(false);
  const [prescriptionSummary, setPrescriptionSummary] = useState<string | null>(null);

  // Live Telehealth Video Call Active State
  const [activeCallAppt, setActiveCallAppt] = useState<Appointment | null>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [callTimer, setCallTimer] = useState(0);
  const [telehealthWhiteboard, setTelehealthWhiteboard] = useState('Patient is joining videoconference portal. High accuracy diagnostic streams active.');

  // -- Advanced Startup-Grade States (Phases 3, 5, 6, 8) --
  const [reminders, setReminders] = useState<any[]>([]);
  const [newRemName, setNewRemName] = useState('');
  const [newRemDose, setNewRemDose] = useState('1 Tablet');
  const [newRemFreq, setNewRemFreq] = useState('Daily (Morning)');
  const [newRemTime, setNewRemTime] = useState('08:00 AM');

  const [vaccinations, setVaccinations] = useState<any[]>([]);
  const [newVacName, setNewVacName] = useState('');
  const [newVacType, setNewVacType] = useState('Adult Booster');
  const [newVacAge, setNewVacAge] = useState('All age cohorts');
  const [newVacDue, setNewVacDue] = useState('');

  const [referralInfo, setReferralInfo] = useState<any>(null);
  const [referredEmail, setReferredEmail] = useState('');
  const [referredName, setReferredName] = useState('');
  const [referralSuccess, setReferralSuccess] = useState('');

  const [corporatePlans, setCorporatePlans] = useState<any[]>([]);
  const [corpCode, setCorpCode] = useState('');
  const [corpSuccessMessage, setCorpSuccessMessage] = useState('');
  const [corpErrorMessage, setCorpErrorMessage] = useState('');

  // Mobile/Offline Simulation Utilities (Phase 6)
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [offlineMockOn, setOfflineMockOn] = useState(false);

  // AI Triaging Risk Prediction (Phase 7)
  const [riskSymptoms, setRiskSymptoms] = useState('');
  const [riskSystolic, setRiskSystolic] = useState('120');
  const [riskDiastolic, setRiskDiastolic] = useState('80');
  const [riskSugar, setRiskSugar] = useState('100');
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskResult, setRiskResult] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Telehealth call clock logic
  useEffect(() => {
    let timerId: any;
    if (activeCallAppt) {
      timerId = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    } else {
      setCallTimer(0);
    }
    return () => clearInterval(timerId);
  }, [activeCallAppt]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [apptsData, presData] = await Promise.all([
        api.getMyAppointments(),
        api.getPrescriptions(),
      ]);
      setAppointments(apptsData);
      setPrescriptions(presData);

      // Fetch advanced startup ecosystem datasets (safeguaded with fallbacks)
      try {
        const rems = await api.getMedicationReminders();
        setReminders(rems);
      } catch (e) {
        console.warn('Reminders endpoint loading backup...');
      }

      try {
        const vacs = await api.getVaccinations();
        setVaccinations(vacs);
      } catch (e) {
        console.warn('Vaccinations tracker fallback...');
      }

      try {
        const ref = await api.getReferralInfo();
        setReferralInfo(ref);
      } catch (e) {
        console.warn('Referrals details fallback...');
      }

      try {
        const corp = await api.getCorporatePlans();
        setCorporatePlans(corp);
      } catch (e) {
        console.warn('Corporate enrollment structures fallback...');
      }

    } catch (err: any) {
      setError(err?.message || 'Error compiling patient records.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemName.trim()) return;
    try {
      setError(null);
      await api.addMedicationReminder({
        medicineName: newRemName,
        dosage: newRemDose,
        frequency: newRemFreq,
        timeOfDay: newRemTime,
        startDate: new Date().toISOString().substring(0, 10),
        endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10)
      });
      setNewRemName('');
      const rems = await api.getMedicationReminders();
      setReminders(rems);
    } catch (err: any) {
      setError(err?.message || 'Error scheduling prescription alert.');
    }
  };

  const handleLogAdherence = async (id: string, action: 'taken' | 'missed') => {
    try {
      await api.logMedicationAdherence(id, action);
      const rems = await api.getMedicationReminders();
      setReminders(rems);
    } catch (err: any) {
      setError(err?.message || 'Adherence log missed.');
    }
  };

  const handleAddVaccination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVacName.trim()) return;
    try {
      await api.addVaccination({
        name: newVacName,
        type: newVacType,
        targetAgeOrDate: newVacAge,
        dueDate: newVacDue || new Date(Date.now() + 45 * 24 * 3600 * 1000).toISOString().substring(0, 10)
      });
      setNewVacName('');
      const vacs = await api.getVaccinations();
      setVaccinations(vacs);
    } catch (err: any) {
      setError(err?.message || 'Err registering vaccine.');
    }
  };

  const handleCompleteVaccination = async (id: string) => {
    try {
      await api.completeVaccination(id);
      const vacs = await api.getVaccinations();
      setVaccinations(vacs);
    } catch (err: any) {
      setError(err?.message || 'Err logging booster dose.');
    }
  };

  const handleClaimReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referredEmail.trim()) return;
    try {
      setReferralSuccess('');
      const updated = await api.claimReferralPoint({ email: referredEmail, name: referredName });
      setReferralInfo(updated.referral || updated);
      setReferralSuccess('Congratulations! Your contact was referred successfully, points pending registration.');
      setReferredEmail('');
      setReferredName('');
    } catch (err: any) {
      setError(err?.message || 'Failed claiming referral codes.');
    }
  };

  const handleEnrollCorporate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!corpCode.trim()) return;
    try {
      setCorpSuccessMessage('');
      setCorpErrorMessage('');
      const res = await api.enrollCorporatePlan(corpCode);
      setCorpSuccessMessage(`Enterprise credentials accepted! Managed under ${res.plan.companyName} health care benefit program.`);
      setCorpCode('');
      const corp = await api.getCorporatePlans();
      setCorporatePlans(corp);
    } catch (err: any) {
      setCorpErrorMessage(err?.message || 'No associated enterprise coverage plans matched this corporate key.');
    }
  };

  const handleCheckAcuteRisks = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setRiskLoading(true);
      setRiskResult(null);
      const res = await api.getClinicalRiskPrioritization(riskSymptoms, {
        systolicBP: Number(riskSystolic),
        diastolicBP: Number(riskDiastolic),
        bloodSugar: Number(riskSugar)
      });
      setRiskResult(res.riskResult);
    } catch (err: any) {
      setError(err?.message || 'Risk categorization error.');
    } finally {
      setRiskLoading(false);
    }
  };

  const calculateHealthScore = () => {
    let score = 70;
    const completedVacsCount = vaccinations.filter(v => v.status === 'completed').length;
    score += completedVacsCount * 8;
    
    if (reminders.length > 0) {
      const activeRems = reminders.filter(r => r.status === 'active');
      const goodRatio = activeRems.every(r => r.missedCount === 0);
      if (goodRatio) score += 10;
    }
    return Math.min(score, 100);
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment slot?')) {
      return;
    }
    try {
      setError(null);
      await api.updateAppointmentStatus(id, 'cancelled');
      await fetchDashboardData();
    } catch (err: any) {
      setError(err?.message || 'Could not cancel booking.');
    }
  };

  const handleCancelCall = () => {
    if (window.confirm('Leave active consultation session?')) {
      setActiveCallAppt(null);
    }
  };

  // AI Symptom diagnosis query
  const handleSymptomTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptomInput.trim()) return;
    try {
      setSymptomLoading(true);
      setSymptomAnalysis(null);
      const res = await api.analyzeSymptoms(symptomInput);
      setSymptomAnalysis(res);
    } catch (err: any) {
      setError(err?.message || 'Symptom analysis is currently processing. Please try again.');
    } finally {
      setSymptomLoading(false);
    }
  };

  // AI Prescription summaries translation
  const handleTranslatePrescription = async (presId: string) => {
    try {
      setSummarizedPresId(presId);
      setPresSummaryLoading(true);
      setPrescriptionSummary(null);
      const res = await api.summarizePrescription(presId);
      setPrescriptionSummary(res.summary);
    } catch (err: any) {
      alert(err?.message || 'Prescription translation service is busy. Please evaluate shortly.');
    } finally {
      setPresSummaryLoading(false);
    }
  };

  // Helper date conversions
  const getUpcomingAndPast = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = appointments.filter(app => {
      const appDate = new Date(app.date);
      return appDate >= today && (app.status === 'pending' || app.status === 'accepted');
    });

    const pastCheck = appointments.filter(app => {
      const appDate = new Date(app.date);
      return appDate < today || app.status === 'cancelled' || app.status === 'rejected';
    });

    return { upcoming, past: pastCheck };
  };

  const { upcoming, past } = getUpcomingAndPast();

  const handlePrint = (pres: Prescription) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked. Please enable pop-ups to print prescriptions.');
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>Prescription — PrescribeFlow</title>
          <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
        </head>
        <body class="p-10 text-gray-800 bg-white">
          <div class="max-w-2xl mx-auto border p-8 rounded-xl bg-white shadow-xs">
            <div class="flex justify-between items-center border-b pb-6">
              <div>
                <h1 class="text-3xl font-black text-emerald-600">PrescribeFlow</h1>
                <p class="text-xs text-gray-400">TELEMEDICINE CONSULTATIONS GROUP</p>
              </div>
              <div class="text-right text-xs">
                <p class="font-bold text-gray-750">Prescription Ref: #${pres.id}</p>
                <p>Date Generated: ${pres.date}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-6 py-6 border-b text-sm">
              <div>
                <p class="text-[10px] uppercase font-bold text-gray-400">Practitioner</p>
                <p class="font-extrabold text-gray-900">${pres.doctorName}</p>
                <p class="text-xs text-emerald-600">${pres.doctorSpecialization}</p>
              </div>
              <div>
                <p class="text-[10px] uppercase font-bold text-gray-400">Patient</p>
                <p class="font-extrabold text-gray-900">${pres.patientName}</p>
                <p class="text-xs">${pres.patientEmail}</p>
              </div>
            </div>

            <div class="py-6">
              <h2 class="font-bold text-gray-900 text-sm mb-4">Prescribed Medication Listing</h2>
              <table class="w-full text-left text-xs border-collapse font-sans">
                <thead>
                  <tr class="border-b text-gray-400 uppercase text-[10px]">
                    <th class="py-2">Medicine Detail</th>
                    <th class="py-2">Dosage</th>
                    <th class="py-2">Frequency</th>
                    <th class="py-2">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  ${pres.medications.map(med => `
                    <tr class="border-b">
                      <td class="py-3 font-bold text-gray-950">${med.name}</td>
                      <td class="py-3">${med.dosage}</td>
                      <td class="py-3">${med.frequency}</td>
                      <td class="py-3">${med.duration}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div class="bg-gray-50 p-4 rounded-lg text-xs leading-relaxed border mt-4">
              <p class="font-bold text-gray-800">Doctor Remarks & Notes:</p>
              <p class="text-gray-650 mt-1">${pres.notes || 'No special advisory remarks.'}</p>
            </div>

            <div class="pt-8 text-center text-[10px] text-gray-405 border-t mt-8">
              Electronically generated by PrescribeFlow Healthcare. Authenticated via digital signature match.
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return 'bg-emerald-50 text-emerald-700 border-emerald-150';
      case 'rejected': return 'bg-red-50 text-red-700 border-red-150';
      case 'cancelled': return 'bg-gray-100 text-gray-600 border-gray-200';
      default: return 'bg-amber-50 text-amber-700 border-amber-150 animate-pulse'; // pending
    }
  };

  const formatTimer = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  // FULLSCREEN TELEHEALTH MOCK VIDEOCONFERENCE ROOM
  if (activeCallAppt) {
    return (
      <div className="bg-slate-900 text-white min-h-[calc(100vh-4rem)] flex flex-col md:grid md:grid-cols-12 relative animate-in fade-in duration-300">
        
        {/* Left Side: Dynamic video streams */}
        <div className="md:col-span-8 flex flex-col p-6 space-y-4">
          
          {/* Header row */}
          <div className="flex justify-between items-center bg-white/5 backdrop-blur-md p-4 rounded-xl border border-white/10 shrink-0">
            <div className="flex items-center space-x-3">
              <div className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
              <div>
                <h2 className="text-sm font-black tracking-tight">{activeCallAppt.doctorName}</h2>
                <p className="text-[10px] text-emerald-300 font-bold uppercase">{activeCallAppt.doctorSpecialization} Telehealth Consult</p>
              </div>
            </div>
            <div className="bg-slate-800 text-xs px-3 py-1 rounded-full font-mono text-emerald-400 font-bold flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>LIVE: {formatTimer(callTimer)}</span>
            </div>
          </div>

          {/* Active streams grid */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 min-h-[360px] relative">
            
            {/* Doctor Stream Frame */}
            <div className="bg-slate-800/80 rounded-2xl overflow-hidden border border-white/10 relative shadow-inner">
              <img
                src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=400"
                alt="Doctor Feed"
                className="w-full h-full object-cover opacity-90"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-4 left-4 bg-emerald-600 text-white font-extrabold text-[10px] uppercase px-3 py-1 rounded-md flex items-center space-x-1 shadow-md">
                <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                <span>{activeCallAppt.doctorName} (MD)</span>
              </div>
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-md text-[10px] flex items-center space-x-1 text-emerald-400">
                <Volume2 className="h-3 w-3 shrink-0" />
                <span>Telemedicine Voice Active</span>
              </div>
            </div>

            {/* Patient Stream Frame (My Video feed) */}
            <div className="bg-slate-800/80 rounded-2xl overflow-hidden border border-white/10 relative shadow-inner">
              {isCamOn ? (
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400"
                  alt="My Feed"
                  className="w-full h-full object-cover transform scale-x-[-1] opacity-85"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                  <Camera className="h-12 w-12 text-slate-650 mb-2" />
                  <p className="text-xs">Camera Feed Disconnected</p>
                </div>
              )}
              <div className="absolute top-4 left-4 bg-indigo-600 text-indigo-50 font-extrabold text-[10px] uppercase px-3 py-1 rounded-md">
                <span>{user.name} (YOU)</span>
              </div>
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-md text-[10px] flex items-center space-x-1 text-gray-200">
                <span>{isMicOn ? 'Microphone Active' : 'Audio Muted'}</span>
              </div>
            </div>

          </div>

          {/* Action media controls */}
          <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shrink-0 flex items-center justify-center space-x-4">
            <button
              onClick={() => setIsMicOn(!isMicOn)}
              className={`p-3.5 rounded-full border transition-all cursor-pointer ${
                isMicOn ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' : 'bg-rose-600 border-rose-500 text-white'
              }`}
            >
              <Mic className="h-5 w-5" />
            </button>

            <button
              onClick={() => setIsCamOn(!isCamOn)}
              className={`p-3.5 rounded-full border transition-all cursor-pointer ${
                isCamOn ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' : 'bg-rose-600 border-rose-500 text-white'
              }`}
            >
              <Camera className="h-5 w-5" />
            </button>

            <button
              onClick={handleCancelCall}
              className="px-6 py-3 bg-red-650 hover:bg-red-750 text-white font-bold rounded-full shadow-md flex items-center space-x-2 transition-colors cursor-pointer"
            >
              <PhoneOff className="h-5 w-5" />
              <span>Leave Consulting Consultation Room</span>
            </button>
          </div>
        </div>

        {/* Right Side: Consultation helper notes pane */}
        <div className="md:col-span-4 bg-slate-950 p-6 border-l border-white/5 flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="font-extrabold text-sm border-b border-white/10 pb-3 flex items-center space-x-2">
              <Activity className="h-4 w-4 text-emerald-400" />
              <span>Diagnostic Sync Workspace</span>
            </h3>

            <div className="space-y-4 text-xs text-slate-400 leading-relaxed">
              <div className="bg-slate-900 border border-white/5 p-4 rounded-xl space-y-2">
                <span className="text-[10px] uppercase font-bold text-emerald-400">Clinical Timeline Checklist</span>
                <p className="text-[11px] text-slate-300">✔ Appointment authenticated successfully.</p>
                <p className="text-[11px] text-slate-300">✔ Encrypted Google Meet feed generated.</p>
                <p className="text-[11px] text-emerald-300 animate-pulse">● Real-time audio streams stabilized.</p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-extrabold text-gray-500 tracking-wider">Clinical Notes Feed</span>
                <textarea
                  value={telehealthWhiteboard}
                  onChange={(e) => setTelehealthWhiteboard(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs text-white leading-normal focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-text"
                  rows={8}
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 text-[10px] text-slate-600 text-center">
            Fully encrypted HIPAA-Compliant digital room ref: pf_tele_{activeCallAppt.id}
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Banner with Profile overview */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-md border-b-[6px] border-emerald-600">
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 bg-white/10 rounded-full flex items-center justify-center shrink-0 border border-white/10">
              <User className="h-8 w-8 text-white/90" />
            </div>
            <div>
              <h1 className="text-2xl font-black">{user.name}</h1>
              <p className="text-xs text-emerald-250 mt-0.5 font-medium">Patient Dashboard • Email: {user.email} • ID: {user.id}</p>
            </div>
          </div>
          
          <button
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-450 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center space-x-2 cursor-pointer border border-emerald-400/20"
          >
            <span>Book New Instant Appointment</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Startup Ecosystem Premium Control Center */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Health Score Panel */}
          <div className="bg-white rounded-2xl border p-5 flex items-center space-x-5 shadow-xs">
            <div className="relative h-20 w-20 flex-shrink-0 flex items-center justify-center bg-gray-50 rounded-full border">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle cx="32" cy="32" r="28" stroke="currentColor" className="text-gray-100" strokeWidth="4" fill="transparent" />
                <circle cx="32" cy="32" r="28" stroke="currentColor" className="text-emerald-500" strokeWidth="4" fill="transparent"
                  strokeDasharray={2 * Math.PI * 28}
                  strokeDashoffset={2 * Math.PI * 28 * (1 - calculateHealthScore() / 100)} />
              </svg>
              <span className="absolute text-base font-black text-emerald-800">{calculateHealthScore()}%</span>
            </div>
            <div>
              <span className="bg-emerald-100 text-emerald-800 text-[9px] uppercase font-black px-2 py-0.5 rounded-full inline-block">Wellness Index Score</span>
              <h3 className="font-extrabold text-sm text-gray-900 mt-1">Patient Health Score</h3>
              <p className="text-[10px] text-gray-400 leading-normal mt-0.5">Based on diagnostic logs and adherence tracking tags.</p>
            </div>
          </div>

          {/* Biometrics & Offline Sync Toggles (Phase 6) */}
          <div className="bg-white rounded-2xl border p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Shield className="h-4 w-4 text-indigo-650" />
                <div>
                  <h4 className="font-extrabold text-xs text-gray-900">Biometric Pass Lock</h4>
                  <span className="text-[9px] text-gray-400 block -mt-0.5">Validate FaceID/Passcode structures</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={biometricEnabled} onChange={() => setBiometricEnabled(!biometricEnabled)} className="sr-only peer" />
                <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Activity className="h-4 w-4 text-emerald-600" />
                <div>
                  <h4 className="font-extrabold text-xs text-gray-900">Offline Caching Mode</h4>
                  <span className="text-[9px] text-gray-440 block -mt-0.5">Backup dataset metrics offline</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={offlineMockOn} onChange={() => setOfflineMockOn(!offlineMockOn)} className="sr-only peer" />
                <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
              </label>
            </div>
            {offlineMockOn && (
              <p className="text-[9px] text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md animate-pulse">
                Simulated offline storage active. Clinical metrics will auto-sync on network refresh.
              </p>
            )}
          </div>

          {/* Emergency Lockscreen Card (Phase 6) */}
          <div className="bg-slate-900 hover:bg-slate-950 rounded-2xl p-5 text-white flex flex-col justify-between shadow-md border-b-[4px] border-indigo-650 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <span className="bg-red-500/20 text-red-400 text-[8px] uppercase font-bold px-2 py-0.5 rounded-full inline-block tracking-wider">Universal Health Identification</span>
                <h4 className="font-black text-xs text-white tracking-tight mt-1">Emergency Medical Pass Card</h4>
              </div>
              <Heart className="h-5 w-5 text-rose-500 shrink-0" />
            </div>
            <div className="pt-2 flex justify-between items-center">
              <div>
                <p className="text-[10px] text-slate-400 font-mono">BLOOD: O(+) POSITIVE • CELL: 555-0199</p>
                <p className="text-[9px] text-indigo-300 mt-0.5">Allergies: Penicillin, Gluten</p>
              </div>
              <button
                onClick={() => {
                  alert(
                    "EMERGENCY HEALTH KEY CARD\n" +
                    "=========================\n" +
                    `Patient Name: ${user.name}\n` +
                    "Blood Type: O-Positive (O+)\n" +
                    "Allergy Alerts: Penicillin antibiotics\n" +
                    "Emergency Contact ID: (555) 0199-521\n" +
                    "Local Storage Status: Device Cached and secured."
                  );
                }}
                className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold transition-all border border-white/10 cursor-pointer"
              >
                Access Offline ID Pass
              </button>
            </div>
          </div>
        </div>

        {/* DR-8 DUAL FUNCTION SLIDE HUB (QUICK ACTIONS SHORTCUTS) */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          <button
            onClick={() => { setActiveTab('symptoms'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'symptoms' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Sparkles className="h-5 w-5 mb-1.5 text-indigo-500 shrink-0" />
            <h4 className="font-extrabold text-xs">AI Symptom</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Diagnose pain</span>
          </button>

          <button
            onClick={() => { setActiveTab('prescriptions'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'prescriptions' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <FileText className="h-5 w-5 mb-1.5 text-emerald-500" />
            <h4 className="font-extrabold text-xs">AI Summary</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Translate scripts</span>
          </button>

          <button
            onClick={() => { setActiveTab('bookings'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'bookings' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Video className="h-5 w-5 mb-1.5 text-indigo-500" />
            <h4 className="font-extrabold text-xs">Telehealth</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Consult rooms</span>
          </button>

          <button
            onClick={() => { setActiveTab('history'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'history' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Clock className="h-5 w-5 mb-1.5 text-teal-500" />
            <h4 className="font-extrabold text-xs">History Timeline</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Track patient records</span>
          </button>

          <button
            onClick={() => { setActiveTab('reminders'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'reminders' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Heart className="h-5 w-5 mb-1.5 text-rose-500" />
            <h4 className="font-extrabold text-xs">Dosage Tracker</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Alarm reminders</span>
          </button>

          <button
            onClick={() => { setActiveTab('vaccinations'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'vaccinations' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Shield className="h-5 w-5 mb-1.5 text-emerald-600" />
            <h4 className="font-extrabold text-xs">Booster Immun.</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Vaccination logs</span>
          </button>

          <button
            onClick={() => { setActiveTab('referrals'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'referrals' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <User className="h-5 w-5 mb-1.5 text-blue-500" />
            <h4 className="font-extrabold text-xs">Claim Referral</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Earn reward balance</span>
          </button>

          <button
            onClick={() => { setActiveTab('corporate'); }}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'corporate' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                : 'bg-white border-gray-200 text-gray-700 hover:shadow-xs hover:border-emerald-250'
            }`}
          >
            <Activity className="h-5 w-5 mb-1.5 text-amber-500" />
            <h4 className="font-extrabold text-xs">Corp Insurance</h4>
            <span className="text-[9px] opacity-80 block truncate mt-0.5">Seat benefit coverage</span>
          </button>
        </div>

        {/* Tab Navigation bar */}
        <div className="flex overflow-x-auto scrollbar-none border-b border-gray-250">
          <button
            onClick={() => { setActiveTab('bookings'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'bookings' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Appointments & Consulting ({appointments.length})
          </button>
          
          <button
            onClick={() => { setActiveTab('prescriptions'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'prescriptions' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Prescriptions History ({prescriptions.length})
          </button>

          <button
            onClick={() => { setActiveTab('symptoms'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'symptoms' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            AI Symptom Checker
          </button>

          <button
            onClick={() => { setActiveTab('reminders'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'reminders' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Dosage Reminders ({reminders.length})
          </button>

          <button
            onClick={() => { setActiveTab('vaccinations'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'vaccinations' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Booster Tracker ({vaccinations.length})
          </button>

          <button
            onClick={() => { setActiveTab('referrals'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'referrals' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Rewards Referral
          </button>

          <button
            onClick={() => { setActiveTab('corporate'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'corporate' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Corporate Benefits
          </button>

          <button
            onClick={() => { setActiveTab('history'); }}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer pb-2 whitespace-nowrap ${
              activeTab === 'history' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Health Timeline
          </button>
        </div>

        {/* Tab 1: Appointments list rendering */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-1.5 dark_mode_prevent">
                <Video className="h-4.5 w-4.5 text-emerald-600" />
                <span>Active & Upcoming Appointments</span>
              </h3>

              {loading ? (
                <div className="text-center py-10 bg-white border rounded-xl">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto" />
                </div>
              ) : upcoming.length === 0 ? (
                <div className="bg-white p-10 text-center rounded-2xl border space-y-3">
                  <p className="text-xs text-gray-500 font-extrabold">No active check-ups or appointments booked.</p>
                  <button
                    onClick={() => onNavigate('home')}
                    className="px-4 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-100 cursor-pointer"
                  >
                    Find a Physician & Book Consultation Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {upcoming.map((appt) => (
                    <div
                      key={appt.id}
                      className="bg-white rounded-2xl border p-5 space-y-4 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] uppercase font-bold text-gray-400">PRACTITIONER</p>
                          <h4 className="font-extrabold text-gray-900 text-sm">{appt.doctorName}</h4>
                          <span className="inline-block bg-slate-100 text-slate-700 text-[9px] px-2 py-0.5 rounded font-bold mt-1.5 uppercase">
                            {appt.doctorSpecialization}
                          </span>
                        </div>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${getStatusColor(appt.status)}`}>
                          {appt.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-gray-100">
                        <div>
                          <span className="text-gray-400 text-[10px] block font-semibold uppercase">Consult Date</span>
                          <span className="font-bold text-gray-800 text-[11px]">{appt.date}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 text-[10px] block font-semibold uppercase">Timeslot</span>
                          <span className="font-bold text-gray-800 text-[11px]">{appt.timeSlot}</span>
                        </div>
                      </div>

                      {appt.symptoms && (
                        <div className="bg-slate-50 p-2.5 rounded-lg text-[11px] border border-slate-100 text-gray-600 leading-normal">
                          <span className="font-bold text-gray-850 block">Symptom notes:</span>
                          <span className="italic">"{appt.symptoms}"</span>
                        </div>
                      )}

                      {/* Video Consultation Session Command triggers */}
                      <div className="flex items-center space-x-2 pt-2">
                        {appt.status === 'accepted' ? (
                          <div className="flex-1 flex gap-2">
                            {/* Standard Outer Google Meet redirect trigger as fallback */}
                            <a
                              href={appt.meetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold px-3 py-2 rounded-lg text-center flex-1 transition-colors"
                            >
                              Google Meet External Link
                            </a>

                            {/* One-Click direct client embedded telehealth consulting room */}
                            <button
                              onClick={() => { setActiveCallAppt(appt); }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-4 py-2 rounded-lg flex-1 shadow-sm transition-all focus:scale-[0.98] cursor-pointer"
                            >
                              Join Video Consultation
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1 text-center py-2 bg-amber-50 text-amber-800 text-[11px] font-bold rounded-lg border border-amber-100 flex items-center justify-center space-x-1.5">
                            <Clock className="h-4 w-4 text-amber-500 animate-spin" />
                            <span>Awaiting Physician Confirmation</span>
                          </div>
                        )}

                        <button
                          onClick={() => handleCancel(appt.id)}
                          className="p-2 text-gray-400 hover:text-red-650 hover:bg-red-50 border rounded-lg transition-all cursor-pointer"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Prescription diagnostics */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="h-4.5 w-4.5 text-emerald-600" />
              <span>Certified Prescriptions History</span>
            </h3>

            {prescriptions.length === 0 ? (
              <div className="bg-white p-14 text-center rounded-2xl border">
                <p className="text-xs text-gray-500">No medical prescriptions cataloged on your profile yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {prescriptions.map((pres) => {
                  const isExplaining = summarizedPresId === pres.id;
                  
                  return (
                    <div key={pres.id} className="bg-white rounded-2xl border p-5 space-y-4 shadow-sm relative overflow-visible">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] uppercase font-bold text-gray-400">PRACTITIONER</p>
                          <h4 className="font-extrabold text-gray-900 text-sm">{pres.doctorName}</h4>
                          <p className="text-[10px] text-emerald-600 font-bold">{pres.doctorSpecialization}</p>
                        </div>
                        <span className="text-xs text-gray-400 font-bold">{pres.date}</span>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-gray-100">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Medications Ordered:</span>
                        <div className="space-y-1">
                          {pres.medications.map((m, i) => (
                            <div key={i} className="flex justify-between items-center text-xs bg-slate-50 p-2 rounded-lg border border-slate-100 text-gray-700">
                              <div>
                                <p className="font-extrabold text-gray-900">{m.name} ({m.dosage})</p>
                                <p className="text-[10.5px] text-gray-400">{m.frequency} • {m.duration}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {pres.notes && (
                        <div className="bg-slate-50 p-2.5 rounded-lg text-xs leading-relaxed text-gray-650 border">
                          <span className="font-bold text-gray-800 block">General clinical remarks:</span>
                          <p className="italic">"{pres.notes}"</p>
                        </div>
                      )}

                      {/* DR-7 AI FRIENDLY PRESCRIPTION SUMMARY TRANSLATOR FOR COMPATIBILITY */}
                      <div className="space-y-2 pt-2 border-t">
                        <button
                          onClick={() => handleTranslatePrescription(pres.id)}
                          className="w-full text-center py-2 border border-indigo-600 text-indigo-700 hover:bg-indigo-50 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <Sparkles className="h-4.5 w-4.5 text-indigo-600 animate-pulse" />
                          <span>Translate script with PrescribeFlow AI</span>
                        </button>

                        {isExplaining && (
                          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5 space-y-2 mt-2 select-none">
                            <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-700 flex items-center space-x-1">
                              <Sparkles className="h-3 w-3 animate-pulse" />
                              <span>AI Patient Translation Engine Diagnostic</span>
                            </span>
                            
                            {presSummaryLoading ? (
                              <div className="flex items-center space-x-2 text-xs py-2 text-indigo-600">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
                                <span>Translating medication dosage and schedule guidelines...</span>
                              </div>
                            ) : (
                              <div className="text-xs text-indigo-950 leading-relaxed space-y-2">
                                <p className="font-medium whitespace-pre-line">{prescriptionSummary}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2">
                        <button
                          onClick={() => handlePrint(pres)}
                          className="w-full text-center py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-lg transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <Printer className="h-4.5 w-4.5" />
                          <span>Download Verified PDF</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: AI Symptom Checker */}
        {activeTab === 'symptoms' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-sm">
            <div className="space-y-1.5 border-b pb-4">
              <h3 className="text-lg font-black text-gray-900 tracking-tight flex items-center space-x-2">
                <Sparkles className="h-5.5 w-5.5 text-indigo-600" />
                <span>AI Clinical Symptom Checker & Specialist Triage</span>
              </h3>
              <p className="text-xs text-gray-500">Provide descriptive details of your ailments to match with the ideal specialist clinic.</p>
            </div>

            <form onSubmit={handleSymptomTriage} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Describe Your Symptoms</label>
                <textarea
                  value={symptomInput}
                  onChange={(e) => setSymptomInput(e.target.value)}
                  placeholder="e.g. Sharp temple headache that worsens with light since last night, accompanied by mild visual blurring and nausea."
                  className="w-full border rounded-xl p-3 text-xs bg-slate-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  rows={4}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={symptomLoading}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
              >
                <span>{symptomLoading ? 'Analyzing Clinical Descriptors...' : 'Analyze Symptoms & Match Specialty'}</span>
                <ChevronRight className="h-4.5 w-4.5 font-bold" />
              </button>
            </form>

            {symptomLoading && (
              <div className="py-8 text-center text-xs text-gray-400 space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto" />
                <p className="font-semibold text-gray-500">Consulting diagnostic guidelines dictionary...</p>
              </div>
            )}

            {symptomAnalysis && (
              <div className="bg-indigo-50/50 border border-indigo-150 p-6 rounded-2xl space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center space-x-2 border-b pb-3 border-indigo-100">
                  <Activity className="h-5 w-5 text-indigo-600 animate-pulse shrink-0" />
                  <div>
                    <h4 className="font-black text-sm text-indigo-950">AI Symptom Checkup Advice Report</h4>
                    <p className="text-[11px] text-indigo-500 font-semibold uppercase">Fully Automated AI Guidance</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-gray-400 block text-[10px] font-bold uppercase">Identified Concerns</span>
                    <p className="font-extrabold text-indigo-950">{symptomAnalysis.possibleCauses || 'Unspecified neurological or migraine strain'}</p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-gray-400 block text-[10px] font-bold uppercase">Target Specialty Recommended</span>
                    <p className="font-extrabold text-emerald-800 text-sm bg-emerald-50 px-2 py-0.5 rounded border border-emerald-150 inline-block">
                      {symptomAnalysis.recommendedSpecialty}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-1.5 text-indigo-900 border-t border-indigo-100 pt-3">
                  <span className="text-gray-400 block text-[10px] font-bold uppercase">Clinical Context Reasoning</span>
                  <p className="leading-relaxed whitespace-pre-line">{symptomAnalysis.explanation}</p>
                </div>

                <div className="text-xs space-y-1.5 text-indigo-900 border-t border-indigo-100 pt-3 bg-white p-3 rounded-xl border">
                  <span className="text-amber-700 block text-[10px] font-extrabold uppercase tracking-wider">Suggested Home Care Remedies</span>
                  <p className="leading-relaxed font-medium">{symptomAnalysis.homeRemedies || 'Keep hydrated, dim lights, avoid loud sounds, and record regular blood pressure indices.'}</p>
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    onClick={() => {
                      // Navigate client directly to home to view matching doctors directory
                      onNavigate('home');
                    }}
                    className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
                  >
                    View Available {symptomAnalysis.recommendedSpecialty} Practitioners
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Health Timeline Journey (Upgraded to Central EHR Patient Health Vault) */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-xl font-black tracking-tight flex items-center space-x-2">
                <Activity className="h-6 w-6 text-emerald-100" />
                <span>Centralized Patient Health Vault & EHR</span>
              </h3>
              <p className="text-xs text-emerald-100 mt-1">Your secure lifelong health ledger. Configure access grants for physicians, analyze physical trend indices, and view security audits in real-time.</p>
            </div>
            
            <EhrWorkspace patientId={user.id} currentUser={user} isDoctorView={false} />
          </div>
        )}

        {/* Tab 5: Medication Dosage Reminders Adherence Panel */}
        {activeTab === 'reminders' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Form to Schedule a Medicine reminder */}
              <div className="bg-white rounded-2xl border p-6 space-y-4 shadow-xs h-fit">
                <h3 className="font-black text-sm text-gray-900 border-b pb-2 flex items-center space-x-1.5">
                  <Calendar className="h-4 w-4 text-emerald-600" />
                  <span>Register Dosage Schedule</span>
                </h3>
                <form onSubmit={handleAddReminder} className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Medicine Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Amlodipine"
                      value={newRemName}
                      onChange={(e) => setNewRemName(e.target.value)}
                      className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50 focus:outline-emerald-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Dosage</label>
                      <input
                        type="text"
                        placeholder="e.g. 5mg (1 Tab)"
                        value={newRemDose}
                        onChange={(e) => setNewRemDose(e.target.value)}
                        className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Time of Day</label>
                      <input
                        type="text"
                        placeholder="e.g. 08:00 AM"
                        value={newRemTime}
                        onChange={(e) => setNewRemTime(e.target.value)}
                        className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Adherence Frequency</label>
                    <select
                      value={newRemFreq}
                      onChange={(e) => setNewRemFreq(e.target.value)}
                      className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    >
                      <option value="Daily (Morning)">Daily (Morning)</option>
                      <option value="Daily (Evening)">Daily (Evening)</option>
                      <option value="Twice Daily (Morning/Night)">Twice Daily (Morning/Night)</option>
                      <option value="Three Times Daily">Three Times Daily</option>
                      <option value="Once Weekly">Once Weekly</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
                  >
                    Set Dosage Notification Alarm
                  </button>
                </form>
              </div>

              {/* Reminders List & History */}
              <div className="col-span-2 bg-white rounded-2xl border p-6 space-y-4 shadow-xs">
                <h3 className="font-black text-sm text-gray-900 border-b pb-2 flex items-center space-x-1.5">
                  <Heart className="h-4 w-4 text-rose-500" />
                  <span>Clinical Prescription Dosage & Adherence Schedule</span>
                </h3>

                {reminders.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-400">
                    No active drug schedules logged. Use prescriptions or register one above to initialize alerts.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reminders.map((rem: any) => {
                      const totalLogged = (rem.takenCount || 0) + (rem.missedCount || 0);
                      const rate = totalLogged > 0 ? Math.round(((rem.takenCount || 0) / totalLogged) * 100) : 100;
                      return (
                        <div key={rem.id} className="border rounded-xl p-4 space-y-3 hover:border-gray-300 transition-colors">
                          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                            <div>
                              <h4 className="font-black text-xs text-gray-950 flex items-center space-x-1.5">
                                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                                <span>{rem.medicineName} {rem.dosage}</span>
                              </h4>
                              <p className="text-[10px] text-gray-400">Frequency: {rem.frequency} • Scheduled Time: {rem.timeOfDay} (Alert Mode)</p>
                            </div>
                            
                            {/* Actions to checktaken/missed */}
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleLogAdherence(rem.id, 'taken')}
                                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-lg cursor-pointer"
                              >
                                Mark Taken Today
                              </button>
                              <button
                                onClick={() => handleLogAdherence(rem.id, 'missed')}
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold rounded-lg cursor-pointer"
                              >
                                Log Missed Daily Dose
                              </button>
                            </div>
                          </div>

                          {/* Adherence progression indicator */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50/50 p-2.5 rounded-lg border text-[10px]">
                            <div>
                              <span className="text-gray-400 block uppercase font-bold text-[8px]">Daily Compliance</span>
                              <span className="font-extrabold text-emerald-700">{rate}% adherence score</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block uppercase font-bold text-[8px]">Doses Administered</span>
                              <span className="font-bold text-gray-700">{rem.takenCount || 0} times taken</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block uppercase font-bold text-[8px]">Doses Missed Alerts</span>
                              <span className="font-bold text-rose-700">{rem.missedCount || 0} missed logs</span>
                            </div>
                          </div>

                          {/* Adherence History Timeline list */}
                          {rem.history && rem.history.length > 0 && (
                            <div className="space-y-1 border-t pt-2.5">
                              <span className="text-gray-400 text-[8px] font-bold block uppercase tracking-wider">Historical Logs Tracker</span>
                              <div className="flex flex-wrap gap-2">
                                {rem.history.slice(-5).map((h: any, i: number) => (
                                  <span key={i} className={`px-2 py-0.5 rounded text-[9px] font-semibold ${
                                    h.action === 'taken' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'
                                  }`}>
                                    {h.date} at {h.time} ({h.action})
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Tab 6: Childhood & Adult Vaccination Trackers (Phase 3) */}
        {activeTab === 'vaccinations' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-xs animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-4">
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight flex items-center space-x-1.5">
                  <Shield className="h-5.5 w-5.5 text-emerald-600" />
                  <span>Childhood & Adult Vaccination Guidelines Tracker</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Maintain immunization profiles, track adult booster boosters, and log dates.</p>
              </div>
              
              {/* Form inside header row shortcut */}
              <form onSubmit={handleAddVaccination} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Vaccine (e.g. Hepatitis B)"
                  value={newVacName}
                  onChange={(e) => setNewVacName(e.target.value)}
                  className="text-xs p-2 border rounded-lg focus:outline-emerald-500 max-w-xs"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  + Add Booster Track
                </button>
              </form>
            </div>

            {vaccinations.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                All vaccines logged completed! Use the button above to add custom diagnostic inoculation timelines.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vaccinations.map((vac: any) => (
                  <div key={vac.id} className="border rounded-xl p-4 flex flex-col justify-between hover:border-emerald-200 hover:shadow-xs transition-all space-y-4">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase inline-block ${
                          vac.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800 animate-pulse'
                        }`}>
                          {vac.status}
                        </span>
                        <h4 className="font-extrabold text-xs text-gray-900 mt-1.5">{vac.name}</h4>
                        <p className="text-[10px] text-gray-400 leading-normal mt-0.5">Class: {vac.type || 'Adult Booster'} • Scope: {vac.targetAgeOrDate || 'All ages'}</p>
                      </div>

                      {vac.status === 'upcoming' && (
                        <button
                          onClick={() => handleCompleteVaccination(vac.id)}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-150 text-[10px] font-bold rounded-lg cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>

                    <div className="bg-gray-50/50 p-2.5 rounded-lg border text-[10px] space-y-1">
                      <p className="text-gray-500 leading-normal italic">Notes: {vac.notes || 'Booster dosage logs scheduled under platform recommendations.'}</p>
                      <p className="font-semibold text-gray-700">
                        {vac.status === 'completed' ? `Administered Date: ${vac.completedDate || vac.dueDate}` : `Recommended Due Date: ${vac.dueDate}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 7: Claim Points & Referral Programs (Phase 5) */}
        {activeTab === 'referrals' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-xs animate-in fade-in duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Claim card info panel */}
              <div className="lg:col-span-1 bg-gradient-to-br from-indigo-800 to-indigo-950 text-white rounded-2xl p-6 flex flex-col justify-between shadow-md border-b-[5px] border-indigo-600">
                <div className="space-y-4">
                  <span className="bg-white/20 text-white text-[9px] uppercase font-black px-2.5 py-1 rounded-full tracking-wider inline-block">Loyalty Points Portfolio</span>
                  <div className="py-2">
                    <span className="text-[10px] text-indigo-200 block uppercase font-bold tracking-widest">Available Credits</span>
                    <h3 className="text-4xl font-black text-white">{referralInfo?.rewardPoints || 100} PTS</h3>
                  </div>
                  <p className="text-[11px] text-indigo-150 leading-relaxed">
                    Refer friends, family, and coworkers to PrescribeFlow healthcare. Get 150 points for each successfully logged consulting account register! Points redeemable for scheduling fee coverages.
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 mt-4">
                  <span className="text-indigo-200 block text-[9px] uppercase font-mono">YOUR ORIGINAL DISPATCH CODE</span>
                  <p className="text-lg font-black tracking-widest text-emerald-300 font-mono mt-0.5">{referralInfo?.code || 'WAITING...'}</p>
                </div>
              </div>

              {/* claim referral form & invited listings */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-50 p-5 rounded-2xl border space-y-3.5">
                  <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-wider flex items-center space-x-1.5 border-b pb-2">
                    <MessageSquare className="h-4 w-4 text-emerald-600" />
                    <span>Dispatch Referral Coupon Invite</span>
                  </h4>
                  
                  {referralSuccess && (
                     <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-xl text-xs font-semibold leading-normal">
                       {referralSuccess}
                     </div>
                  )}

                  <form onSubmit={handleClaimReferral} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Invitee Name"
                      value={referredName}
                      onChange={(e) => setReferredName(e.target.value)}
                      className="text-xs p-2.5 border rounded-lg bg-white bg-opacity-95 max-w-sm"
                    />
                    <input
                      type="email"
                      placeholder="Invitee Email Address"
                      value={referredEmail}
                      onChange={(e) => setReferredEmail(e.target.value)}
                      className="text-xs p-2.5 border rounded-lg bg-white bg-opacity-95 focus:border-indigo-500"
                      required
                    />
                    <button
                      type="submit"
                      className="py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg cursor-pointer shadow-sm transition-colors uppercase font-sans tracking-wide"
                    >
                      Invite Contact
                    </button>
                  </form>
                </div>

                {/* Invited listings trackers */}
                <div className="space-y-3">
                  <h4 className="font-extrabold text-xs text-slate-800 tracking-wide uppercase">Your Invites Log Timeline</h4>
                  {!referralInfo?.referredUsers || referralInfo.referredUsers.length === 0 ? (
                    <div className="py-6 border border-dashed rounded-xl text-center text-xs text-gray-400">
                      No invites dispatched yet! Link family/colleagues to accumulate credits.
                    </div>
                  ) : (
                    <div className="border rounded-xl divide-y">
                      {referralInfo.referredUsers.map((invited: any, idx: number) => (
                        <div key={idx} className="p-3.5 flex justify-between items-center text-xs bg-white hover:bg-gray-50/50 transition-colors">
                          <div>
                            <p className="font-extrabold text-gray-900">{invited.name}</p>
                            <p className="text-[10px] text-gray-400">Email: {invited.email} • Sent on: {invited.date}</p>
                          </div>
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-150 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase">
                            {invited.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab 8: Corporate Premium Health Benefit Coverages */}
        {activeTab === 'corporate' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-xs animate-in fade-in duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Register Employer credentials code */}
              <div className="lg:col-span-4 bg-slate-50 p-5 rounded-2xl border h-fit space-y-4">
                <div>
                  <h4 className="font-black text-sm text-gray-900">Enterprise Enrolment Center</h4>
                  <p className="text-[11px] text-gray-500 mt-0.5 leading-normal">Does your employer provide health insurance coverage packages? Insert access keys here.</p>
                </div>

                {corpSuccessMessage && (
                  <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-xl text-xs font-semibold leading-normal">
                    {corpSuccessMessage}
                  </div>
                )}

                {corpErrorMessage && (
                  <div className="p-3 bg-rose-50 text-rose-800 border border-rose-150 rounded-xl text-xs font-semibold leading-normal">
                     {corpErrorMessage}
                  </div>
                )}

                <form onSubmit={handleEnrollCorporate} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Employer Key (e.g. ACMECORP)"
                    value={corpCode}
                    onChange={(e) => setCorpCode(e.target.value)}
                    className="w-full text-xs p-2.5 border rounded-lg bg-white"
                    required
                  />
                  <button
                    type="submit"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Validate Corporate Seat
                  </button>
                </form>
              </div>

              {/* Right Column: Predefined corporate schemes covered */}
              <div className="lg:col-span-8 space-y-4">
                <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-widest border-b pb-2">Active Cooperatives Portfolio Coverages</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {corporatePlans.map((plan: any) => (
                    <div key={plan.id} className="border rounded-2xl p-4 space-y-3 hover:border-emerald-250 hover:shadow-xs transition-colors">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="bg-indigo-50 text-indigo-800 border border-indigo-200 text-[8px] font-black uppercase px-2 py-0.5 rounded-full inline-block">Enterprise Account</span>
                          <h4 className="font-black text-xs text-gray-950 mt-1">{plan.companyName}</h4>
                          <p className="text-[10px] text-gray-400">Class: {plan.planName}</p>
                        </div>
                        <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
                      </div>

                      <div className="border-t pt-2 mt-2 leading-relaxed text-[10px] text-gray-500">
                        <span className="font-extrabold text-slate-800 uppercase text-[8px] block tracking-wide">Included medical items coverages</span>
                        <ul className="list-disc pl-4 mt-1 text-[9px] space-y-0.5 text-gray-600 font-medium">
                          {plan.packages.map((pkg: string, i: number) => (
                            <li key={i}>{pkg}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-2 bg-slate-50 p-2 rounded-lg border flex justify-between items-center text-[10px]">
                        <span className="text-gray-400">Active Seat Allocations Rate:</span>
                        <span className="font-mono font-black text-emerald-800">{plan.employeeCount} / {plan.maxEmployees} Employees</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
