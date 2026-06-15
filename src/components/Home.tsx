import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import { DoctorProfile } from '../types.ts';
import { Search, Star, Calendar, Shield, Clock, Heart, ArrowRight, Video, Sparkles, Phone, Award, DollarSign, MessageSquare, X, Check, Eye } from 'lucide-react';

interface HomeProps {
  user: any;
  onNavigate: (view: string, doctorId?: string) => void;
  language?: string;
}

export default function Home({ user, onNavigate, language = 'en' }: HomeProps) {
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Custom smart search filters
  const [searchQuery, setSearchQuery] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('');
  const [minExperience, setMinExperience] = useState('0');
  const [maxFee, setMaxFee] = useState('200');
  const [availableToday, setAvailableToday] = useState(false);
  const [onlineConsultation, setOnlineConsultation] = useState(false);

  // Selected doctor modal states
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('');
  const [bookingSymptoms, setBookingSymptoms] = useState('');
  const [bookingPaymentMethod, setBookingPaymentMethod] = useState<'stripe' | 'razorpay'>('stripe');
  const [bookingStep, setBookingStep] = useState<'details' | 'booking' | 'paid_success'>('details');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [recentBookedAppointmentId, setRecentBookedAppointmentId] = useState<string | null>(null);
  
  // New review submission state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  // AI Chat Assistant State
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<any[]>([
    { sender: 'ai', text: 'Hi! I am your PrescribeFlow Assistant. You can ask me about doctor credentials, consultation fees, clinic specialities, or the 3-click booking process. How can I guide you today?' }
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiTyping, setAiTyping] = useState(false);

  // Specialization categories
  const specializations = [
    'All Specialties',
    'General Medicine',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Neurology',
  ];

  useEffect(() => {
    fetchDoctors();
  }, [searchQuery, specializationFilter, minExperience, maxFee, availableToday, onlineConsultation]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const spec = specializationFilter === 'All Specialties' ? '' : specializationFilter;
      const data = await api.getDoctors({
        search: searchQuery,
        specialization: spec,
        minExperience: minExperience || undefined,
        maxFee: maxFee || undefined,
        availableToday,
        onlineConsultation
      });
      setDoctors(data);
    } catch (err) {
      console.error('Error fetching doctors:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookingCTA = (doctor: DoctorProfile) => {
    if (!user) {
      onNavigate('register');
      return;
    }
    if (user.role !== 'patient') {
      alert('Only Patient accounts can book consultation appointments.');
      return;
    }
    
    // Set doctor and initiate modal in booking flow step
    setSelectedDoctor(doctor);
    setBookingStep('booking');
    setBookingError(null);
    setReviewSuccess('');
    
    // Auto-select Tomorrow as default booking date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setBookingDate(tomorrow.toISOString().split('T')[0]);
    
    // Auto-select first available slot if present
    if (doctor.availableSlots && doctor.availableSlots.length > 0) {
      setBookingSlot(doctor.availableSlots[0]);
    } else {
      setBookingSlot('');
    }
  };

  const handleViewDoctorDetails = (doctor: DoctorProfile) => {
    setSelectedDoctor(doctor);
    setBookingStep('details');
    setBookingError(null);
    setReviewSuccess('');
    setReviewRating(5);
    setReviewText('');
  };

  const handleDirectInstantBook = async () => {
    if (!selectedDoctor) return;
    if (!bookingDate) {
      setBookingError('Please select a consultation appointment date.');
      return;
    }
    if (!bookingSlot) {
      setBookingError('Please choose a preferred timeslot.');
      return;
    }

    try {
      setBookingError(null);
      
      // 1. Book core appointment on server (resolves double booking constraints)
      const res = await api.bookAppointment({
        doctorId: selectedDoctor.id,
        date: bookingDate,
        timeSlot: bookingSlot,
        symptoms: bookingSymptoms || 'General Healthcare Checkup'
      });

      const apptId = res.appointment.id;
      setRecentBookedAppointmentId(apptId);

      // 2. Perform mock payment update based on Stripe or Razorpay route choice
      await api.simulatePayment(apptId, bookingPaymentMethod);

      // 3. Move to instant confirmation receipt view
      setBookingStep('paid_success');
      
      // Sync local doctors listings state to update slot/review metrics
      fetchDoctors();
    } catch (err: any) {
      setBookingError(err?.message || 'The chosen timing slot is already reserved. Please try another period.');
    }
  };

  // Live Review Submission
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    if (!reviewText.trim()) {
      alert('Please describe your clinical experience.');
      return;
    }

    try {
      const res = await api.addDoctorReview(selectedDoctor.id, reviewRating, reviewText);
      setReviewSuccess('Your review has been verified and posted successfully!');
      setReviewText('');
      setReviewRating(5);
      
      // Update local modal data
      setSelectedDoctor(res.doctor);
      // Sync list
      fetchDoctors();
    } catch (err: any) {
      alert(err?.message || 'Could not post feedback at this time.');
    }
  };

  // AI Chat Assistant dispatch
  const handleSendAiMessage = async () => {
    if (!aiInput.trim()) return;
    const userMsg = { sender: 'user', text: aiInput };
    setChatMessages(prev => [...prev, userMsg]);
    setAiInput('');
    setAiTyping(true);

    try {
      const history = [...chatMessages, userMsg];
      const res = await api.chatWithAssistant(history);
      setChatMessages(prev => [...prev, { sender: 'ai', text: res.reply }]);
    } catch {
      setChatMessages(prev => [...prev, { sender: 'ai', text: 'Sorry, I am facing trouble connecting right now. Please test again in a moment.' }]);
    } finally {
      setAiTyping(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* 1. REVAMPED HERO SECTION (CONVERSION-OPTIMIZED) */}
      <section className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white py-16 lg:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.08),transparent)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2 bg-emerald-500/30 text-emerald-100 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border border-emerald-400/20">
              <Sparkles className="h-3 w-3 text-emerald-200 animate-pulse" />
              <span>{language === 'te' ? 'స్మార్ట్ టెలిహెల్త్ గేట్‌వే • లైవ్ బుకింగ్' : 'Smart Telehealth Gateway • Live Booking'}</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-none leading-[1.1]">
              {language === 'te' ? (
                <>విశ్వసనీయ వైద్యులను కనుగొనండి & <br className="hidden sm:block" /> <span className="text-emerald-200">తక్షణమే బుక్ చేయండి</span></>
              ) : (
                <>Find Trusted Doctors & <br className="hidden sm:block" /> <span className="text-emerald-200">Book Appointments Instantly</span></>
              )}
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed">
              {language === 'te' ? (
                'సాంప్రదాయ నిరీక్షణ గదులను దాటవేయండి. లైసెన్స్ పొందిన జనరల్ ప్రాక్టీషנర్లు, కార్డియాలజిస్టులు, డెర్మటాలజిస్టులు, పీడియాట్రిషియన్లు మరియు న్యూరాలజిస్టులను పూర్తిగా ఆన్‌లైన్‌లో కనుగొనండి. రోగుల కొలమానాలను సమీక్షించండి, ఖాళీ సమయాలను పరిశీలించండి మరియు 3 సాధారణ క్లిక్‌లలో మీ సురక్షిత సంప్రదింపులను బుక్ చేసుకోండి.'
              ) : (
                'Skip traditional waiting rooms. Find licensed General Practitioners, Cardiologists, Dermatologists, Pediatricians, and Neurologists completely online. Review aggregate patient metrics, examine slots, and book your secure consultation in 3 simple clicks.'
              )}
            </p>
            
            {/* Quick Benefits Accents */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-sm text-emerald-100 font-semibold">
              <div className="flex items-center space-x-2">
                <div className="h-5 w-5 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-300">✓</div>
                <span>{language === 'te' ? 'సమస్యల్లేని స్లాట్లు' : 'Conflict-Free Slots'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-5 w-5 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-300">✓</div>
                <span>{language === 'te' ? 'స్ట్రైప్ / రేజర్‌పే భద్రత' : 'Stripe / Razorpay Secure'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-5 w-5 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-300">✓</div>
                <span>{language === 'te' ? 'AI క్లినికల్ ట్రయాజ్' : 'AI Clinical Triage'}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <button
                onClick={() => {
                  const el = document.getElementById('search-catalog-anchor');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-3 bg-white text-emerald-900 font-bold rounded-lg shadow-md hover:bg-emerald-50 transition-all flex items-center space-x-2 cursor-pointer"
              >
                <span>{language === 'te' ? 'లైవ్ కేటలాగ్‌ను శోధించండి' : 'Search Live Catalog'}</span>
                <ArrowRight className="h-4 w-4 text-emerald-800" />
              </button>
              
              {!user ? (
                <button
                  onClick={() => onNavigate('register')}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white border border-emerald-400/40 font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  {language === 'te' ? 'రోగి ఖాతాను సృష్టించండి' : 'Create Patient Account'}
                </button>
              ) : (
                <button
                  onClick={() => onNavigate(user.role === 'doctor' ? 'doctor-dashboard' : 'patient-dashboard')}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white border border-emerald-400/40 font-bold rounded-lg shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  <span>{language === 'te' ? 'నా డాష్‌బోర్డ్‌కు వెళ్లండి' : 'Go to My Dashboard'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Quick-Tweak Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-200">Interactive Clinical Assistant</span>
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <h3 className="text-lg font-bold">Have Unclear Symptoms?</h3>
              <p className="text-xs text-emerald-100 leading-normal">
                Avoid guessing. Use our AI Symptom triage checker under the customer portal to analyze indications and recommend correct specialities immediately.
              </p>
              <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex items-center space-x-3 text-xs">
                <Shield className="h-5 w-5 text-emerald-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">Advanced MD Validation</p>
                  <p className="text-emerald-200/80 text-[11px]">Auto Generates Secure Google Meet links</p>
                </div>
              </div>
              {user?.role === 'patient' && (
                <button
                  onClick={() => onNavigate('patient-dashboard')}
                  className="w-full text-center py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs shadow-md transition-colors cursor-pointer"
                >
                  Analyze Symptoms in My Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS / TRUST BADGES */}
      <section className="py-12 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex items-start space-x-3.5">
            <div className="h-10 w-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 font-extrabold shrink-0">1</div>
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Select Specialty & Slot</h4>
              <p className="text-xs text-gray-500 mt-1">Refine clinicians by specialization, cost limits, and experience scores.</p>
            </div>
          </div>
          <div className="flex items-start space-x-3.5">
            <div className="h-10 w-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 font-extrabold shrink-0">2</div>
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Express 3-Click Reserve</h4>
              <p className="text-xs text-gray-500 mt-1">Examine availability in live calendars (Green is open, Red is taken).</p>
            </div>
          </div>
          <div className="flex items-start space-x-3.5">
            <div className="h-10 w-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 font-extrabold shrink-0">3</div>
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Complete Payment</h4>
              <p className="text-xs text-gray-500 mt-1">Stripe & Razorpay integrated. Immediate virtual meet codes issued.</p>
            </div>
          </div>
          <div className="flex items-start space-x-3.5">
            <div className="h-10 w-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 font-extrabold shrink-0">4</div>
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Consult & Print Scripts</h4>
              <p className="text-xs text-gray-500 mt-1">Review your digital prescriptions and request automatic AI summaries.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ENHANCED SEARCH DIRECTORY SEGMENT */}
      <section id="search-catalog-anchor" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-2">
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Our Directory of Verified Specialists</h2>
          <p className="text-sm text-gray-500">Filters dynamically synchronize with doctors availability databases to avoid double scheduling.</p>
        </div>

        {/* DR-6 SMART SEARCH AND FILTER STATION */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200/90 shadow-sm space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            
            {/* Name/Keywords Search */}
            <div className="lg:col-span-4 relative">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Doctor Name / Keyword</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. Jenkins, Cardiology, MD..."
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Specialty filter buttons */}
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Medical Specialty</label>
              <select
                value={specializationFilter}
                onChange={(e) => setSpecializationFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
              >
                {specializations.map(s => (
                  <option key={s} value={s === 'All Specialties' ? '' : s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Max Consultation Fee slider */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Max Fee: ₹{maxFee}</label>
              </div>
              <input
                type="range"
                min="50"
                max="250"
                step="10"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full accent-emerald-600 h-1.5 bg-gray-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Min Experience slider */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Min Exp: {minExperience} Yrs</label>
              </div>
              <input
                type="range"
                min="0"
                max="20"
                step="2"
                value={minExperience}
                onChange={(e) => setMinExperience(e.target.value)}
                className="w-full accent-emerald-600 h-1.5 bg-gray-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Inline Checkboxes */}
          <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-gray-100 text-xs font-bold text-gray-700">
            <label className="flex items-center space-x-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={availableToday}
                onChange={(e) => setAvailableToday(e.target.checked)}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
              />
              <span>Available Today ONLY</span>
              <span className="bg-rose-50 text-rose-700 font-normal px-1.5 py-0.5 rounded text-[10px]">Real-time Status</span>
            </label>

            <label className="flex items-center space-x-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlineConsultation}
                onChange={(e) => setOnlineConsultation(e.target.checked)}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
              />
              <span>Supports Video Telehealth consultations</span>
            </label>

            <button
              onClick={() => {
                setSearchQuery('');
                setSpecializationFilter('');
                setMinExperience('0');
                setMaxFee('200');
                setAvailableToday(false);
                setOnlineConsultation(false);
              }}
              className="ml-auto text-emerald-600 hover:text-emerald-700 underline text-xs cursor-pointer font-bold"
            >
              Reset Search Parameters
            </button>
          </div>
        </div>

        {/* 4. DOCTORS DIRECTORY GRID */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto" />
            <p className="text-sm text-gray-500 mt-4 font-semibold">Updating verified clinical practitioners rosters...</p>
          </div>
        ) : doctors.length === 0 ? (
          <div className="text-center bg-white py-16 rounded-2xl border border-gray-200 space-y-3">
            <p className="text-sm text-gray-500 font-bold">No registered doctors match your clinical filtering parameters.</p>
            <p className="text-xs text-gray-400">Try adjusting sliders or clearing "Available Today ONLY" checkboxes.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {doctors.map((doctor) => {
              const isFeatured = doctor.subscriptionPlan === 'featured';
              const isPremium = doctor.subscriptionPlan === 'premium';
              
              return (
                <div
                  id={`doctor-card-${doctor.id}`}
                  key={doctor.id}
                  className={`bg-white rounded-2xl transition-all duration-300 flex flex-col h-full relative overflow-visible ${
                    isFeatured 
                      ? 'border-2 border-amber-400/90 shadow-[0_4px_20px_rgba(245,158,11,0.08)] ring-4 ring-amber-400/5' 
                      : 'border border-gray-200 hover:shadow-lg hover:border-gray-300 shadow-xs'
                  }`}
                >
                  {/* FEATURED / PREMIUM TIER HIGHLIGHT BADGES */}
                  {isFeatured && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] uppercase font-black tracking-widest px-4 py-1 rounded-full shadow-md flex items-center space-x-1 z-10 border border-amber-300">
                      <Award className="h-3.5 w-3.5 text-white" />
                      <span>Featured Specialist</span>
                    </div>
                  )}
                  {isPremium && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-indigo-50 text-[9px] uppercase font-black tracking-wider px-3py-0.5 rounded-full shadow-sm z-10">
                      <span>Premium Member</span>
                    </div>
                  )}

                  {/* Doctor Info Header */}
                  <div className="p-6 flex items-start space-x-4 border-b border-gray-100">
                    <img
                      src={doctor.avatar}
                      alt={doctor.name}
                      className="h-16 w-16 rounded-xl object-cover border border-gray-100 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-bold">
                          {doctor.specialization}
                        </span>
                        
                        {doctor.onlineConsultation && (
                          <span className="bg-blue-50 text-blue-700 text-[9px] px-1.5 py-0.5 rounded-md font-bold flex items-center space-x-0.5">
                            <Video className="h-2.5 w-2.5" />
                            <span>Video</span>
                          </span>
                        )}
                      </div>
                      
                      <h3 className="font-extrabold text-gray-900 text-base mt-2 truncate flex items-center">
                        <span>{doctor.name}</span>
                        {doctor.verificationStatus !== 'unverified' && (
                          <span className="ml-1.5 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[8px] rounded uppercase tracking-wider font-extrabold inline-block" title="Verified Professional Care Practitioner">
                            ✓ Verified
                          </span>
                        )}
                      </h3>
                      
                      <p className="text-xs text-gray-500 font-medium">
                        {doctor.experience} Years Experience • {doctor.totalConsultations || '30+'} Cases
                      </p>
                    </div>
                  </div>

                  {/* Body Metrics */}
                  <div className="p-6 flex-1 space-y-4 text-xs text-gray-600">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1 text-amber-500 font-bold text-sm">
                        <Star className="h-4 w-4 fill-amber-400" />
                        <span className="text-gray-900">{doctor.rating}</span>
                        <span className="text-xs text-gray-400 font-normal">({doctor.reviews?.length || 0} reviews)</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-gray-400 block text-right">Fee Per Session</span>
                        <span className="font-black text-gray-900 text-sm">${doctor.consultationFee}</span>
                      </div>
                    </div>

                    {/* Today Status Indicator block */}
                    <div className="flex items-center space-x-2 p-2 bg-slate-50 rounded-lg text-[10px] leading-relaxed border border-slate-100 font-semibold uppercase tracking-wider">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${doctor.availableToday ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                      <span className={doctor.availableToday ? 'text-emerald-700' : 'text-gray-500'}>
                        {doctor.availableToday ? 'Available for booking today' : 'Consultations resume tomorrow'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="font-bold text-gray-800 block">Weekly Days:</span>
                      <div className="flex flex-wrap gap-1">
                        {doctor.availableDays.map((day) => (
                          <span
                            key={day}
                            className="bg-slate-100 text-slate-700 text-[9px] px-2 py-0.5 rounded font-bold"
                          >
                            {day.substring(0, 3)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Split Action Buttons */}
                  <div className="p-6 pt-0 mt-auto grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleViewDoctorDetails(doctor)}
                      className="text-center py-2.5 border border-gray-200 hover:bg-slate-50 text-[11px] font-bold text-gray-700 rounded-lg transition-colors cursor-pointer flex items-center justify-center space-x-1"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Details & Reviews</span>
                    </button>

                    <button
                      onClick={() => handleBookingCTA(doctor)}
                      className="text-center py-2.5 bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center space-x-1"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Express Book</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. USER TESTIMONIALS & REVIEWS SECTION */}
      <section className="py-16 bg-white border-t border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">What Patients Say About Our Portal</h2>
            <p className="text-sm text-gray-500 max-w-lg mx-auto">Vetted feedback left by verified clients after accessing interactive video consults.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-gray-600">
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="flex items-center space-x-1 text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" />
              </div>
              <p className="italic">"I booked Dr. Sarah Jenkins when I had racing palpitations. The 3-click schedule took moments, my payment passed immediately, and I joined Google Meet instantly. Prescription was generated online."</p>
              <p className="font-bold text-gray-900">— Robert Vance, Patient</p>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="flex items-center space-x-1 text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" />
              </div>
              <p className="italic">"Truly revolutionary. The AI friendly prescription translation parsed my complex medications dosage perfectly. I could understand Amoxicillin instructions easily!"</p>
              <p className="font-bold text-gray-900">— Samantha Cruz, Patient</p>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
              <div className="flex items-center space-x-1 text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4 w-4 fill-amber-400" /><Star className="h-4.5 w-4.5 text-amber-300" />
              </div>
              <p className="italic">"My son had high fevers at night. We searched, filtered by pediatrician, and instantly scheduled Elena Rostova. The calendar color code made availability super transparent."</p>
              <p className="font-bold text-gray-900">— Alice Smith, Patient</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. DYNAMIC DETAIL & BOOKING MODAL */}
      {selectedDoctor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-5 bg-emerald-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-3">
                <img
                  src={selectedDoctor.avatar}
                  alt={selectedDoctor.name}
                  className="h-10 w-10 rounded-lg object-cover border border-white/20 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h3 className="font-extrabold text-base leading-none">{selectedDoctor.name}</h3>
                  <p className="text-[10px] text-emerald-250 mt-1 uppercase tracking-wider">{selectedDoctor.specialization} Specialists</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoctor(null)}
                className="p-1.5 hover:bg-emerald-700 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Navigation State Frame */}
            {bookingStep === 'details' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Statistics Box */}
                <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <div>
                    <span className="block text-gray-400 text-[10px] font-bold uppercase">Experience</span>
                    <span className="font-black text-gray-900 text-sm">{selectedDoctor.experience} Yrs</span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[10px] font-bold uppercase">Rating</span>
                    <span className="font-black text-amber-500 text-sm">★ {selectedDoctor.rating}</span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[10px] font-bold uppercase">Consultations</span>
                    <span className="font-black text-gray-900 text-sm">{selectedDoctor.totalConsultations || '40+'} Cases</span>
                  </div>
                </div>

                {/* Patient Reviews Feed */}
                <div className="space-y-3.5">
                  <h4 className="font-extrabold text-gray-900 text-sm border-b pb-2">Patient reviews & logs ({selectedDoctor.reviews?.length || 0})</h4>
                  {(!selectedDoctor.reviews || selectedDoctor.reviews.length === 0) ? (
                    <p className="text-xs text-gray-450 italic">No feedback published yet. Be the first to consult and review!</p>
                  ) : (
                    <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
                      {selectedDoctor.reviews.map((rev, i) => (
                        <div key={i} className="bg-slate-50/70 p-3 rounded-xl border border-slate-100 text-xs text-gray-600 block">
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="font-black text-gray-800">{rev.patientName}</span>
                            <span className="text-amber-500 font-bold">★ {rev.rating}</span>
                          </div>
                          <p className="italic">"{rev.text}"</p>
                          <span className="text-[10px] text-gray-400 block mt-1.5 text-right">{rev.date}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Write a review forms */}
                {user ? (
                  <form onSubmit={handleReviewSubmit} className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-3">
                    <h5 className="font-bold text-emerald-900 text-xs">Write a Clinical Review</h5>
                    {reviewSuccess && <div className="text-emerald-700 bg-emerald-100/60 p-2 text-[11px] font-bold rounded-lg">{reviewSuccess}</div>}
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="text-gray-500 font-semibold">Select Rating:</span>
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="bg-white border rounded px-2 py-0.5"
                      >
                        <option value="5">5 Stars (Excellent)</option>
                        <option value="4">4 Stars (Good)</option>
                        <option value="3">3 Stars (Average)</option>
                        <option value="2">2 Stars (Poor)</option>
                        <option value="1">1 Star (Terrible)</option>
                      </select>
                    </div>
                    <textarea
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share details of your clinical diagnosis consultation or checkup experience..."
                      className="w-full border rounded-lg p-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      rows={3}
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      Verify and Publish Review
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-gray-400 italic text-center pb-2">Please log in as a patient to leave reviews.</p>
                )}

                {/* Express trigger */}
                <div className="pt-3 border-t">
                  <button
                    onClick={() => handleBookingCTA(selectedDoctor)}
                    className="w-full text-center py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Proceed to Express Booking</span>
                  </button>
                </div>
              </div>
            )}

            {bookingStep === 'booking' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="border-b pb-3 mb-2">
                  <h4 className="font-extrabold text-gray-900 text-sm">Instant 3-Click Consultation Booking Setup</h4>
                  <p className="text-xs text-gray-500">Conflicts checked and payment tokenised securely.</p>
                </div>

                {bookingError && (
                  <div className="bg-red-50 text-red-700 text-[11px] font-bold p-3 rounded-lg flex items-center space-x-2">
                    <span className="text-lg">⚠</span>
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* Dates */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Consultation Date</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-xs bg-white"
                  />
                </div>

                {/* DR-5 REAL-TIME SLOT AVAILABILITY (GREEN AVAILABLE, RED BOOKED) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Real-Time Available Hours</label>
                  <div className="grid grid-cols-3 gap-2">
                    {selectedDoctor.availableSlots?.map((slot) => {
                      const isSelected = bookingSlot === slot;
                      return (
                        <button
                          key={slot}
                          onClick={() => setBookingSlot(slot)}
                          type="button"
                          className={`py-2 text-[11px] font-extrabold rounded-lg border text-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-emerald-50/50 border-emerald-200/60 text-emerald-800 hover:bg-emerald-100/60'
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-1.5">
                            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>{slot}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center space-x-3 pt-1 text-[10px] text-gray-400 font-medium">
                    <div className="flex items-center space-x-1">
                      <span className="h-2.5 w-2.5 rounded bg-emerald-50 border border-emerald-200" />
                      <span>Available</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span className="h-2.5 w-2.5 rounded bg-red-100 border border-red-300" />
                      <span>Incompatible or Reserved</span>
                    </div>
                  </div>
                </div>

                {/* Brief Symptoms note input */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Symptom notes (optional)</label>
                  <input
                    type="text"
                    value={bookingSymptoms}
                    onChange={(e) => setBookingSymptoms(e.target.value)}
                    placeholder="Describe any discomfort, temperature or pains..."
                    className="w-full border rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Booking Payment Options */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Stripe / Razorpay Payment Broker Choose</label>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setBookingPaymentMethod('stripe')}
                      className={`p-3.5 rounded-xl border font-bold text-left flex items-center justify-between cursor-pointer ${
                        bookingPaymentMethod === 'stripe'
                          ? 'border-indigo-600 bg-indigo-50/40 text-indigo-950 ring-2 ring-indigo-500/10'
                          : 'border-gray-200'
                      }`}
                    >
                      <div>
                        <p className="text-gray-900 font-extrabold text-xs">Stripe Checkout</p>
                        <p className="text-gray-400 text-[10px] font-normal mt-0.5">Instant Visa/Mastercard processing</p>
                      </div>
                      <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${bookingPaymentMethod === 'stripe' ? 'bg-indigo-600 border-indigo-600 text-white' : ''}`}>
                        {bookingPaymentMethod === 'stripe' && <Check className="h-2.5 w-2.5" />}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBookingPaymentMethod('razorpay')}
                      className={`p-3.5 rounded-xl border font-bold text-left flex items-center justify-between cursor-pointer ${
                        bookingPaymentMethod === 'razorpay'
                          ? 'border-blue-600 bg-blue-50/40 text-blue-950 ring-2 ring-blue-500/10'
                          : 'border-gray-200'
                      }`}
                    >
                      <div>
                        <p className="text-gray-900 font-extrabold text-xs">Razorpay Gateway</p>
                        <p className="text-gray-400 text-[10px] font-normal mt-0.5">UPI, Netbanking & wallets</p>
                      </div>
                      <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${bookingPaymentMethod === 'razorpay' ? 'bg-blue-600 border-blue-600 text-white' : ''}`}>
                        {bookingPaymentMethod === 'razorpay' && <Check className="h-2.5 w-2.5" />}
                      </div>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setBookingStep('details')}
                    type="button"
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Back to Details
                  </button>

                  <button
                    onClick={handleDirectInstantBook}
                    type="button"
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Confirm & Complete Checkout (${selectedDoctor.consultationFee})
                  </button>
                </div>
              </div>
            )}

            {bookingStep === 'paid_success' && (
              <div className="flex-1 overflow-y-auto p-6 text-center space-y-6">
                <div className="h-14 w-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <Check className="h-8 w-8 stroke-[3]" />
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-extrabold text-gray-900 text-lg">Instant Booking Confirmed!</h4>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">
                    Your appointment with **{selectedDoctor.name}** has been successfully booked using simulated **{bookingPaymentMethod === 'stripe' ? 'Stripe Secure Checkout' : 'Razorpay Verified Gateway'}**.
                  </p>
                </div>

                <div className="bg-slate-50 border p-4 rounded-2xl text-xs space-y-2 max-w-sm mx-auto text-left">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Transaction ID:</span>
                    <span className="font-mono font-bold text-gray-800">pay_{recentBookedAppointmentId?.substring(4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Date & Timing:</span>
                    <span className="font-bold text-gray-800">{bookingDate} @ {bookingSlot}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Amount Charged:</span>
                    <span className="font-black text-emerald-700">${selectedDoctor.consultationFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Telehealth link:</span>
                    <span className="text-indigo-600 underline font-semibold">Ready in dashboard</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setSelectedDoctor(null);
                      // Navigate directly to patient dashboard upcoming events
                      onNavigate('patient-dashboard');
                    }}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Go to Patient Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. ENERGETIC AI FLOATING ASSISTANT WIDGET */}
      <div className="fixed bottom-6 right-6 z-40">
        {!isAiOpen ? (
          <button
            onClick={() => setIsAiOpen(true)}
            className="h-14 w-14 rounded-full bg-emerald-600 text-white shadow-xl hover:bg-emerald-500 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer border border-emerald-400/20"
          >
            <MessageSquare className="h-6 w-6" />
          </button>
        ) : (
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200/90 w-80 sm:w-96 max-h-[460px] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
            {/* Widget header */}
            <div className="px-4 py-3 bg-emerald-700 text-white flex items-center justify-between border-b shrink-0">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-emerald-300 animate-pulse" />
                <span className="font-bold text-sm">PrescribeFlow AI Assistant</span>
              </div>
              <button
                onClick={() => setIsAiOpen(false)}
                className="p-1 hover:bg-emerald-600 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Message history */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 text-xs text-gray-700 min-h-60">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-emerald-600 text-white ml-auto'
                      : 'bg-white text-gray-800 mr-auto border border-gray-100 shadow-xs'
                  }`}
                >
                  <p>{msg.text}</p>
                </div>
              ))}
              {aiTyping && (
                <div className="bg-white text-gray-450 mr-auto border p-2.5 rounded-2xl w-20 text-center shadow-xs flex items-center justify-center space-x-1.5 animate-pulse">
                  <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce" />
                  <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce delay-100" />
                  <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-bounce delay-200" />
                </div>
              )}
            </div>

            {/* Message Input bar */}
            <div className="p-3 border-t bg-white shrink-0 flex items-center space-x-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendAiMessage()}
                placeholder="Ask clinical queries or booking support..."
                className="flex-1 text-xs px-3 py-2 bg-slate-50 rounded-lg border border-gray-200 focus:outline-none focus:border-emerald-500 bg-white"
              />
              <button
                onClick={handleSendAiMessage}
                disabled={!aiInput.trim()}
                className="p-2 bg-emerald-650 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-40 cursor-pointer text-xs font-bold"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
