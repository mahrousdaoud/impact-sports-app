import React, { useEffect, useRef } from 'react';
import { Download, Award, X } from 'lucide-react';
import { LOGO_URL, getTeamName } from '../lib/constants';
import { useThemeLang } from '../context/ThemeLangContext';

export function CertificateModal({ member, points = 0, onClose }) {
  const canvasRef = useRef(null);
  const { lang } = useThemeLang();

  useEffect(() => {
    if (!member || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = 1200;
    const H = 850;
    canvas.width = W;
    canvas.height = H;

    const draw = (logoImg) => {
      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#FDFBFF');
      bg.addColorStop(0.5, '#F4EEFF');
      bg.addColorStop(1, '#E9F7FF');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Ornate border
      ctx.strokeStyle = '#4C1D95';
      ctx.lineWidth = 14;
      ctx.strokeRect(32, 32, W - 64, H - 64);
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 4;
      ctx.strokeRect(52, 52, W - 104, H - 104);

      // Corner accent triangles
      ctx.fillStyle = '#F97316';
      ctx.beginPath(); ctx.moveTo(32, 32); ctx.lineTo(130, 32); ctx.lineTo(32, 130); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W - 32, H - 32); ctx.lineTo(W - 130, H - 32); ctx.lineTo(W - 32, H - 130); ctx.closePath(); ctx.fill();

      // Logo
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(W / 2 - 70, 82, 140, 140, 24);
        ctx.clip();
        ctx.drawImage(logoImg, W / 2 - 70, 82, 140, 140);
        ctx.restore();
        ctx.strokeStyle = '#4C1D95';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(W / 2 - 70, 82, 140, 140, 24);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#3B1578';
      ctx.font = 'bold 48px Cairo, Arial, sans-serif';
      ctx.fillText('شهادة شكر وتقدير', W / 2, 290);

      ctx.fillStyle = '#0284C7';
      ctx.font = 'bold 24px Plus Jakarta Sans, Arial, sans-serif';
      ctx.fillText('IMPACT YOUTH SPORTS SCHOOL — CERTIFICATE OF APPRECIATION', W / 2, 332);

      ctx.fillStyle = '#4B3E69';
      ctx.font = '600 26px Cairo, Arial, sans-serif';
      ctx.fillText('تتشرف مدرسة IMPACT للخدمة بالرياضة بمصر بتقديم هذه الشهادة إلى:', W / 2, 400);

      ctx.fillStyle = '#2E1065';
      ctx.font = 'bold 62px Cairo, Arial, sans-serif';
      ctx.fillText(member.name || 'عضو مميز', W / 2, 488);

      // Underline
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 230, 512);
      ctx.lineTo(W / 2 + 230, 512);
      ctx.stroke();

      ctx.fillStyle = '#3B1578';
      ctx.font = 'bold 30px Cairo, Arial, sans-serif';
      ctx.fillText(
        `${getTeamName(member.team, 'ar')}   •   إجمالي النقاط: ${points} نقطة`,
        W / 2,
        568
      );

      ctx.fillStyle = '#5C5275';
      ctx.font = '600 24px Cairo, Arial, sans-serif';
      ctx.fillText('تقديراً لالتزامه وروحه الرياضية العالية ومشاركته الفعّالة في الخدمة والفريق.', W / 2, 628);

      // Footer signatures
      const todayStr = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
      ctx.fillStyle = '#3B1578';
      ctx.font = 'bold 22px Cairo, Arial, sans-serif';
      ctx.fillText(`التاريخ: ${todayStr}`, 260, 735);
      ctx.fillText('إدارة مدرسة IMPACT', W - 260, 735);
      ctx.fillStyle = '#81769A';
      ctx.font = '600 18px Plus Jakarta Sans, Arial, sans-serif';
      ctx.fillText(`Code: ${member.shortCode || 'IMPACT'}`, 260, 766);
      ctx.fillText('Egypt Sports Coalition', W - 260, 766);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => draw(img);
    img.onerror = () => draw(null);
    img.src = LOGO_URL;
  }, [member, points]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `IMPACT-Certificate-${(member?.name || 'member').replace(/\s+/g, '-')}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 className="card-title">
            <Award size={20} color="var(--brand-orange)" />
            {lang === 'ar' ? 'شهادة شكر وتقدير جاهزة (PNG)' : 'Certificate of Appreciation (PNG)'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 16 }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
          <button className="btn btn-primary" onClick={handleDownload}>
            <Download size={16} />
            {lang === 'ar' ? 'تحميل الشهادة PNG' : 'Download PNG'}
          </button>
        </div>
      </div>
    </div>
  );
}
