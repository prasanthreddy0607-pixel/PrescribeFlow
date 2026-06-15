import React, { useState } from 'react';
import { Search, Calendar, CheckCircle, Clock, MapPin, Sparkles, Filter, ShieldCheck, Heart, Award } from 'lucide-react';

interface LabTestsProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function LabTests({ user, onNavigate }: LabTestsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPack, setSelectedPack] = useState('All');
  const [bookingConfirmed, setBookingConfirmed] = useState<any | null>(null);

  const testPackages = [
    { id: 't1', name: 'Executive Full Body Health Package', testsCount: '84 Tests Included', price: 89.00, duration: '24 Hours Report delivery', description: 'Complete evaluation including Lipid profiles, Liver parameters, blood indexes, diabetes HbA1c, thyroid levels, and kidney markers.', category: 'Comprehensive' },
    { id: 't2', name: 'Comprehensive Diabetes Screening', testsCount: '12 Tests Included', price: 29.50, duration: '12 Hours Report delivery', description: 'Monitors fasting blood sugar, postprandial glucose, HbA1c, and microalbumin levels for precise diabetes monitoring.', category: 'Targeted' },
    { id: 't3', name: 'Cardiac Risk Profile', testsCount: '18 Tests Included', price: 49.00, duration: '18 Hours Report delivery', description: 'Tracks cholesterol, HDL/LDL ratios, high-sensitivity CRP, and triglyceride indices for early cardiovascular analysis.', category: 'Targeted' },
    { id: 't4', name: 'Advanced Thyroid Panel', testsCount: '4 Tests Included', price: 19.99, duration: '8 Hours Report delivery', description: 'Tests T3, T4, and ultra-sensitive TSH indicators for complete hormonal health evaluation.', category: 'Hormonal' },
    { id: 't5', name: 'Active Athlete Fitness Panel', testsCount: '32 Tests Included', price: 59.90, duration: '24 Hours Report delivery', description: 'Tracks Vitamin D, Vitamin B12, Iron indicators, liver function, muscle strain, and hydration biomarkers.', category: 'Comprehensive' }
  ];

  const partners = [
    { name: 'Quest Laboratories Inc.', address: '741 Medical Plaza, NY', deliveryTime: 'Express 12 Hours' },
    { name: 'Mayo Diagnostic Partner Labs', address: '25 East Center St, MN', deliveryTime: 'Standard 24 Hours' },
    { name: 'PrescribeFlow SmartLabs Network', address: 'Clinically Managed local units', deliveryTime: 'Immediate Express' }
  ];

  const filteredPackages = testPackages.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedPack === 'All' || p.category === selectedPack;
    return matchesSearch && matchesCategory;
  });

  const handleBookTest = (pkg: any) => {
    const mockBook = {
      bookingCode: 'lab-book-' + Math.random().toString(36).substring(2, 9),
      packageName: pkg.name,
      testsCount: pkg.testsCount,
      price: pkg.price,
      partner: partners[Math.floor(Math.random() * partners.length)],
      date: new Date(Date.now() + 86400000).toLocaleDateString(),
      slot: '08:30 AM - 10:00 AM'
    };
    setBookingConfirmed(mockBook);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Hero */}
        <div className="bg-gradient-to-r from-cyan-800 to-indigo-950 rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-indigo-500 shadow-md">
          <div className="space-y-1">
            <h1 className="text-2xl font-black flex items-center space-x-2">
              <ShieldCheck className="h-6 w-6 text-cyan-300" />
              <span>Diagnostic Lab Test Center</span>
            </h1>
            <p className="text-xs text-indigo-150">Fully accredited partner labs • Free doctor counseling on results • Reports synced directly to vault</p>
          </div>
          {bookingConfirmed && (
            <button
              onClick={() => setBookingConfirmed(null)}
              className="px-4 py-2 bg-white/15 hover:bg-white/20 rounded-xl text-xs font-bold transition-all text-white"
            >
              Book Another Test
            </button>
          )}
        </div>

        {/* View render branching */}
        {!bookingConfirmed ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Sidebar filter & details */}
            <div className="lg:col-span-3 space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider">Search Tests</h3>
                <div className="relative text-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Thyroid, diabetes, lipid..."
                    className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider">Categories</h3>
                <div className="flex flex-col gap-1.5">
                  {['All', 'Comprehensive', 'Targeted', 'Hormonal'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedPack(cat)}
                      className={`text-left text-xs px-3 py-2 rounded-lg font-bold transition-all ${selectedPack === cat ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-slate-50'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lab partners info */}
              <div className="bg-white p-5 rounded-2xl border space-y-3">
                <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider">Our Accredited Lab Partners</h3>
                <div className="space-y-4 text-xs">
                  {partners.map((p, i) => (
                    <div key={i} className="space-y-0.5 border-b pb-2 last:border-0 last:pb-0">
                      <p className="font-extrabold text-gray-900 leading-none">{p.name}</p>
                      <span className="text-[10px] text-gray-400 block">{p.address}</span>
                      <span className="text-[10.5px] text-indigo-650 font-bold block">✓ {p.deliveryTime}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Comprehensive Package Cards */}
            <div className="lg:col-span-9 space-y-6">
              <h3 className="text-sm font-extrabold text-gray-800 uppercase tracking-widest flex items-center space-x-1.5">
                <Award className="h-4.5 w-4.5 text-indigo-600" />
                <span>Featured Preventive Screening Packages</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredPackages.map((pkg) => (
                  <div key={pkg.id} className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow h-full relative overflow-hidden group">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9.5px] uppercase font-bold text-indigo-600 tracking-wider bg-indigo-50 px-2 py-0.5 rounded">
                            {pkg.category} Package
                          </span>
                          <h4 className="font-extrabold text-gray-900 text-sm mt-2 leading-tight group-hover:text-indigo-755 transition-colors">{pkg.name}</h4>
                        </div>
                        <span className="font-black text-gray-950 text-base">${pkg.price.toFixed(2)}</span>
                      </div>

                      <p className="text-[11.5px] text-gray-500 leading-normal">{pkg.description}</p>

                      <div className="flex items-center space-x-4 text-[11px] text-gray-400 bg-slate-50 p-2.5 rounded-xl border">
                        <div className="flex items-center space-x-1">
                          <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="font-bold text-gray-800">{pkg.testsCount}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3.5 w-3.5 text-indigo-500" />
                          <span className="font-bold text-gray-800">{pkg.duration}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 mt-6 flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 italic">Free home sample pickup active</span>
                      <button
                        onClick={() => handleBookTest(pkg)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                      >
                        Book Test Package
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6 max-w-md mx-auto text-center animate-in zoom-in-95 duration-200">
            <div className="h-14 w-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle className="h-8 w-8 stroke-[3]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-base text-gray-900">Lab Booking Confirmed!</h3>
              <p className="text-xs text-gray-500">Accredited healthcare representative will contact you shortly to lock coordinate details.</p>
            </div>

            <div className="bg-slate-50 p-4 border rounded-2xl text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className="text-gray-400">Booking Ref:</span>
                <span className="font-mono font-bold text-gray-800">{bookingConfirmed.bookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Test selected:</span>
                <span className="font-bold text-gray-900">{bookingConfirmed.packageName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Assigned Diagnostic lab:</span>
                <span className="font-bold text-indigo-650">{bookingConfirmed.partner.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Scheduled Date:</span>
                <span className="font-bold text-gray-800">{bookingConfirmed.date} ({bookingConfirmed.slot})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Price Paid:</span>
                <span className="font-black text-emerald-750">${bookingConfirmed.price}</span>
              </div>
            </div>

            <button
              onClick={() => { setBookingConfirmed(null); }}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-750 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              Continue back to Dashboard
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
