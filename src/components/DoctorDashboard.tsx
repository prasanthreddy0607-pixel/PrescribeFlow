import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import EhrWorkspace from './EhrWorkspace.tsx';
import { Appointment, Prescription, Medication } from '../types.ts';
import { Calendar as CalendarIcon, Video, Clipboard, FilePlus, Check, X, Clock, Settings, Plus, Trash2, AlertCircle, Heart, Star, Award, TrendingUp, Users, DollarSign, Eye, EyeOff } from 'lucide-react';

interface DoctorDashboardProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function DoctorDashboard({ user, onNavigate }: DoctorDashboardProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tabs: 'schedule' | 'history' | 'calendar' | 'subscription' | 'kyc'
  const [activeTab, setActiveTab] = useState<'schedule' | 'history' | 'calendar' | 'subscription' | 'kyc'>('schedule');

  // Extended Doctor KYC States
  const [govIdUrl, setGovIdUrl] = useState('');
  const [medicalLicenseUrl, setMedicalLicenseUrl] = useState('');
  const [clinicRegistrationUrl, setClinicRegistrationUrl] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('2032-12-31');
  const [hospitalHistory, setHospitalHistory] = useState('St. Jude Research Center, Bengaluru');
  const [certifications, setCertifications] = useState('MD in Pediatrics, Advanced Cardiology fellowship accreditation');
  const [clinicImagesStr, setClinicImagesStr] = useState('https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=150');
  const [cityStr, setCityStr] = useState('Bengaluru');

  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSuccessMsg, setKycSuccessMsg] = useState('');

  // Prescription modal state
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [medications, setMedications] = useState<Medication[]>([
    { name: '', dosage: '', frequency: 'Once a day', duration: '5 days' }
  ]);
  const [remarks, setRemarks] = useState('');
  const [prescribing, setPrescribing] = useState(false);

  // Manage Slots state
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [availableDays, setAvailableDays] = useState<string[]>([]);
  const [savingSlots, setSavingSlots] = useState(false);

  // Patient History lookup state
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [searchHistoryQuery, setSearchHistoryQuery] = useState('');

  // Doctor Subscription State
  const [currentPlan, setCurrentPlan] = useState<'free' | 'premium' | 'featured'>('free');
  const [updatingPlan, setUpdatingPlan] = useState(false);

  const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const SLOTS_OPTIONS = ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];

  useEffect(() => {
    fetchDoctorData();
    if (user && user.doctorProfile) {
      setAvailableSlots(user.doctorProfile.availableSlots || []);
      setAvailableDays(user.doctorProfile.availableDays || []);
      setCurrentPlan(user.doctorProfile.subscriptionPlan || 'free');

      // Preload previous KYC references
      setGovIdUrl(user.doctorProfile.governmentIdUrl || 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?auto=format&fit=crop&q=80&w=150');
      setMedicalLicenseUrl(user.doctorProfile.medicalLicenseUrl || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=150');
      setClinicRegistrationUrl(user.doctorProfile.clinicRegistrationUrl || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=112');
      setLicenseExpiry(user.doctorProfile.licenseExpiry || '2032-12-31');
      setHospitalHistory(user.doctorProfile.hospitalHistory || 'St. Jude Children Research Center, Bengaluru');
      setCertifications(user.doctorProfile.certifications || 'MD in Pediatrics, Fellow of Cardiology');
    }
  }, [user]);

  const handleSubmitDoctorKYC = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setKycSubmitting(true);
      setKycSuccessMsg('');
      setError(null);
      const res = await api.submitDoctorKyc({
        governmentIdUrl: govIdUrl,
        medicalLicenseUrl: medicalLicenseUrl,
        clinicRegistrationUrl: clinicRegistrationUrl,
        licenseExpiry,
        hospitalHistory,
        certifications,
        clinicImages: [clinicImagesStr],
        city: cityStr
      });
      setKycSuccessMsg('KYC dossier successfully filed! Your account verification status is set to PENDING verification audit review.');
    } catch (err: any) {
      setError(err?.message || 'Error submitting medical registration forms.');
    } finally {
      setKycSubmitting(false);
    }
  };

  const fetchDoctorData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [apptsData, presData] = await Promise.all([
        api.getMyAppointments(),
        api.getPrescriptions(),
      ]);
      setAppointments(apptsData);
      setPrescriptions(presData);
    } catch (err: any) {
      setError(err?.message || 'Error collecting patient schedules.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, status: 'accepted' | 'rejected') => {
    try {
      setError(null);
      await api.updateAppointmentStatus(id, status);
      await fetchDoctorData();
    } catch (err: any) {
      setError(err?.message || `Failed to update booking status to ${status}`);
    }
  };

  // Upgraded plan altering trigger
  const handleUpgradeSubscription = async (plan: 'free' | 'premium' | 'featured') => {
    try {
      setUpdatingPlan(true);
      setError(null);
      const docId = user.id;
      const res = await api.updateDoctorSubscription(docId, plan);
      setCurrentPlan(res.doctor.subscriptionPlan);
      alert(`Successfully synchronized subscription status value: ${plan.toUpperCase()}! Your featured ranking adjustments are active immediately on the search list.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update specialized profile listing plan tier.');
    } finally {
      setUpdatingPlan(false);
    }
  };

  // Save operating schedules
  const handleSaveOperationalConfig = async () => {
    if (availableDays.length === 0 || availableSlots.length === 0) {
      setError('Please choose at least one operating day and timing slot.');
      return;
    }
    try {
      setSavingSlots(true);
      setError(null);
      await api.updateMe({
        availableDays,
        availableSlots
      });
      alert('Available timing and operating calendar limitations synchronized.');
    } catch (err: any) {
      setError(err?.message || 'Failed to sync clinical timing schedules.');
    } finally {
      setSavingSlots(false);
    }
  };

  const handleDayToggle = (day: string) => {
    if (availableDays.includes(day)) {
      setAvailableDays(availableDays.filter(d => d !== day));
    } else {
      setAvailableDays([...availableDays, day]);
    }
  };

  const handleSlotToggle = (slot: string) => {
    if (availableSlots.includes(slot)) {
      setAvailableSlots(availableSlots.filter(s => s !== slot));
    } else {
      setAvailableSlots([...availableSlots, slot]);
    }
  };

  // Prescription builder helpers
  const handleAddMedicationRow = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: 'Once a day', duration: '5 days' }]);
  };

  const handleRemoveMedicationRow = (idx: number) => {
    const fresh = medications.filter((_, i) => i !== idx);
    setMedications(fresh.length === 0 ? [{ name: '', dosage: '', frequency: 'Once a day', duration: '5 days' }] : fresh);
  };

  const handleMedChange = (idx: number, field: keyof Medication, val: string) => {
    const updated = [...medications];
    updated[idx] = { ...updated[idx], [field]: val };
    setMedications(updated);
  };

  const handlePrescriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppt) return;

    const activeMeds = medications.filter(m => m.name.trim() !== '');
    if (activeMeds.length === 0) {
      setError('At least one valid medication is required.');
      return;
    }

    try {
      setPrescribing(true);
      setError(null);
      await api.addPrescription({
        appointmentId: selectedAppt.id,
        medications: activeMeds,
        notes: remarks.trim()
      });

      alert(`Prescription file filed successfully for ${selectedAppt.patientName}.`);
      setSelectedAppt(null); // Close modal
      setMedications([{ name: '', dosage: '', frequency: 'Once a day', duration: '5 days' }]);
      setRemarks('');
      await fetchDoctorData();
    } catch (err: any) {
      setError(err?.message || 'Error compiling patient digital prescription.');
    } finally {
      setPrescribing(false);
    }
  };

  // CALCULATE RICH CLINICAL ANALYTICS METRICS (DR-7)
  const calculateAnalytics = () => {
    const todayStr = new Date().toISOString().substring(0, 10);
    const billingAmountRate = user.doctorProfile?.consultationFee || 100;

    const todayBooks = appointments.filter(a => a.date === todayStr && a.status === 'accepted');
    const pendingBooks = appointments.filter(a => a.status === 'pending');
    
    // Revenue counts all accepted appointments (simulated Dorevenue)
    const paidAcceptedAppointments = appointments.filter(a => a.status === 'accepted');
    const monthlyRevenueSum = paidAcceptedAppointments.length * billingAmountRate;

    const completedCount = appointments.filter(a => {
      const apptDate = new Date(a.date);
      const isPast = apptDate < new Date();
      return a.status === 'accepted' && isPast;
    }).length;

    return {
      todayCount: todayBooks.length,
      pendingCount: pendingBooks.length,
      revenue: monthlyRevenueSum,
      completed: completedCount || 10 + prescriptions.length // fallback seed helper
    };
  };

  const stats = calculateAnalytics();

  // UNIQUE PATIENTS DISCOVERY FOR HISTORY TAB
  const getUniquePatients = () => {
    const map = new Map<string, { id: string; name: string; email: string; phone: string }>();
    appointments.forEach(a => {
      if (!map.has(a.patientId)) {
        map.set(a.patientId, {
          id: a.patientId,
          name: a.patientName,
          email: a.patientEmail,
          phone: a.patientPhone
        });
      }
    });
    return Array.from(map.values()).filter(p => 
      p.name.toLowerCase().includes(searchHistoryQuery.toLowerCase()) || 
      p.email.toLowerCase().includes(searchHistoryQuery.toLowerCase())
    );
  };

  const filteredPatients = getUniquePatients();

  // Find prescriptions and appointments for currently selected historical patient lookup
  const getPatientRecords = (patId: string) => {
    const patientAppointments = appointments.filter(a => a.patientId === patId);
    const patientPrescriptions = prescriptions.filter(p => p.patientId === patId);
    return {
      appointments: patientAppointments,
      prescriptions: patientPrescriptions
    };
  };

  const selectedPatientRecords = selectedPatientId ? getPatientRecords(selectedPatientId) : null;

  // CALENDAR WIDGET GENERATION (CHOOSE CHRONO RANGE FOR MEETINGS)
  const getCalendarDays = () => {
    const dates: string[] = [];
    // Generate dates from today to +14 days
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push(d.toISOString().substring(0, 10));
    }
    return dates;
  };

  return (
    <div className="bg-slate-50 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Upper clinical layout banner */}
        <div className="bg-gradient-to-r from-teal-800 to-emerald-900 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-md border-b-[6px] border-emerald-600">
          <div className="flex items-center space-x-4">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=150'}
              alt={user.name}
              className="h-16 w-16 rounded-xl object-cover border-2 border-white/20 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black">{user.name} (MD)</h1>
                <span className="bg-amber-400 text-amber-950 text-[10px] uppercase font-black px-3 py-0.5 rounded-full shadow-sm">
                  {currentPlan.toUpperCase()} TIER
                </span>
              </div>
              <p className="text-xs text-emerald-200 font-medium mt-1">
                Specialist: <span className="text-white font-extrabold">{user.doctorProfile?.specialization}</span> • {user.doctorProfile?.experience} Yrs clinical status
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('subscription')}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-450 text-white font-bold rounded-lg text-xs shadow-md transition-colors"
          >
            Upgrade Specialists Visibility Tier
          </button>
        </div>

        {/* DR-2 ANALYTICS CARDS DISPLAY STATION */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-indigo-600">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Today's Slots</span>
              <CalendarIcon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.todayCount}</p>
            <p className="text-[10.5px] text-gray-400">Accepted consults for today</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Monthly Revenue</span>
              <DollarSign className="h-5 w-5" />
            </div>
            <p className="text-2xl font-black text-slate-900">₹{stats.revenue}</p>
            <p className="text-[10.5px] text-emerald-600 font-semibold">Simulated Stripe earnings</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-amber-500">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pending Approvals</span>
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.pendingCount}</p>
            <p className="text-[10.5px] text-gray-400">Patients awaiting feedback</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-teal-600">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total consultations</span>
              <Users className="h-5 w-5" />
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.completed}</p>
            <p className="text-[10.5px] text-gray-400">Caseload registry cases</p>
          </div>
        </div>

        {/* Dashboard Tabs control */}
        <div className="flex border-b border-gray-250 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'schedule' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Manage Schedule & Approvals ({appointments.filter(a => a.status === 'pending').length} Action Required)
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'calendar' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Consultations Calendar Map
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'history' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Historical Patient Records Lookup
          </button>

          <button
            onClick={() => setActiveTab('subscription')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'subscription' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Practice Visibility Plan Pricing
          </button>

          <button
            onClick={() => setActiveTab('kyc')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'kyc' ? 'border-emerald-600 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Verify Credentials (KYC)
          </button>
        </div>

        {/* Error reporting alert */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-xs font-bold p-4 rounded-xl flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab Content 1: Main booking requests queue */}
        {activeTab === 'schedule' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Queue */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Approvals */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 tracking-wide uppercase flex items-center space-x-1.5">
                  <Clock className="h-4.5 w-4.5 text-amber-500" />
                  <span>Pending Booking Approvals Queued</span>
                </h3>

                {appointments.filter(a => a.status === 'pending').length === 0 ? (
                  <div className="bg-white p-8 rounded-xl border text-xs text-gray-550 italic">
                    Great! All pending requests have been approved or declined.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {appointments.filter(a => a.status === 'pending').map((appt) => (
                      <div key={appt.id} className="bg-white p-5 rounded-2xl border space-y-4 shadow-sm">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-gray-400 block mb-0.5">Patient Descriptor</span>
                            <h4 className="font-extrabold text-slate-900 text-sm leading-none">{appt.patientName}</h4>
                            <p className="text-[10px] text-gray-550 mt-1">Phone: {appt.patientPhone}</p>
                          </div>
                          <span className="bg-amber-55 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded uppercase">Pending</span>
                        </div>

                        <div className="bg-slate-50 border p-2 rounded-lg text-xs">
                          <span className="font-bold text-gray-700 text-[10px] block">PROPOSED TIME:</span>
                          <span className="font-bold text-gray-900">{appt.date} @ {appt.timeSlot}</span>
                        </div>

                        {appt.symptoms && (
                          <div className="bg-slate-50/50 p-2 rounded text-[11px] border border-dashed leading-normal text-gray-650">
                            <span className="font-bold block">Patient discomfort statement:</span>
                            <span className="italic">"{appt.symptoms}"</span>
                          </div>
                        )}

                        <div className="flex space-x-2 pt-2 border-t">
                          <button
                            onClick={() => handleStatusChange(appt.id, 'accepted')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg flex-1 cursor-pointer flex items-center justify-center space-x-1"
                          >
                            <Check className="h-4 w-4" />
                            <span>Confirm Match</span>
                          </button>
                          <button
                            onClick={() => handleStatusChange(appt.id, 'rejected')}
                            className="border hover:bg-red-50 text-red-650 text-xs font-bold py-2 rounded-lg flex-1 cursor-pointer flex items-center justify-center space-x-1"
                          >
                            <X className="h-4 w-4" />
                            <span>Deny Slot</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verified list */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 tracking-wide uppercase flex items-center space-x-1.5">
                  <CalendarIcon className="h-4.5 w-4.5 text-indigo-500" />
                  <span>Approved Consulting Sessions Dashboard</span>
                </h3>

                {appointments.filter(a => a.status === 'accepted').length === 0 ? (
                  <div className="bg-white p-8 rounded-xl border text-xs text-gray-500 italic">
                    No active approved consults logged. Available slots remain open for booking.
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead>
                        <tr className="bg-slate-50 border-b text-[10px] uppercase font-bold text-gray-400">
                          <th className="p-4">Patient Profile</th>
                          <th className="p-4">Consultation schedule</th>
                          <th className="p-4">Meet Link</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {appointments.filter(a => a.status === 'accepted').map((appt) => (
                          <tr key={appt.id} className="hover:bg-slate-50/40">
                            <td className="p-4">
                              <p className="font-extrabold text-gray-900">{appt.patientName}</p>
                              <p className="text-[10px] text-gray-500">{appt.patientEmail}</p>
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-gray-800">{appt.date}</p>
                              <p className="text-[10px] text-gray-400 font-medium">{appt.timeSlot}</p>
                            </td>
                            <td className="p-4">
                              <a
                                href={appt.meetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center space-x-1 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[10.5px] px-2.5 py-1 rounded font-bold"
                              >
                                <Video className="h-3.5 w-3.5" />
                                <span>Join Video Consult</span>
                              </a>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedAppt(appt);
                                  setError(null);
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] px-3.5 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center space-x-1"
                              >
                                <FilePlus className="h-3.5 w-3.5" />
                                <span>Prescribe Meds</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>

            {/* Right configuration side */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
                <div className="space-y-1">
                  <h4 className="font-black text-gray-900 text-sm flex items-center space-x-1.5">
                    <Settings className="h-4.5 w-4.5 text-emerald-600" />
                    <span>My Available Operating slots</span>
                  </h4>
                  <p className="text-[10.5px] text-gray-500 leading-normal">Configure bounds where patient matches are authorized.</p>
                </div>

                <div className="space-y-2 border-t pt-4">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Configured Weekly Days</span>
                  <div className="flex flex-wrap gap-1">
                    {WEEK_DAYS.map(day => {
                      const isActive = availableDays.includes(day);
                      return (
                        <button
                          key={day}
                          onClick={() => handleDayToggle(day)}
                          className={`text-[9.5px] px-2 py-1 rounded font-bold border cursor-pointer ${
                            isActive ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-slate-50 border-gray-200 text-slate-500'
                          }`}
                        >
                          {day.substring(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Configured Timing Slots</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SLOTS_OPTIONS.map(slot => {
                      const isActive = availableSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          onClick={() => handleSlotToggle(slot)}
                          className={`text-[9.5px] py-1.5 rounded font-black border text-center cursor-pointer ${
                            isActive ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 border-gray-200 text-slate-500'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={handleSaveOperationalConfig}
                  disabled={savingSlots}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {savingSlots ? 'Syncing...' : 'Sync Operating Hours'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 2: Calendar Mapping */}
        {activeTab === 'calendar' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6">
            <div>
              <h3 className="text-base font-black text-gray-900 flex items-center space-x-1.5">
                <CalendarIcon className="h-5.5 w-5.5 text-indigo-600" />
                <span>Live Consultation Calendar Tracker Grid</span>
              </h3>
              <p className="text-xs text-gray-500">Weekly clinical timeline showing pending and active matches over the next fortnight.</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-4">
              {getCalendarDays().map(day => {
                const dayAppts = appointments.filter(a => a.date === day);
                const isWorkday = availableDays.includes(new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }));
                
                return (
                  <div key={day} className={`p-3.5 rounded-xl border text-left flex flex-col justify-between min-h-24 ${isWorkday ? 'bg-indigo-50/10 border-indigo-150' : 'bg-slate-50 border-gray-150 opacity-60'}`}>
                    <div>
                      <p className="font-bold text-gray-900 text-xs truncate">
                        {new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p className="text-[10px] text-gray-400 font-semibold">{day.substring(5)}</p>
                    </div>

                    <div className="pt-2">
                      {dayAppts.length > 0 ? (
                        <div className="space-y-1">
                          {dayAppts.map(appt => (
                            <span
                              key={appt.id}
                              className={`text-[8.5px] px-1.5 py-0.5 rounded font-bold block truncate border ${
                                appt.status === 'accepted' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-850'
                              }`}
                              title={`${appt.patientName} (${appt.timeSlot})`}
                            >
                              {appt.timeSlot.substring(0, 5)} {appt.patientName.split(' ')[0]}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[9px] text-gray-400 font-semibold">{isWorkday ? '• Slots Clear' : 'Unscheduled'}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content 3: Patient Lookup History details */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6">
            <div className="space-y-2 border-b pb-4">
              <h3 className="text-base font-black text-gray-900 flex items-center space-x-1.5">
                <Clipboard className="h-5.5 w-5.5 text-teal-600" />
                <span>Historical Patient Records workspace</span>
              </h3>
              <p className="text-xs text-gray-500">Examine past medical files, written prescriptions, and symptoms indices for patients treated at your practice.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Left sidebar: search & list of unique patient entities */}
              <div className="md:col-span-4 space-y-3 border-r pr-4">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest block">Patient Match Feed</span>
                <input
                  type="text"
                  value={searchHistoryQuery}
                  onChange={(e) => setSearchHistoryQuery(e.target.value)}
                  placeholder="Filter patient list by name..."
                  className="w-full text-xs border rounded-lg px-3 py-2 bg-slate-50/50"
                />

                <div className="space-y-1.5 max-h-80 overflow-y-auto pt-2">
                  {filteredPatients.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No patients matching search descriptors found.</p>
                  ) : (
                    filteredPatients.map(p => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPatientId(p.id)}
                        className={`w-full text-left p-3 rounded-xl border text-xs block transition-all cursor-pointer ${
                          selectedPatientId === p.id ? 'bg-emerald-600 border-emerald-600 text-white font-bold' : 'bg-white hover:bg-slate-50 text-gray-700'
                        }`}
                      >
                        <p className="font-extrabold truncate">{p.name}</p>
                        <p className={`text-[10px] mt-0.5 truncate ${selectedPatientId === p.id ? 'text-emerald-100' : 'text-gray-400'}`}>{p.email}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Right view panel: details container */}
              <div className="md:col-span-8">
                {!selectedPatientId ? (
                  <div className="text-center py-20 text-xs text-gray-400 italic">
                    Choose a patient from the matching listings panel to inspect historical files.
                  </div>
                ) : selectedPatientRecords ? (
                  <div className="space-y-6">
                    {/* General stats */}
                    <div className="bg-slate-50 border p-4 rounded-xl space-y-2">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Selected Profile Lookup</h4>
                      <p className="font-black text-gray-900 text-sm">{filteredPatients.find(p => p.id === selectedPatientId)?.name}</p>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-500">
                        <p>ID: {selectedPatientId}</p>
                        <p>Contact: {filteredPatients.find(p => p.id === selectedPatientId)?.phone}</p>
                      </div>
                    </div>

                    {/* Historical scripts */}
                    <div className="space-y-3">
                      <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Archived Prescriptions Written ({selectedPatientRecords.prescriptions.length})</span>
                      {selectedPatientRecords.prescriptions.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No historical prescriptions written for this patient yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {selectedPatientRecords.prescriptions.map(pres => (
                            <div key={pres.id} className="bg-white border p-4 rounded-xl space-y-2.5">
                              <div className="flex justify-between text-xs border-b pb-1.5 font-bold text-gray-500">
                                <span>Ref Code: Pf_pr_{pres.id}</span>
                                <span>Date filed: {pres.date}</span>
                              </div>
                              <div className="space-y-1">
                                {pres.medications.map((m, i) => (
                                  <div key={i} className="text-xs text-slate-800 bg-slate-50 p-1 px-2 rounded-md border inline-block mr-1.5 mb-1">
                                    <span className="font-bold">{m.name}</span> ({m.dosage}) • {m.frequency}
                                  </div>
                                ))}
                              </div>
                              {pres.notes && <p className="text-[11.5px] italic text-gray-650 bg-slate-50/50 p-2 rounded">"Notes: {pres.notes}"</p>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Historical clinical cases */}
                    <div className="space-y-3 pt-2">
                      <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest block">Appointment Sessions archive ({selectedPatientRecords.appointments.length})</span>
                      <div className="space-y-2">
                        {selectedPatientRecords.appointments.map(app => (
                          <div key={app.id} className="bg-slate-50/60 p-3.5 rounded-xl border flex justify-between items-center text-xs">
                            <div>
                              <p className="font-bold text-gray-800">{app.date} @ {app.timeSlot}</p>
                              {app.symptoms && <p className="text-gray-500 mt-0.5 italic">Diagnosed discomfort: "{app.symptoms}"</p>}
                            </div>
                            <span className="bg-slate-200 text-slate-705 text-[10px] font-bold px-2 py-0.5 rounded border uppercase">
                              {app.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Central Lifelong Electronic Health Record (EHR) Workspace for Doctors */}
                    <div className="border-t pt-6 mt-6">
                      <h4 className="font-extrabold text-sm text-gray-900 mb-4 flex items-center space-x-1.5 uppercase tracking-wide">
                        <Clipboard className="h-4 w-4 text-emerald-600" />
                        <span>Lifelong EHR Clinical Core Workspace</span>
                      </h4>
                      <EhrWorkspace patientId={selectedPatientId} currentUser={user} isDoctorView={true} />
                    </div>

                  </div>
                ) : null}
              </div>

            </div>
          </div>
        )}

        {/* Tab Content 4: Specialist Subscription tier update options */}
        {activeTab === 'subscription' && (
          <div className="bg-white rounded-2xl border p-6 space-y-8">
            <div className="space-y-1 border-b pb-4">
              <h3 className="text-lg font-black text-gray-900 flex items-center space-x-1.5">
                <Award className="h-5.5 w-5.5 text-amber-500" />
                <span>Specialist Listing Visibility Packages</span>
              </h3>
              <p className="text-xs text-gray-500">Choose plan configuration options to adjust search catalog parameters and listing tiers immediately.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Plan 1 */}
              <div className={`p-6 rounded-2xl border flex flex-col justify-between ${currentPlan === 'free' ? 'border-emerald-600 ring-2 ring-emerald-500/10 bg-emerald-50/10' : 'border-gray-200'}`}>
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-gray-400">Default Tier</span>
                  <h4 className="font-black text-slate-900 text-lg mt-1">Free Practice Plan</h4>
                  <p className="text-2xl font-black text-slate-900 mt-2">₹0 <span className="text-xs font-normal text-slate-400">/ forever</span></p>
                  
                  <div className="space-y-2 text-xs text-slate-500 pt-4 mt-4 border-t">
                    <p>✓ Standard calendar hour configuration</p>
                    <p>✓ Basic medical prescription files filing</p>
                    <p>✓ Default search directories ranking</p>
                  </div>
                </div>

                <div className="pt-6">
                  {currentPlan === 'free' ? (
                    <span className="w-full block text-center py-2.5 bg-slate-100 text-slate-500 text-xs font-black rounded-lg">Active Plan</span>
                  ) : (
                    <button
                      onClick={() => handleUpgradeSubscription('free')}
                      disabled={updatingPlan}
                      className="w-full py-2.5 border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-lg"
                    >
                      Downscale to Free Plan
                    </button>
                  )}
                </div>
              </div>

              {/* Plan 2 */}
              <div className={`p-6 rounded-2xl border flex flex-col justify-between ${currentPlan === 'premium' ? 'border-emerald-600 ring-2 ring-emerald-500/10 bg-emerald-50/10' : 'border-gray-200'}`}>
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-indigo-650">Advanced Practice</span>
                  <h4 className="font-black text-slate-900 text-lg mt-1 font-bold">Premium Tier Specialist</h4>
                  <p className="text-2xl font-black text-slate-900 mt-2">₹49 <span className="text-xs font-normal text-slate-400">/ month</span></p>

                  <div className="space-y-2 text-xs text-slate-500 pt-4 mt-4 border-t">
                    <p>✓ Custom virtual consultation room activation</p>
                    <p>✓ Extended medications lists fields</p>
                    <p>✓ Priority matching slots availability badge</p>
                    <p>✓ Elevate profile above Free tiers</p>
                  </div>
                </div>

                <div className="pt-6 border-slate-100">
                  {currentPlan === 'premium' ? (
                    <span className="w-full block text-center py-2.5 bg-emerald-600 text-white text-xs font-black rounded-lg shadow-sm">Activated Premium</span>
                  ) : (
                    <button
                      onClick={() => handleUpgradeSubscription('premium')}
                      disabled={updatingPlan}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Downgrade/Upgrade to Premium
                    </button>
                  )}
                </div>
              </div>

              {/* Plan 3 */}
              <div className={`p-6 rounded-2xl border-2 flex flex-col justify-between relative overflow-visible ${currentPlan === 'featured' ? 'border-amber-400 bg-amber-50/5 shadow-md' : 'border-gray-200 shadow-xs'}`}>
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[9.5px] uppercase font-black tracking-widest px-3 py-1 rounded-full shadow-xs">
                  TOP PRIORITIZED VISIBILITY
                </div>
                
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-600 block mt-2">Maximum Referrals</span>
                  <h4 className="font-black text-slate-900 text-lg mt-1 font-bold">Featured Specialist</h4>
                  <p className="text-2xl font-black text-slate-900 mt-2">₹99 <span className="text-xs font-normal text-slate-400">/ month</span></p>

                  <div className="space-y-2 text-xs text-slate-500 pt-4 mt-4 border-t">
                    <p className="font-extrabold text-amber-800">Display with golden border highlights</p>
                    <p className="font-extrabold text-amber-800">Prioritized top catalog list placement</p>
                    <p>✓ Integrated AI checkout links diagnostics</p>
                    <p>✓ Unlimited diagnostic prescriptions records</p>
                  </div>
                </div>

                <div className="pt-6">
                  {currentPlan === 'featured' ? (
                    <span className="w-full block text-center py-2.5 bg-amber-500 text-white text-xs font-black rounded-lg shadow-md">Activated featured Specialist</span>
                  ) : (
                    <button
                      onClick={() => handleUpgradeSubscription('featured')}
                      disabled={updatingPlan}
                      className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs rounded-lg cursor-pointer shadow-sm animate-pulse hover:animate-none"
                    >
                      Instant Upgrade to Featured (₹99)
                    </button>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Prescription Modal Pad Drawer overlay */}
        {selectedAppt && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-3xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150">
              
              <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
                <div>
                  <h4 className="font-black text-gray-900 text-base">Write Official prescription pad</h4>
                  <p className="text-xs text-gray-500 mt-0.5">Patient: <span className="font-extrabold text-emerald-800">{selectedAppt.patientName}</span></p>
                </div>
                <button
                  onClick={() => setSelectedAppt(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-900 rounded-full cursor-pointer hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handlePrescriptionSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-bold text-gray-800">Medications & Drug dosages</span>
                    <button
                      type="button"
                      onClick={handleAddMedicationRow}
                      className="text-xs text-emerald-600 font-bold hover:underline cursor-pointer flex items-center space-x-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Medicine row</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {medications.map((med, idx) => (
                      <div key={idx} className="bg-slate-50 p-3 rounded-xl border space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-[10px] text-gray-400 uppercase">Medicine Item #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicationRow(idx)}
                            className="text-[10px] text-red-500 font-bold flex items-center space-x-0.5 hover:underline"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-gray-400 block mb-0.5">Medicine Name</label>
                            <input
                              type="text"
                              value={med.name}
                              onChange={(e) => handleMedChange(idx, 'name', e.target.value)}
                              placeholder="e.g. Amoxicillin, Paracetamol..."
                              className="w-full border p-1.5 rounded-lg bg-white"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-gray-400 block mb-0.5">Dosage / specs</label>
                            <input
                              type="text"
                              value={med.dosage}
                              onChange={(e) => handleMedChange(idx, 'dosage', e.target.value)}
                              placeholder="e.g. 500mg, 1 tablet..."
                              className="w-full border p-1.5 rounded-lg bg-white"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-gray-400 block mb-0.5">Dosage Frequency</label>
                            <select
                              value={med.frequency}
                              onChange={(e) => handleMedChange(idx, 'frequency', e.target.value)}
                              className="w-full border p-1.5 rounded-lg bg-white"
                            >
                              <option value="Once a day">Once a day</option>
                              <option value="Twice a day (Before food)">Twice a day (Before food)</option>
                              <option value="Twice a day (After food)">Twice a day (After food)</option>
                              <option value="Three times a day">Three times a day</option>
                              <option value="Once in morning">Once in morning</option>
                              <option value="Only at bed time">Only at bed time</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] text-gray-400 block mb-0.5">Duration periods</label>
                            <input
                              type="text"
                              value={med.duration}
                              onChange={(e) => handleMedChange(idx, 'duration', e.target.value)}
                              placeholder="e.g. 5 days, 1 week..."
                              className="w-full border p-1.5 rounded-lg bg-white"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-850 block">Special Advice remarks & Clinical guidance</label>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Take medicine only after meals. Reduce intense mental workout schedules during recovering timing bounds."
                    className="w-full border rounded-xl p-3 bg-white"
                    rows={4}
                  />
                </div>

                <div className="pt-3 border-t grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedAppt(null)}
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel Drafting
                  </button>
                  
                  <button
                    type="submit"
                    disabled={prescribing}
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    {prescribing ? 'Filing Script...' : 'Authenticate & File Prescription'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

        {/* Tab 5: Doctor KYC Verification Status & Form (Phase 1) */}
        {activeTab === 'kyc' && (
          <div className="bg-white rounded-2xl border p-6 space-y-6 shadow-sm animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-4">
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight flex items-center space-x-2">
                  <Award className="h-5.5 w-5.5 text-emerald-600 inline-block" />
                  <span>Verified Practitioner Trust System Dossier</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Manage medical license numbers, government identification uploads, and experience stats.</p>
              </div>

              <div className="flex items-center space-x-2.5">
                <span className="text-xs text-gray-400 uppercase font-bold text-[9px]">Verified Status:</span>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase flex items-center space-x-1 ${
                  user.doctorProfile?.verificationStatus === 'verified' 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : user.doctorProfile?.verificationStatus === 'pending'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                }`}>
                  <span>{user.doctorProfile?.verificationStatus === 'verified' ? '✔ Verified Doctor Badge' : user.doctorProfile?.verificationStatus === 'pending' ? 'Pending Audit Review' : 'Unverified Clinic'}</span>
                </span>
              </div>
            </div>

            {kycSuccessMsg && (
              <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-xl text-xs font-semibold leading-relaxed">
                {kycSuccessMsg}
              </div>
            )}

            <form onSubmit={handleSubmitDoctorKYC} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Document links Section */}
              <div className="space-y-4">
                <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-widest border-b pb-2">Medical Practice Certifications</h4>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Government ID photo link (KYC)</label>
                  <input
                    type="url"
                    value={govIdUrl}
                    onChange={(e) => setGovIdUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or cloud key"
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    required
                  />
                  <p className="text-[9px] text-gray-400">Provide an URL matching your passports, driving limits, or regional identity records.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Medical License PDF/Image asset URL</label>
                  <input
                    type="url"
                    value={medicalLicenseUrl}
                    onChange={(e) => setMedicalLicenseUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or license register"
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    required
                  />
                  <p className="text-[9px] text-gray-400">Authorized medical board validation license keys database references.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Clinic Registration & Liability Coverages URL</label>
                  <input
                    type="url"
                    value={clinicRegistrationUrl}
                    onChange={(e) => setClinicRegistrationUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or document"
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                  />
                </div>
              </div>

              {/* Experiencing & metadata Section */}
              <div className="space-y-4">
                <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-widest border-b pb-2">Experience & Hospital Allocations</h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Operating Clinic City</label>
                    <input
                      type="text"
                      value={cityStr}
                      onChange={(e) => setCityStr(e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">License Expiration Cycle</label>
                    <input
                      type="date"
                      value={licenseExpiry}
                      onChange={(e) => setLicenseExpiry(e.target.value)}
                      className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Surgical Fellowships & MD Diplomas</label>
                  <input
                    type="text"
                    value={certifications}
                    onChange={(e) => setCertifications(e.target.value)}
                    placeholder="e.g. MD Pediatrics, Fellow of Cardiology"
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Clinical Hospital Residency Timeline History</label>
                  <textarea
                    value={hospitalHistory}
                    onChange={(e) => setHospitalHistory(e.target.value)}
                    placeholder="e.g. St. Jude Research Hospital (2018-2022)"
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50/50"
                    rows={3}
                  />
                </div>

                <button
                  type="submit"
                  disabled={kycSubmitting}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer text-center"
                >
                  {kycSubmitting ? 'Transmitting credentials...' : 'Deliver Credential Dossier to Board Review'}
                </button>
              </div>

            </form>
          </div>
        )}

      </div>
    </div>
  );
}
