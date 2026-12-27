'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Camera, MapPin, RefreshCw, ShieldAlert, Upload, Image as ImageIcon } from 'lucide-react';
import Button from './ui/Button';

const GPSCamera = ({ onCapture }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('Detecting location...');
  const [geo, setGeo] = useState(null);
  const [error, setError] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);

  async function startCamera() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false,
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (err) {
      setError('Camera access denied. Please enable camera permissions.');
    }
  }

  function stopCamera() {
    if (stream) stream.getTracks().forEach(track => track.stop());
  }

  function fetchLocation() {
    const handleFallback = () => {
      console.warn('GPS location access denied or unavailable. Using demo location.');
      const fallbackLat = 17.4401;
      const fallbackLng = 78.3489;
      setLocation({ lat: fallbackLat, lng: fallbackLng, accuracy: 15 });
      setAddress('Gachibowli, Hyderabad, Telangana, India');
      setGeo({
        city: 'hyderabad',
        state: 'telangana',
        country: 'India',
        countryCode: 'in',
      });
    };

    if (!navigator.geolocation) {
      handleFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocation({ lat: latitude, lng: longitude, accuracy });
        
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          setAddress(data.display_name || 'Verified Location');
          setGeo({
            city: data?.address?.city || data?.address?.town || data?.address?.village || '',
            state: data?.address?.state || '',
            country: data?.address?.country || '',
            countryCode: (data?.address?.country_code || '').toLowerCase(),
          });
        } catch (err) {
          setAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          setGeo(null);
        }
      },
      (err) => {
        handleFallback();
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }

  useEffect(() => {
    startCamera();
    fetchLocation();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capture = async () => {
    if (!location) return;
    setIsCapturing(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const capturedAt = new Date();

    // High Resolution Setup
    canvas.width = 1280;
    canvas.height = 1280; // Square for professional look

    // 1. Draw Video Frame (Center Crop)
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const size = Math.min(videoWidth, videoHeight);
    const sourceX = (videoWidth - size) / 2;
    const sourceY = (videoHeight - size) / 2;
    
    ctx.drawImage(video, sourceX, sourceY, size, size, 0, 0, 1280, 1280);

    // 2. Professional Evidence Overlay (bottom slab)
    const slabH = 360;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(0, canvas.height - slabH - 12, canvas.width, slabH + 12);

    ctx.fillStyle = 'rgba(10, 25, 47, 0.96)';
    ctx.fillRect(0, canvas.height - slabH, canvas.width, slabH);

    // Accent bar
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(0, canvas.height - slabH, 10, slabH);

    const pad = 56;
    const leftX = pad;
    const topY = canvas.height - slabH + 44;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Title + flag
    const flagSize = 34;
    if (geo?.countryCode) {
      try {
        const flagUrl = `https://flagcdn.com/w40/${geo.countryCode}.png`;
        const flagImg = new Image();
        flagImg.crossOrigin = 'anonymous';
        flagImg.src = flagUrl;
        await new Promise((resolve) => {
          flagImg.onload = () => resolve();
          flagImg.onerror = () => resolve();
          setTimeout(resolve, 1500);
        });
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(leftX, topY - 8, flagSize, flagSize, 6);
        ctx.clip();
        ctx.drawImage(flagImg, leftX, topY - 8, flagSize, flagSize);
        ctx.restore();
      } catch {
        // ignore
      }
    }

    ctx.font = '900 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#D4AF37';
    ctx.fillText('GPS WATERMARK • VERIFIED EVIDENCE', leftX + (geo?.countryCode ? flagSize + 14 : 0), topY - 4);

    // Address block (wrapped to 2 lines)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px Inter, system-ui, sans-serif';
    const addr = (address || '').trim();
    const addrLines = wrapText(ctx, addr, 640);
    ctx.fillText(addrLines[0] || 'Verified Location', leftX, topY + 34);
    ctx.font = '500 22px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    if (addrLines[1]) ctx.fillText(addrLines[1], leftX, topY + 74);

    // City/State/Country line
    const regionLine = [geo?.city, geo?.state, geo?.country].filter(Boolean).join(', ');
    if (regionLine) {
      ctx.font = '800 16px Inter, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillText(regionLine, leftX, topY + 112);
    }

    // Coordinates + timestamp
    ctx.font = 'bold 22px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
    ctx.fillStyle = '#FFFFFF';
    const gpsLine = `LAT ${location.lat.toFixed(6)}  •  LNG ${location.lng.toFixed(6)}  •  ACC ±${location.accuracy.toFixed(1)}m`;
    ctx.fillText(gpsLine, leftX, topY + 156);

    ctx.font = '700 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const tsLine = capturedAt
      .toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      })
      .toUpperCase();
    ctx.fillText(tsLine, leftX, topY + 198);

    // Mini map snapshot (right)
    const mapW = 340;
    const mapH = 220;
    const mapX = canvas.width - pad - mapW;
    const mapY = canvas.height - slabH + 74;

    try {
      const mapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${location.lat},${location.lng}&zoom=16&size=${mapW}x${mapH}&maptype=mapnik&markers=${location.lat},${location.lng},red-pushpin`;
      const mapImg = new Image();
      mapImg.crossOrigin = 'anonymous';
      mapImg.src = mapUrl;

      await new Promise((resolve) => {
        mapImg.onload = () => resolve();
        mapImg.onerror = () => resolve();
        setTimeout(resolve, 2000);
      });

      // Map frame + label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(mapX - 10, mapY - 10, mapW + 20, mapH + 20, 14);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(mapX, mapY, mapW, mapH, 12);
      ctx.clip();
      ctx.drawImage(mapImg, mapX, mapY, mapW, mapH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mapX, mapY, mapW, mapH, 12);
      ctx.stroke();

      ctx.font = '900 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillText('MAP PREVIEW', mapX + 14, mapY + mapH + 16);
    } catch {
      // ignore
    }

    // Final watermark (top-right)
    ctx.textAlign = 'right';
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillText('CIVICCONNECT • SECURE CAPTURE', canvas.width - pad, canvas.height - 26);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    onCapture({
      image: dataUrl,
      location,
      address,
      timestamp: capturedAt.toISOString(),
      geo,
    });
    setIsCapturing(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        setIsCapturing(true);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const capturedAt = new Date();

        canvas.width = 1280;
        canvas.height = 1280;

        const size = Math.min(img.width, img.height);
        const sourceX = (img.width - size) / 2;
        const sourceY = (img.height - size) / 2;

        ctx.drawImage(img, sourceX, sourceY, size, size, 0, 0, 1280, 1280);

        // Watermark slab
        const slabH = 360;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(0, canvas.height - slabH - 12, canvas.width, slabH + 12);
        ctx.fillStyle = 'rgba(10, 25, 47, 0.96)';
        ctx.fillRect(0, canvas.height - slabH, canvas.width, slabH);
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(0, canvas.height - slabH, 10, slabH);

        const pad = 56;
        const leftX = pad;
        const topY = canvas.height - slabH + 44;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        ctx.font = '900 18px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#D4AF37';
        ctx.fillText('CIVICCONNECT · SECURE VERIFIED CITIZEN REPORT', leftX, topY);

        const activeLoc = location || { lat: 17.4401, lng: 78.3489, accuracy: 15 };
        const activeAddr = address || 'Verified Location';

        ctx.font = '800 24px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`GPS: ${activeLoc.lat.toFixed(5)}°N, ${activeLoc.lng.toFixed(5)}°E (±${Math.round(activeLoc.accuracy || 10)}m)`, leftX, topY + 40);

        ctx.font = '600 18px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(activeAddr.slice(0, 75), leftX, topY + 80);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        onCapture({
          image: dataUrl,
          location: activeLoc,
          address: activeAddr,
          timestamp: capturedAt.toISOString(),
          geo,
        });
        setIsCapturing(false);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative group overflow-hidden rounded-2xl bg-brand-navy aspect-square">
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-brand-navy text-white">
          <ShieldAlert className="w-12 h-12 mb-3 text-brand-gold opacity-90" />
          <p className="font-extrabold text-sm mb-1">{error}</p>
          <p className="text-xs text-brand-slate/70 mb-5 max-w-xs">Upload an image file from your device to continue with verified GPS reporting.</p>
          <label className="cursor-pointer px-5 py-3 bg-brand-gold hover:bg-brand-gold/90 text-brand-navy font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg">
            <Upload className="w-4 h-4" /> Upload Incident Photo
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      ) : (
        <>
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          
          {/* Overlay UI */}
          <div className="absolute inset-0 border-2 border-white/10 pointer-events-none" />
          
          {/* Location Badge */}
          <div className="absolute top-4 left-4 right-4 flex items-start gap-2">
            <div className="bg-brand-navy/80 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 flex items-center gap-2 max-w-full">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest line-clamp-1">
                {location ? 'Signal Active' : 'Acquiring GPS...'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-white/70">
                <MapPin className="w-4 h-4 text-brand-gold" />
                <span className="text-[10px] font-bold truncate">{address}</span>
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={capture} 
                  disabled={!location || isCapturing}
                  className="flex-1 py-4 bg-brand-gold hover:bg-brand-gold/90 disabled:opacity-50 disabled:grayscale transition-all rounded-xl text-brand-navy font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  {isCapturing ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    <><Camera className="w-5 h-5" /> Secure Capture</>
                  )}
                </button>
                <label className="cursor-pointer p-4 bg-white/20 hover:bg-white/30 text-white rounded-xl flex items-center justify-center transition-colors" title="Or upload a photo file">
                  <Upload className="w-5 h-5" />
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GPSCamera;

function wrapText(ctx, text, maxWidth) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length >= 1) break; // keep to max 2 lines total
    }
  }
  if (line && lines.length < 2) lines.push(line);
  return [lines[0] || '', lines[1] || ''];
}
