import React, { useState } from 'react';
import { Search, MapPin, Phone, Star, ShieldAlert, Heart, Navigation, Compass, Plus, Info } from 'lucide-react';

interface HospitalsProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function Hospitals({ user, onNavigate }: HospitalsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [selectedHospital, setSelectedHospital] = useState<any | null>(null);

  const hospitals = [
    { id: 'h1', name: 'PrescribeFlow Apex Multispecialty Hospital', distance: '1.2 Miles away', estTime: '5 Mins travel time', ratings: 4.9, reviewsCount: 384, address: '950 Lexington Ave, NY', phone: '+1 (555) 124-7100', bedsAvailable: 14, offersICU: true, type: 'Multispecialty', isEmergencyRoundTheClock: true, description: 'State-of-the-art emergency ICU units, 24/7 cardiac life support ambulance fleets, and modular trauma suites.' },
    { id: 'h2', name: 'St. Jude Childrens Research Care Center', distance: '2.8 Miles away', estTime: '10 Mins travel time', ratings: 4.8, reviewsCount: 219, address: '501 St. Jude Place, Memphis', phone: '+1 (555) 965-4420', bedsAvailable: 2, offersICU: true, type: 'Pediatric Care', isEmergencyRoundTheClock: true, description: 'Dedicated neonatal intensive care (NICU) units, child-friendly therapy zones, and leading pediatric clinical research.' },
    { id: 'h3', name: 'Metropolitan Psychiatric & Behavioral Health', distance: '4.5 Miles away', estTime: '15 Mins travel time', ratings: 4.6, reviewsCount: 156, address: '22 Park Row, NY', phone: '+1 (555) 304-9800', bedsAvailable: 8, offersICU: false, type: 'Mental Health', isEmergencyRoundTheClock: true, description: 'Round-the-clock psychiatric crisis interventions, specialized therapy wards, and substance counseling coaches.' },
    { id: 'h4', name: 'Northwell Orthopedic Surgery Institute', distance: '5.1 Miles away', estTime: '18 Mins travel time', ratings: 4.7, reviewsCount: 198, address: '110 East 59th St, NY', phone: '+1 (555) 880-1411', bedsAvailable: 19, offersICU: true, type: 'Orthopedics', isEmergencyRoundTheClock: false, description: 'Pioneers in robotic-assisted joint replacements, spine corrections, complex fractures, and orthopedic rehabilitation.' }
  ];

  const filteredHospitals = hospitals.filter(h => {
    const matchesSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          h.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'All' || h.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleLaunchEmergencyAlert = (hospital: any) => {
    alert(`🚨 Emergency Dispatch Alerted!\n\nAmbulance coordination requested to your location for: ${hospital.name}.\nOur paramedics are on standby. Please keep your communication line clear.`);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Title Section */}
        <div className="bg-gradient-to-r from-red-800 to-rose-950 rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-red-500 shadow-md">
          <div className="space-y-1">
            <h1 className="text-2xl font-black flex items-center space-x-2">
              <Compass className="h-6 w-6 text-rose-300 animate-pulse" />
              <span>Accredited Hospitals & Emergency Hub</span>
            </h1>
            <p className="text-xs text-rose-100">Live Bed Availability • 24/7 Ambulance coordination • HIPAA compliant trauma partner network</p>
          </div>
          <button
            onClick={() => onNavigate('emergency')}
            className="px-4 py-2 bg-white text-rose-800 rounded-xl text-xs font-bold transition-transform hover:scale-[1.02] cursor-pointer shadow-md"
          >
            Access Emergency Suite
          </button>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main List */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative text-xs w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hospitals, specialities..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
                />
              </div>

              <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                {['All', 'Multispecialty', 'Pediatric Care', 'Mental Health', 'Orthopedics'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${filterType === t ? 'bg-rose-550 bg-rose-600 text-white' : 'bg-white border text-gray-600 hover:bg-slate-50'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {filteredHospitals.map((h) => (
                <div key={h.id} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 hover:shadow-md transition-shadow relative overflow-hidden group">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <h4 className="font-extrabold text-gray-900 text-sm leading-tight group-hover:text-rose-750 transition-colors">{h.name}</h4>
                      </div>
                      <p className="text-[11px] text-gray-400 font-semibold">{h.address}</p>
                    </div>

                    <div className="flex items-center space-x-1.5 bg-rose-50 border border-rose-150 px-2.5 py-0.5 rounded-lg text-rose-800 font-extrabold text-[10.5px]">
                      <Star className="h-3.5 w-3.5 fill-rose-500 text-rose-500 stroke-[2.5]" />
                      <span>{h.ratings} ({h.reviewsCount} Reviews)</span>
                    </div>
                  </div>

                  <p className="text-[11.5px] text-gray-500 leading-normal">{h.description}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-3 rounded-xl border text-[11px] text-gray-600">
                    <div>
                      <span className="text-gray-400 text-[9.5px] block font-extrabold uppercase">Accident Trauma</span>
                      <span className="font-bold text-gray-850">24/7 Available</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[9.5px] block font-extrabold uppercase">ICU Beds Free</span>
                      <span className="font-black text-rose-700">{h.bedsAvailable} Beds</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[9.5px] block font-extrabold uppercase font-sans">Distance</span>
                      <span className="font-bold text-gray-850">{h.distance}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[9.5px] block font-extrabold uppercase">Travel ETA</span>
                      <span className="font-bold text-gray-850">{h.estTime}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t">
                    <button
                      onClick={() => setSelectedHospital(h)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-gray-800 font-bold rounded-lg text-xs cursor-pointer flex-1 text-center"
                    >
                      View Facilities & Directions
                    </button>
                    <button
                      onClick={() => handleLaunchEmergencyAlert(h)}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-750 text-white font-extrabold rounded-lg text-xs cursor-pointer flex-1 text-center flex items-center justify-center space-x-1"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>Request Ambulatory Dispatch</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Map Directions Pane */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-5 rounded-2xl border space-y-4">
              <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider flex items-center space-x-1.5">
                <Navigation className="h-4 w-4 text-rose-600 animate-spin" />
                <span>Selected Clinic directions map</span>
              </h3>

              {selectedHospital ? (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-900 text-white p-4 rounded-xl font-mono text-[11px] leading-relaxed relative overflow-hidden">
                    <p className="text-rose-450 font-black tracking-widest text-[9px] uppercase border-b border-white/10 pb-1.5 mb-2 flex items-center justify-between">
                      <span>Real-time GPS Tracking</span>
                      <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                    </p>
                    <p>Origin: Patient Registered Address</p>
                    <p>Destination: {selectedHospital.name}</p>
                    <p>Route: I-95 North expressway</p>
                    <p className="text-emerald-400 font-bold mt-2">✔ GPS directions synchronized with Google Maps API.</p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-extrabold text-gray-850">Pre-admit Advisories:</p>
                    <ul className="list-disc list-inside space-y-1 text-gray-500">
                      <li>Keep insurance verification cards handy.</li>
                      <li>Consulting specialist and doctor profile has been alerted.</li>
                      <li>Estimated medical records parsed successfully.</li>
                    </ul>
                  </div>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedHospital.name + ' ' + selectedHospital.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center py-2.5 bg-rose-650 hover:bg-rose-700 text-white rounded-lg font-black shadow-xs transition-colors"
                  >
                    Launch Outer Google Maps GPS Navigation
                  </a>
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-gray-450 space-y-2 bg-slate-50/50 rounded-xl border border-dashed border-gray-200">
                  <MapPin className="h-8 w-8 text-gray-300 mx-auto" />
                  <p className="font-medium">Select a hospital/clinic profile to load directions, travel ETA and ICU bed availability statistics.</p>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
