'use client';

import { CheckCircle2, MapPin, Clock, Camera } from 'lucide-react';

// Mapbox token – must be set in .env as NEXT_PUBLIC_MAPBOX_TOKEN
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export default function ResolutionProof({ proof, issue }) {
  if (!proof || !proof.mediaUrl) return null;

  const coords = issue?.location?.coordinates;
  const lat = coords ? coords[1] : null;
  const lng = coords ? coords[0] : null;

  return (
    <div>
      <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">Resolution Proof</p>
      <div className="border border-brand-emerald/20 rounded-xl overflow-hidden bg-brand-emerald/[0.02]">
        {/* Side-by-Side Before & After Photographs */}
        <div className="p-3 bg-white border-b border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* BEFORE: Original Citizen Report */}
            {issue?.mediaUrl && (
              <div className="relative rounded-xl overflow-hidden border border-amber-200/80 bg-slate-900 group">
                <div className="relative h-48 w-full">
                  <img
                    src={issue.mediaUrl}
                    alt="Before Resolution"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                  <div className="absolute top-2.5 left-2.5 bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-md flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    Before Incident
                  </div>
                  <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                    <p className="text-[10px] font-bold text-white/80 uppercase tracking-wider">Reported Evidence</p>
                    <p className="text-xs font-semibold text-white truncate">{issue.category || 'Road Damage'}</p>
                  </div>
                </div>
              </div>
            )}

            {/* AFTER: Municipality Resolution Proof */}
            <div className={`relative rounded-xl overflow-hidden border border-emerald-300 bg-slate-900 group ${!issue?.mediaUrl ? 'md:col-span-2' : ''}`}>
              <div className="relative h-48 w-full">
                <img
                  src={proof.mediaUrl}
                  alt="After Resolution"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                <div className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-md flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-white" />
                  After Resolution
                </div>
                <div className="absolute top-2.5 right-2.5 bg-white/90 backdrop-blur-sm rounded-full p-1.5 shadow-sm">
                  <Camera className="w-3.5 h-3.5 text-brand-navy" />
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-black text-white uppercase tracking-wider">Verified Repair</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata */}
        <div className="p-4 grid grid-cols-2 gap-3">
          {proof.timestamp && (
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-brand-emerald" />
              <div>
                <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest">Completed</p>
                <p className="text-xs font-bold text-brand-navy">{new Date(proof.timestamp).toLocaleString()}</p>
              </div>
            </div>
          )}
          {lat && lng && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-gold" />
              <div>
                <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest">GPS</p>
                <p className="text-xs font-bold text-brand-navy">{lat.toFixed(4)}, {lng.toFixed(4)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Comments */}
        {proof.comments && (
          <div className="px-4 pb-4">
            <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest mb-1">Authority Notes</p>
            <p className="text-xs text-brand-slate bg-slate-50 p-3 rounded-lg">{proof.comments}</p>
          </div>
        )}

        {/* Mini Map */}
        {lat && lng && (
          <div className="px-4 pb-4">
            <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest mb-1">Location</p>
            <div className="h-32 rounded-lg overflow-hidden border border-slate-100">
              <img
                src={`https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+059669(${lng},${lat})/${lng},${lat},14,0/400x150@2x?access_token=${MAPBOX_TOKEN}`}
                alt="Location map"
                className="w-full h-full object-cover bg-slate-100"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
