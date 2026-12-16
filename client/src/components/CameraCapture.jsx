import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import { compressImage } from '../lib/businessForm.js';

export default function CameraCapture({ label, value, onChange, initialFacing = 'environment' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facing, setFacing] = useState(initialFacing);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (value) { streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null; return undefined; }
    setBusy(true);
    setError('');
    const request = navigator.mediaDevices?.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    if (!request) { setBusy(false); setError('Browser tidak menyediakan akses kamera. Buka halaman melalui HTTPS atau browser yang mendukung kamera.'); return undefined; }
    request.then(stream => {
        if (!active) { stream.getTracks().forEach(track => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play().catch(() => {}); }
        setBusy(false);
      })
      .catch(() => { if (active) { setBusy(false); setError('Kamera tidak dapat dibuka. Izinkan akses kamera dan pastikan halaman menggunakan HTTPS.'); } });
    return () => { active = false; streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null; };
  }, [facing, value]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (blob) {
      onChange(await compressImage(blob));
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  if (value) return <div className="space-y-3">
    <div className="relative overflow-hidden rounded-2xl border border-blue-200 bg-blue-50">
      <img src={value} alt={label} className="w-full max-h-80 object-contain" />
      <span className="absolute top-2 left-2 rounded-lg bg-navy-800/90 px-2.5 py-1 text-[10px] font-bold text-white">Foto siap dikirim untuk pemeriksaan admin</span>
    </div>
    <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2.5 text-xs font-bold text-navy-700"><RefreshCw size={14}/> Ambil ulang foto</button>
  </div>;

  return <div className="space-y-3">
    <div className="relative overflow-hidden rounded-2xl bg-navy-900 aspect-[4/3]">
      <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
      {busy && <div className="absolute inset-0 flex items-center justify-center text-white"><Loader2 className="animate-spin" /> <span className="ml-2 text-sm">Membuka kamera…</span></div>}
      {error && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center text-white"><AlertCircle size={28}/><p className="text-xs">{error}</p><button type="button" onClick={() => setFacing(v => v === 'environment' ? 'user' : 'environment')} className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-navy-800">Coba kamera lain</button></div>}
      {!error && <span className="absolute left-3 top-3 rounded-lg bg-black/50 px-2.5 py-1 text-[10px] font-bold text-white">{facing === 'environment' ? 'Kamera belakang' : 'Kamera depan'}</span>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy || Boolean(error)} onClick={capture} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy-800 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Camera size={16}/> Ambil foto</button>
      <button type="button" disabled={busy} onClick={() => setFacing(v => v === 'environment' ? 'user' : 'environment')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-xs font-bold text-navy-700"><RotateCcw size={15}/> Ganti kamera</button>
    </div>
  </div>;
}
