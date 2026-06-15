import React, { useState } from 'react';
import { api } from '../api.ts';
import { UserCheck, Mail, Phone, Lock, Tag, DollarSign, Calendar, Clock, AlertCircle, Upload, FileText, CheckCircle } from 'lucide-react';

interface RegisterProps {
  onRegisterSuccess: (user: any) => void;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function Register({ onRegisterSuccess, onNavigate }: RegisterProps) {
  const [role, setRole] = useState<'patient' | 'doctor'>('patient');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [abhaId, setAbhaId] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Doctor spec variables
  const [specialization, setSpecialization] = useState('General Medicine');
  const [experience, setExperience] = useState('5');
  const [consultationFee, setConsultationFee] = useState('80');
  const [medicalLicenseNumber, setMedicalLicenseNumber] = useState('');
  const [certificateFile, setCertificateFile] = useState<string>('');
  const [certificateName, setCertificateName] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState(false);

  // Days list & Slot list defaults
  const [availableDays, setAvailableDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const [availableSlots, setAvailableSlots] = useState<string[]>(['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM']);

  const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const SLOTS_OPTIONS = ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];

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

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Certificate file size must be less than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCertificateFile(reader.result as string);
      setCertificateName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation based on patient vs doctor registration flow
    if (role === 'patient') {
      if (!name || !phone || !password) {
        setError('Please fill in Name, Phone, and Password fields.');
        return;
      }
      if (!abhaId && !aadhaarNumber) {
        setError('Please provide either your 14-digit ABHA ID or 12-digit Aadhaar Number.');
        return;
      }
      if (abhaId && abhaId.replace(/[-\s]/g, '').length !== 14) {
        setError('Invalid ABHA Number format. ABHA Number must contain exactly 14 digits.');
        return;
      }
      if (aadhaarNumber && aadhaarNumber.replace(/[\s]/g, '').length !== 12) {
        setError('Invalid Aadhaar Number format. Aadhaar must contain exactly 12 numeric digits.');
        return;
      }
    } else {
      if (!name || !email || !phone || !password) {
        setError('Please fill in all general healthcare registration fields.');
        return;
      }
      if (!certificateFile) {
        setError('Uploading your Professional Medical Certificate / NMC ID is mandatory.');
        return;
      }
      if (availableDays.length === 0) {
        setError('Doctors must select at least one day of operations.');
        return;
      }
      if (availableSlots.length === 0) {
        setError('Doctors must select at least one timing slot for scheduling.');
        return;
      }
    }

    try {
      setLoading(true);
      setError(null);

      const payload: any = {
        name: name.trim(),
        email: role === 'patient' ? '' : email.trim(),
        phone: phone.trim(),
        password,
        role,
        abhaId: role === 'patient' ? abhaId.trim() : undefined,
        aadhaarNumber: role === 'patient' ? aadhaarNumber.trim() : undefined,
      };

      if (role === 'doctor') {
        payload.specialization = specialization;
        payload.experience = Number(experience);
        payload.consultationFee = Number(consultationFee);
        payload.availableDays = availableDays;
        payload.availableSlots = availableSlots;
        payload.medicalLicenseNumber = medicalLicenseNumber || undefined;
        payload.medicalLicenseUrl = certificateFile;
      }

      const data = await api.register(payload);
      onRegisterSuccess(data.user);
    } catch (err: any) {
      setError(err?.message || 'Failed to register account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-10">
      <div className="bg-white w-full max-w-[520px] rounded-2xl border border-gray-200 shadow-xl p-8 space-y-6">
        
        {/* Logo and Titles */}
        <div className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shadow-xs">
            <UserCheck className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Create Healthcare Account</h2>
          <p className="text-xs text-gray-500">
            Sign up to book sessions, write medical logs, and coordinate prescriptions instantly.
          </p>
        </div>

        {/* Role Picker (Patient vs Doctor) */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            id="role-patient-toggle"
            type="button"
            onClick={() => { setRole('patient'); setError(null); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              role === 'patient'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            I am a Patient
          </button>
          <button
            id="role-doctor-toggle"
            type="button"
            onClick={() => { setRole('doctor'); setError(null); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              role === 'doctor'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            I am a Consultant Doctor
          </button>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-lg border border-red-105 flex items-start space-x-2 text-xs font-semibold">
            <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {/* Core Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-705 block">Full Name</label>
              <input
                id="reg-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amanda Vance"
                className="w-full text-sm px-3.5 py-2 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-705 block">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  id="reg-phone-input"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="555-0100"
                  className="w-full text-sm pl-9 pr-3.5 py-2 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {role === 'patient' ? (
            <div className="space-y-4 p-4 bg-indigo-50/40 rounded-xl border border-indigo-100">
              <span className="text-[11px] font-black text-indigo-800 uppercase tracking-wider block">
                🇮🇳 Indian ABDM / UIDAI Identity Coordinates
              </span>
              <p className="text-[10.5px] text-slate-500 leading-normal mb-2">
                As a patient, you register securely using your digital healthcare or state identity parameters.
              </p>
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-750 block flex items-center justify-between">
                  <span>14-Digit ABHA ID</span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded font-black border border-indigo-200 uppercase">ABHA ID</span>
                </label>
                <input
                  id="reg-abha-id-input"
                  type="text"
                  value={abhaId}
                  onChange={(e) => setAbhaId(e.target.value)}
                  placeholder="e.g. 91-5521-9840-2194"
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-800 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1 mt-3">
                <label className="text-xs font-bold text-gray-750 block flex items-center justify-between">
                  <span>12-Digit Aadhaar Number</span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded font-black border border-amber-200 uppercase">UIDAI Number</span>
                </label>
                <input
                  id="reg-aadhaar-input"
                  type="text"
                  maxLength={12}
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value)}
                  placeholder="e.g. 1234 1234 1234"
                  className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-800 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
              <p className="text-[9.5px] text-indigo-700/80 font-bold leading-normal mt-1 bg-white border border-indigo-50 p-2 rounded">
                ✔ At least one of the above government digital identifiers must be configured to create your secure patient ledger.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-705 block">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  id="reg-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@hospital-domain.com"
                  className="w-full text-sm pl-9 pr-3.5 py-2 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-705 block">Create Secure Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                id="reg-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters recommended"
                className="w-full text-sm pl-9 pr-3.5 py-2 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* DYNAMIC DOCTOR SUB-FIELDS */}
          {role === 'doctor' && (
            <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-gray-205 space-y-4">
              <p className="text-xs font-black text-emerald-700 uppercase tracking-widest border-b border-gray-200 pb-1.5">
                Doctor Professional Registration details
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-700 block">Medical Specialty</label>
                  <select
                    id="reg-doctor-spec-select"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full text-xs p-2 rounded border border-gray-200 bg-white"
                  >
                    <option value="General Medicine">General Medicine</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Neurology">Neurology</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700 block">Exp. (Years)</label>
                    <input
                      id="reg-doctor-exp-input"
                      type="number"
                      required
                      min="1"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full text-xs p-2 rounded border border-gray-200 bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700 block">Fee ($USD)</label>
                    <input
                      id="reg-doctor-fee-input"
                      type="number"
                      required
                      min="10"
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      className="w-full text-xs p-2 rounded border border-gray-200 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Weekly operation days */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-750 block flex items-center space-x-1">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  <span>Available Days:</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => (
                    <button
                      id={`day-toggle-${day.toLowerCase()}`}
                      key={day}
                      type="button"
                      onClick={() => handleDayToggle(day)}
                      className={`text-[10px] px-2 py-1 rounded font-bold transition-all border ${
                        availableDays.includes(day)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Daily Timing Selection */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-750 block flex items-center space-x-1">
                  <Clock className="h-3.5 w-3.5 text-gray-500" />
                  <span>Standard Bookable Time Slots:</span>
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {SLOTS_OPTIONS.map((slot) => (
                    <button
                      id={`slot-toggle-${slot.replace(/[:\s]+/g, '-').toLowerCase()}`}
                      key={slot}
                      type="button"
                      onClick={() => handleSlotToggle(slot)}
                      className={`text-[10px] py-1 rounded font-bold transition-all border text-center ${
                        availableSlots.includes(slot)
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-450'
                          : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* NMC License certification & Drop/Select Certificate File */}
              <div className="space-y-3 pt-2.5 border-t border-slate-200">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-750 block flex items-center justify-between">
                    <span>NMC / State Council License Number</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black border border-emerald-200 uppercase">Mandatory</span>
                  </label>
                  <input
                    id="reg-doctor-license-number"
                    type="text"
                    required
                    value={medicalLicenseNumber}
                    onChange={(e) => setMedicalLicenseNumber(e.target.value)}
                    placeholder="e.g. MCI-20814 or NMC/RMP/44910"
                    className="w-full text-xs px-3.5 py-2 rounded-lg border border-gray-200 bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-750 block">Upload Practitioner Registration Certificate</label>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleFileChange(e.dataTransfer.files[0]);
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl p-4.5 text-center transition-all cursor-pointer ${
                      isDragOver
                        ? 'border-emerald-600 bg-emerald-50/50'
                        : certificateFile
                        ? 'border-emerald-500 bg-emerald-50/20'
                        : 'border-slate-200 hover:border-emerald-500 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      id="doctor-certificate-file-input"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <label htmlFor="doctor-certificate-file-input" className="cursor-pointer block space-y-2">
                      {certificateFile ? (
                        <div className="flex flex-col items-center justify-center space-y-1.5">
                          <CheckCircle className="h-8 w-8 text-emerald-600" />
                          <p className="text-xs font-bold text-emerald-800">Certificate Uploaded successfully</p>
                          <span className="text-[10px] text-slate-500 font-mono flex items-center justify-center space-x-1 mx-auto">
                            <FileText className="h-3 w-3 shrink-0" />
                            <span className="truncate max-w-[210px]">{certificateName}</span>
                          </span>
                          <span className="text-[9px] text-emerald-600 underline font-semibold block">Change file</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Upload className="h-8 w-8 text-slate-400 mx-auto" />
                          <p className="text-xs font-bold text-gray-700">Drag & drop your medical certificate, or <span className="text-emerald-600 underline">browse</span></p>
                          <p className="text-[10px] text-gray-400">Supports PDF, JPG, PNG (Max 5MB)</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              </div>

            </div>
          )}

          <button
            id="btn-register-submit"
            type="submit"
            disabled={loading}
            className="w-full text-center py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                <span>Enrolling Account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Footer info */}
        <div className="text-center text-xs text-gray-500 pt-2 border-t border-gray-100">
          Already have a health account?{' '}
          <button
            id="btn-goto-login"
            onClick={() => onNavigate('login')}
            className="text-emerald-600 font-bold hover:underline cursor-pointer"
          >
            Sign In Instead
          </button>
        </div>

      </div>
    </div>
  );
}
