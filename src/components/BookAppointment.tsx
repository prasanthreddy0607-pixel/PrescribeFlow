import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import { DoctorProfile, Appointment } from '../types.ts';
import { Calendar, User, Clock, MessageSquare, AlertCircle, CheckCircle, ArrowLeft, Shield } from 'lucide-react';

interface BookAppointmentProps {
  user: any;
  preselectedDoctorId: string | null;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function BookAppointment({ user, preselectedDoctorId, onNavigate }: BookAppointmentProps) {
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  
  // Form values
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [symptoms, setSymptoms] = useState('');
  
  // Loading & Error states
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successAppt, setSuccessAppt] = useState<Appointment | null>(null);

  // Set default date to tomorrow
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().split('T')[0]);
    fetchDoctorsAndSync();
  }, [preselectedDoctorId]);

  const fetchDoctorsAndSync = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await api.getDoctors();
      setDoctors(list);

      if (preselectedDoctorId) {
        const found = list.find(d => d.id === preselectedDoctorId);
        if (found) {
          setSelectedDoctor(found);
          // Set first slot as default
          if (found.availableSlots.length > 0) {
            setTimeSlot(found.availableSlots[0]);
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Error pulling practitioners.');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSelect = (doc: DoctorProfile) => {
    setSelectedDoctor(doc);
    setError(null);
    if (doc.availableSlots.length > 0) {
      setTimeSlot(doc.availableSlots[0]);
    } else {
      setTimeSlot('');
    }
  };

  // Helper date/day check
  const getDayName = (dateString: string): string => {
    if (!dateString) return '';
    const dateObj = new Date(dateString + 'T00:00:00');
    return dateObj.toLocaleDateString('en-US', { weekday: 'long' });
  };

  const dayOfWeekName = getDayName(date);
  const doctorWorksThisDay = selectedDoctor ? selectedDoctor.availableDays.includes(dayOfWeekName) : true;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) {
      setError('Please choose a medical expert.');
      return;
    }
    if (!date) {
      setError('Please choose a Consultation Date.');
      return;
    }
    if (!timeSlot) {
      setError('Please choose a specific Timing Slot.');
      return;
    }

    // Date constraints check - past check
    const picked = new Date(date + 'T00:00:00');
    const today = new Date();
    today.setHours(0,0,0,0);
    if (picked < today) {
      setError('Consultation Date cannot be in the past.');
      return;
    }

    // Operational day week verify
    if (!doctorWorksThisDay) {
      setError(`${selectedDoctor.name} does not have hours scheduled on ${dayOfWeekName}s. Please check their availability days list.`);
      return;
    }

    try {
      setBooking(true);
      setError(null);
      const res = await api.bookAppointment({
        doctorId: selectedDoctor.id,
        date,
        timeSlot,
        symptoms: symptoms.trim()
      });
      setSuccessAppt(res.appointment);
    } catch (err: any) {
      setError(err?.message || 'Double booking collision occurs: Another patient booked this slot. Try another slot.');
    } finally {
      setBooking(false);
    }
  };

  // SUCCESS CONFIRMATION CANVAS
  if (successAppt) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-[500px] rounded-2xl border border-gray-200 shadow-2xl p-8 space-y-6 text-center">
          
          <div className="mx-auto h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shadow-md animate-bounce">
            <CheckCircle className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-gray-900 leading-tight">Consultation Booked!</h2>
            <p className="text-xs text-gray-500">
              Your appointment request is sent to {successAppt.doctorName} for confirmation.
            </p>
          </div>

          {/* Sched summary info */}
          <div className="bg-slate-50 p-4.5 rounded-xl border border-dashed border-gray-200 text-xs text-left text-gray-700 space-y-2">
            <div className="flex justify-between">
              <span className="font-semibold text-gray-500">Practitioner:</span>
              <span className="font-bold text-gray-950">{successAppt.doctorName} ({successAppt.doctorSpecialization})</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-500">Scheduled Date:</span>
              <span className="font-bold text-gray-950">{successAppt.date} ({getDayName(successAppt.date)})</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-500">Service Hours:</span>
              <span className="font-bold text-emerald-700">{successAppt.timeSlot}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-500">Consultation mode:</span>
              <span className="font-bold text-indigo-700">Online Videoconference</span>
            </div>
            <div className="pt-2 border-t flex flex-col space-y-1">
              <span className="font-bold text-gray-600">Secure Live Meet Link:</span>
              <a
                id="success-meet-anchor"
                href={successAppt.meetLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 break-all hover:underline font-bold"
              >
                {successAppt.meetLink}
              </a>
            </div>
          </div>

          <div className="bg-emerald-50/50 p-3 rounded-lg flex items-start space-x-2.5 text-xs text-emerald-800 leading-relaxed text-left border">
            <Shield className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="font-medium">
              We have dispatched a simulated **booking confirmation notification** containing this Google Meet anchor inside your portal records pipeline. Check progress anytime.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              id="btn-nav-to-dash-success"
              onClick={() => onNavigate('patient-dashboard')}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-all"
            >
              Go to Your Dashboard
            </button>
            <button
              id="btn-book-another"
              onClick={() => {
                setSuccessAppt(null);
                setSelectedDoctor(null);
                setSymptoms('');
              }}
              className="w-full py-2 border border-gray-250 text-gray-605 font-bold text-xs hover:bg-gray-50 rounded-lg transition-colors"
            >
              Book Another Session
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        
        {/* Navigation header */}
        <button
          id="btn-back-to-home"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-gray-600 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Specializations list</span>
        </button>

        <div className="space-y-1">
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Appointment Booking Scheduler</h1>
          <p className="text-xs text-gray-500">Pick preferred clinicians, select dates, and avoid schedule collision automatically.</p>
        </div>

        {/* Errors Block */}
        {error && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-lg border border-red-101 flex items-start space-x-2 text-xs font-semibold">
            <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-12">
          
          {/* Column 1: Doctor selection or Selected Doctor profile summary */}
          <div className="md:col-span-5 bg-slate-50/50 p-6 border-b md:border-b-0 md:border-r border-gray-200/80 space-y-5">
            <h3 className="text-xs font-black text-gray-900 uppercase tracking-wider">
              Selected Practitioner Profile
            </h3>

            {loading ? (
              <div className="animate-pulse space-y-3 pt-4">
                <div className="h-14 w-14 bg-gray-200 rounded-full mx-auto" />
                <div className="h-4 w-32 bg-gray-200 rounded mx-auto" />
              </div>
            ) : selectedDoctor ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-3.5">
                  <img
                    src={selectedDoctor.avatar}
                    alt={selectedDoctor.name}
                    className="h-14 w-14 rounded-full object-cover border-2 border-emerald-100"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="font-extrabold text-gray-900 leading-tight">{selectedDoctor.name}</h4>
                    <span className="inline-block bg-emerald-50 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase mt-1">
                      {selectedDoctor.specialization}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 border-t pt-4 text-xs text-gray-650">
                  <div className="flex justify-between">
                    <span>Clinical Experience:</span>
                    <span className="font-bold text-gray-900">{selectedDoctor.experience} Years</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fee ($USD):</span>
                    <span className="font-black text-emerald-700 border-b border-dashed border-emerald-300 pb-0.5">${selectedDoctor.consultationFee} Only</span>
                  </div>
                </div>

                <div className="space-y-2 border-t pt-4 text-xs text-gray-650">
                  <span className="font-bold text-gray-800 block">Weekly Working Days:</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedDoctor.availableDays.map((day) => (
                      <span
                        key={day}
                        className="bg-emerald-50 text-emerald-800 text-[10px] px-2 py-0.5 rounded font-bold"
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  id="btn-re-choose-doctor"
                  onClick={() => setSelectedDoctor(null)}
                  className="w-full text-center py-2 border border-gray-250 text-gray-600 hover:bg-white text-xs font-black rounded-lg transition-colors cursor-pointer"
                >
                  Change General Doctor
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gray-450 italic">Please select your preferred healthcare specialist from the catalog line:</p>
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {doctors.map((doc) => (
                    <button
                      id={`book-doctor-item-${doc.id}`}
                      key={doc.id}
                      type="button"
                      onClick={() => handleDoctorSelect(doc)}
                      className="w-full text-left p-3 rounded-lg border border-gray-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/20 transition-all flex items-center space-x-2 px-3"
                    >
                      <img
                        src={doc.avatar}
                        alt={doc.name}
                        className="h-8 w-8 rounded-full object-cover border shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 text-xs truncate leading-normal flex items-center">
                          <span>{doc.name}</span>
                          {doc.verificationStatus !== 'unverified' && (
                            <span className="ml-1.5 px-1 bg-emerald-50 text-emerald-800 text-[7px] rounded font-black uppercase tracking-wider inline-block">
                              ✓ Verified
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-semibold">{doc.specialization} • ${doc.consultationFee}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Column 2: Date, Slot & Symptoms scheduling entry */}
          <div className="md:col-span-7 p-6">
            {selectedDoctor ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                
                {/* 1. Pick Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-805 block flex items-center space-x-1.5">
                    <Calendar className="h-4 w-4 text-emerald-600" />
                    <span>Choose Consultation Date:</span>
                  </label>
                  <input
                    id="input-booking-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full text-sm p-2.5 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500"
                  />
                  {date && (
                    <div className="flex items-center justify-between text-[11px] font-semibold mt-1">
                      <span className="text-gray-500">Day: {dayOfWeekName}</span>
                      {doctorWorksThisDay ? (
                        <span className="text-emerald-600">✓ Doctor operates on {dayOfWeekName}s</span>
                      ) : (
                        <span className="text-red-500">✗ Doctor CLOSED on {dayOfWeekName}s</span>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Choose Slot */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-805 block flex items-center space-x-1.5">
                    <Clock className="h-4 w-4 text-emerald-600" />
                    <span>Select Time Slot:</span>
                  </label>
                  
                  {selectedDoctor.availableSlots.length === 0 ? (
                    <p className="text-xs text-red-500 italic">No available times listed for this practitioner.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {selectedDoctor.availableSlots.map((slot) => (
                        <button
                          id={`btn-slot-select-${slot.replace(/[:\s]+/g, '-').toLowerCase()}`}
                          key={slot}
                          type="button"
                          onClick={() => setTimeSlot(slot)}
                          className={`text-xs py-2.5 rounded-lg border transition-all font-bold text-center cursor-pointer ${
                            timeSlot === slot
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-gray-650 border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Symptoms Notes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-805 block flex items-center space-x-1.5">
                    <MessageSquare className="h-4 w-4 text-emerald-600" />
                    <span>Reason for Appointment & Symptoms:</span>
                  </label>
                  <textarea
                    id="input-booking-symptoms"
                    rows={3}
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="Describe your current medical situation (e.g., flu symptoms for 2 days, back soreness, routine cardio checkup)"
                    className="w-full text-xs p-3 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                {/* Confirm submit */}
                <button
                  id="btn-confirm-appointment-booking"
                  type="submit"
                  disabled={booking || !doctorWorksThisDay}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-450 disabled:cursor-not-allowed text-white font-bold text-sm rounded-lg transition-all shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center space-x-2"
                >
                  {booking ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                      <span>Checking Slot Availability...</span>
                    </>
                  ) : (
                    <span>Confirm scheduling</span>
                  )}
                </button>

              </form>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                <User className="h-14 w-14 text-gray-300" />
                <p className="text-xs text-gray-500 font-bold">Please select healthcare practitioner from doctor panel list to proceed scheduling.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
