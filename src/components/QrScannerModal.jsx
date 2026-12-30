import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X } from 'lucide-react';
import { useThemeLang } from '../context/ThemeLangContext';

export function QrScannerModal({ onScan, onClose }) {
  const { lang } = useThemeLang();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream = null;
    let rafId = null;
    let stopped = false;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const tick = () => {
          if (stopped) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code && code.data) {
              onScan(code.data.trim());
              return;
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setError(
          lang === 'ar'
            ? 'تعذر فتح الكاميرا — تأكد من منح الصلاحية أو استخدم الكود القصير.'
            : 'Camera access denied — use short code instead.'
        );
      }
    };

    start();

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [lang, onScan]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 className="card-title"><Camera size={18} /> {lang === 'ar' ? 'ماسح QR بالكاميرا' : 'QR Camera Scanner'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        {error ? (
          <div className="badge badge-danger" style={{ padding: 14, width: '100%', justifyContent: 'center' }}>
            {error}
          </div>
        ) : (
          <div style={{ borderRadius: 16, overflow: 'hidden', background: '#000', position: 'relative' }}>
            <video ref={videoRef} playsInline muted style={{ width: '100%', display: 'block' }} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>
        )}
        <p className="text-xs soft" style={{ textAlign: 'center', marginTop: 10 }}>
          {lang === 'ar' ? 'وجّه الكاميرا نحو كود QR في بطاقة العضوية' : 'Point the camera at the member QR card'}
        </p>
      </div>
    </div>
  );
}
