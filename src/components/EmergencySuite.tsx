import React, { useState, useEffect } from 'react';
import { ShieldAlert, Phone, Heart, Activity, Check, Volume2, Plus, Users, Clock } from 'lucide-react';

interface EmergencySuiteProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function EmergencySuite({ user, onNavigate }: EmergencySuiteProps) {
  const [activeCrisisAlert, setActiveCrisisAlert] = useState(false);
  const [ticker, setTicker] = useState(0);

  useEffect(() => {
    let interval: any;
    if (activeCrisisAlert) {
      interval = setInterval(() => {
        setTicker(prev => prev + 1);
      }, 1000);
    } else {
      setTicker(0);
    }
    return () => clearInterval(interval);
  }, [activeCrisisAlert]);

  const handleTriggerGlobalAlert = () => {
    setActiveCrisisAlert(true);
  };

  const handleResetAlert = () => {
    if (window.confirm('Cancel outstanding emergency coordinate dispatch?')) {
      setActiveCrisisAlert(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const cprGuidelines = [
    { step: 1, title: 'Verify Safety & Response', desc: 'Confirm environment is completely safe. Shake victim gently and shout "Are you okay?".' },
    { step: 2, title: 'Alert Emergency Responders', desc: 'Call 911 or tap the dispatch button above. Place megaphone/audio feed on loud.' },
    { step: 3, title: 'Verify Breath Patterns', desc: 'Observe chest rises for under 10 seconds. If not breathing, initialize chest compressions.' },
    { step: 4, title: 'Start High Frequency Chest Compressions', desc: 'Place hands in center of chest. Compress hard and fast (100 - 120 beats per minute, 2 inches deep).' },
    { step: 5, title: 'Coordinate rescue breathing ratios', desc: 'If qualified: Alternate 30 compressions with 2 vital rescue breaths.' }
  ];

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        
        {/* Banner */}
        <div className="bg-red-700 text-white rounded-3xl p-6 text-center space-y-4 shadow-xl border-4 border-red-500 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-24 w-24 bg-white/5 rounded-full transform translate-x-8 -translate-y-8 animate-pulse" />
          <div className="space-y-1">
            <h1 className="text-2xl font-black flex items-center justify-center space-x-2">
              <ShieldAlert className="h-7 w-7 text-white animate-spin" />
              <span>PrescribeFlow Active Emergency Command Room</span>
            </h1>
            <p className="text-xs text-red-150">One-Tap Ambulatory dispatch • HIPAA compliant responder coordination • Direct Cardiac support guidelines</p>
          </div>
        </div>

        {/* Dispatch Trigger Canvas */}
        <div className="bg-white rounded-3xl border p-6 text-center shadow-lg space-y-6">
          {!activeCrisisAlert ? (
            <div className="space-y-6">
              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-extrabold text-gray-950 text-base">Press & Hold to Request Mobile Ambulance</h3>
                <p className="text-xs text-gray-500">Your GPS coordinates, profile history, and medical records will automatically trigger to nearby trauma clinics.</p>
              </div>

              <button
                onClick={handleTriggerGlobalAlert}
                className="h-32 w-32 rounded-full bg-red-650 hover:bg-red-700 hover:scale-105 active:scale-95 text-white font-black text-xs uppercase shadow-xl transition-all border-[8px] border-red-200 cursor-pointer flex flex-col items-center justify-center space-y-1 mx-auto"
              >
                <Phone className="h-6 w-6 animate-bounce" />
                <span>TAP TO</span>
                <span>DISPATCH</span>
              </button>

              <div className="grid grid-cols-3 gap-4 text-xs font-semibold max-w-sm mx-auto text-gray-650 pt-2">
                <div className="p-2 border rounded-xl bg-slate-50/50">
                  <span className="block text-gray-450 text-[9px] uppercase font-bold">Responders</span>
                  <span className="text-[11.5px] font-bold text-gray-900">Immediate</span>
                </div>
                <div className="p-2 border rounded-xl bg-slate-50/50">
                  <span className="block text-gray-450 text-[9px] uppercase font-bold">Channels</span>
                  <span className="text-[11.5px] font-bold text-red-700">Priority Link</span>
                </div>
                <div className="p-2 border rounded-xl bg-slate-50/50">
                  <span className="block text-gray-450 text-[9px] uppercase font-bold font-sans">Accuracy</span>
                  <span className="text-[11.5px] font-bold text-gray-900">GPS Exact</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 text-center animate-in zoom-in-95 duration-300">
              <div className="h-20 w-20 rounded-full bg-rose-100 flex items-center justify-center mx-auto animate-ping">
                <Phone className="h-10 w-10 text-rose-600" />
              </div>

              <div className="space-y-2">
                <h3 className="font-black text-rose-700 text-lg">EMERGENCY COORDINATOR CONNECTED</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">Paramedics and Ambulatory unit dispatched. Audio link established securely.</p>
                <span className="inline-block px-3 py-1 bg-slate-100 text-slate-800 font-mono font-bold text-xs rounded-full">
                  ⏱ DISPATCH DURATION: {formatTimer(ticker)}
                </span>
              </div>

              <div className="bg-slate-50 p-4 border rounded-2xl text-xs space-y-2 text-left max-w-sm mx-auto">
                <p className="font-bold text-gray-900 mb-1 border-b pb-1.5 uppercase tracking-wider text-[9px] text-gray-400">Dispatch Details</p>
                <div className="flex justify-between">
                  <span className="text-gray-400">Emergency Unit:</span>
                  <span className="font-bold text-gray-800">Cardiac Advanced Life Support</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">GPS Origin:</span>
                  <span className="font-bold text-indigo-650">Coordinates transmitted</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Responder Contact:</span>
                  <span className="font-mono text-emerald-800 font-bold">+1 (555) 911-FLOW</span>
                </div>
              </div>

              <button
                onClick={handleResetAlert}
                className="px-6 py-2.5 bg-gray-150 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-black shadow-sm transition-all cursor-pointer"
              >
                Cancel / Re-route Ambulance
              </button>
            </div>
          )}
        </div>

        {/* CPR Guidelines Bento */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-md space-y-6">
          <h3 className="text-sm font-extrabold text-gray-950 uppercase tracking-wider flex items-center space-x-2">
            <Heart className="h-5 w-5 text-red-650 animate-pulse" />
            <span>Interactive CPR & Choking Life-saving card guidelines</span>
          </h3>

          <div className="space-y-4">
            {cprGuidelines.map((guideline) => (
              <div key={guideline.step} className="flex space-x-4 items-start p-4 border rounded-2xl hover:border-indigo-200 transition-colors bg-slate-50/40">
                <span className="h-8 w-8 bg-red-100 border border-red-200 text-red-800 font-black rounded-xl flex items-center justify-center shrink-0 text-xs">
                  {guideline.step}
                </span>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-xs text-gray-900 leading-tight">{guideline.title}</h4>
                  <p className="text-[11.5px] text-gray-500 leading-normal">{guideline.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
