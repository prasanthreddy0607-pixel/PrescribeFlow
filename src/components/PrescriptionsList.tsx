import React, { useState, useEffect } from 'react';
import { api } from '../api.ts';
import { Prescription } from '../types.ts';
import { Search, FileText, Download, Calendar, User, UserCheck, AlertCircle, Heart } from 'lucide-react';

interface PrescriptionsListProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function PrescriptionsList({ user, onNavigate }: PrescriptionsListProps) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getPrescriptions();
      setPrescriptions(data);
    } catch (err: any) {
      setError(err?.message || 'Error pulling diagnostic database.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = (pres: Prescription) => {
    const pWindow = window.open('', '_blank');
    if (!pWindow) {
      alert('Pop-up blocked. Please enable pop-ups to print.');
      return;
    }
    pWindow.document.write(`
      <html>
        <head>
          <title>Prescription — PrescribeFlow #${pres.id}</title>
          <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
        </head>
        <body class="p-10 text-gray-800 bg-white">
          <div class="max-w-2xl mx-auto border p-8 rounded-xl bg-white shadow-xs">
            <div class="flex justify-between items-center border-b pb-6">
              <div>
                <h1 class="text-3xl font-black text-emerald-600">PrescribeFlow</h1>
                <p class="text-[10px] text-gray-400">TELEHEALTH NETWORKS COORDINATORS</p>
              </div>
              <div class="text-right text-xs">
                <p class="font-bold text-gray-750">Prescription Ref: #${pres.id}</p>
                <p>Date Filed: ${pres.date}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-6 py-6 border-b text-sm">
              <div>
                <p class="text-[10px] uppercase font-bold text-gray-400">Prescribing Practitioner (RMP)</p>
                <p class="font-extrabold text-gray-900">${pres.doctorName}</p>
                <p class="text-xs text-emerald-650">${pres.doctorSpecialization}</p>
                ${(pres as any).doctorNmc ? `<p class="text-[11px] text-teal-800 font-bold font-mono mt-1">NMC Registration No: ${(pres as any).doctorNmc}</p>` : `<span class="text-[10.5px] text-amber-600 font-bold block mt-1">NMC Verified RMP</span>`}
                <p class="text-[9px] text-slate-500 italic mt-1 font-semibold">Telemedicine Guidelines (2020), Registered Clinician, India</p>
              </div>
              <div>
                <p class="text-[10px] uppercase font-bold text-gray-400">Patient</p>
                <p class="font-extrabold text-gray-900">${pres.patientName}</p>
                <p class="text-xs text-gray-500">${pres.patientEmail}</p>
                ${(pres as any).patientAbhaId ? `<p class="text-[11px] text-indigo-805 font-bold font-mono mt-1">ABHA ID: ${(pres as any).patientAbhaId}</p>` : ''}
              </div>
            </div>

            <div class="py-6">
              <h2 class="font-bold text-gray-900 text-sm mb-4">Medications Listing — Prescribed in Generic Formulation Names (Capitalised)</h2>
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="border-b text-gray-400 uppercase text-[10px] font-bold">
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
              <p class="font-bold text-gray-850">Doctor Remarks & Lifestyle Advice:</p>
              <p class="text-gray-600 mt-1">${pres.notes || 'No remarks provided.'}</p>
            </div>

            <div class="pt-8 text-center text-[10px] text-gray-400 border-t mt-8">
              Verify digital health prescriptions using the PrescribeFlow dashboard. Care is digital, secure, and instantaneous.
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    pWindow.document.close();
  };

  const filtered = prescriptions.filter(p => {
    const term = search.toLowerCase();
    return (
      p.doctorName.toLowerCase().includes(term) ||
      p.patientName.toLowerCase().includes(term) ||
      p.doctorSpecialization.toLowerCase().includes(term) ||
      p.medications.some(m => m.name.toLowerCase().includes(term))
    );
  });

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Prescriptions Vault</h1>
          <p className="text-xs text-gray-500">
            {user.role === 'patient' 
              ? 'Browse, search, and download PDF copies of your telehealth prescriptions.' 
              : 'Archive of all medication care plans you have dispatched to active patients.'}
          </p>
        </div>

        {/* Errors Block */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-xs font-semibold p-4 rounded-xl flex items-center space-x-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p>{error}</p>
          </div>
        )}

        {/* Search bar */}
        <div className="bg-white p-4 rounded-xl border border-gray-200/90 shadow-2xs flex">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              id="prescription-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={user.role === 'patient' ? "Search prescriptions by doctor, specialty, or medicine name..." : "Search by patient name, specialty, or medicine..."}
              className="w-full text-sm pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Listing cards */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-xl border">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto" />
            <p className="text-xs text-gray-400 mt-2 font-semibold">Gathering medication archives...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200 space-y-2">
            <FileText className="h-10 w-10 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-500">No prescriptions matching your terms could be found.</p>
            <p className="text-xs text-gray-450">Try reducing matching terms or broadening queries.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((pres) => (
              <div
                id={`pres-list-card-${pres.id}`}
                key={pres.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col shadow-xs"
              >
                
                {/* Header info card */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-100">
                  <div className="space-y-1">
                    <span className="bg-emerald-50 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-black uppercase">
                      {pres.doctorSpecialization}
                    </span>
                    <h3 className="font-extrabold text-gray-900 text-lg leading-tight mt-1">
                      {user.role === 'patient' ? pres.doctorName : `Patient: ${pres.patientName}`}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>{pres.date} • Reference #${pres.id}</span>
                    </p>
                  </div>
                  <button
                    id={`btn-dl-prescription-${pres.id}`}
                    onClick={() => handlePrint(pres)}
                    className="p-2 border border-gray-200 hover:border-emerald-500 hover:text-emerald-600 rounded-lg text-gray-500 cursor-pointer transition-colors"
                    title="Download / Print PDF"
                  >
                    <Download className="h-4.5 w-4.5" />
                  </button>
                </div>

                {/* Medications List */}
                <div className="py-4 flex-1 space-y-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Medications List</span>
                  
                  <div className="space-y-1.5">
                    {pres.medications.map((med, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 p-2.5 rounded-lg flex items-center justify-between text-xs text-gray-700">
                        <div>
                          <p className="font-extrabold text-gray-900">{med.name}</p>
                          <p className="text-[10px] text-gray-500">{med.frequency} • {med.duration}</p>
                        </div>
                        <span className="bg-emerald-50 text-emerald-800 text-[10px] px-2 py-0.5 rounded font-black border border-emerald-100">
                          {med.dosage}
                        </span>
                      </div>
                    ))}
                  </div>

                  {pres.notes && (
                    <div className="bg-emerald-50/20 p-3 rounded-lg text-xs leading-relaxed border border-emerald-100/30 text-gray-650">
                      <span className="font-black text-gray-850 block mb-0.5">Advice / remarks:</span>
                      <p className="line-clamp-3 italic">"{pres.notes}"</p>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    id={`btn-open-printable-pres-${pres.id}`}
                    onClick={() => handlePrint(pres)}
                    className="w-full text-center py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-all cursor-pointer shadow-2xs"
                  >
                    Download Digital Copy
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
