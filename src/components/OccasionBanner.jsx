import React, { useState } from 'react';
import { BellRing, Sparkles } from 'lucide-react';
import { getOccasionsForDate } from '../data/christianOccasions';
import { broadcastOccasionToAll } from '../lib/autoReminders';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';

export function OccasionBanner() {
  const { perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [sending, setSending] = useState(false);

  const occasions = getOccasionsForDate(new Date());
  if (!occasions.length) return null;

  const occ = occasions[0];

  const handleBroadcast = async () => {
    setSending(true);
    try {
      const count = await broadcastOccasionToAll({ occasion: occ, publicMembers });
      toast(
        lang === 'ar'
          ? `تم إرسال تهنئة "${occ.titleAr}" لـ ${count} عضو بنجاح! 🎉`
          : `Sent greeting to ${count} members!`,
        'success'
      );
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الإرسال: ${err?.message || ''}` : 'Broadcast failed', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="card"
      style={{
        background: occ.gradient,
        color: '#fff',
        border: 'none',
        boxShadow: 'var(--shadow-md)'
      }}
    >
      <div className="row-between" style={{ gap: 14, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="row" style={{ gap: 8, marginBottom: 6 }}>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.22)', color: '#fff' }}>
              <Sparkles size={13} />
              {lang === 'ar' ? 'مناسبة اليوم' : "Today's Occasion"}
            </span>
          </div>
          <h3 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 900 }}>
            {occ.emoji} {lang === 'ar' ? occ.titleAr : occ.titleEn}
          </h3>
          <p style={{ margin: '0 0 6px', fontSize: '0.95rem', opacity: 0.96, lineHeight: 1.65 }}>
            {lang === 'ar' ? occ.messageAr : occ.messageEn}
          </p>
          {occ.verseAr && (
            <div style={{ fontSize: '0.82rem', opacity: 0.9, fontWeight: 700 }}>
              {occ.verseAr}
            </div>
          )}
        </div>

        {(perms.isSuperAdmin || perms.isGeneralAdmin) && (
          <button
            type="button"
            disabled={sending}
            onClick={handleBroadcast}
            className="btn btn-sm"
            style={{
              background: 'rgba(255,255,255,0.2)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.4)'
            }}
          >
            <BellRing size={15} />
            {sending
              ? (lang === 'ar' ? 'جارٍ الإرسال...' : 'Sending...')
              : (lang === 'ar' ? 'إرسال إشعار التهنئة للجميع' : 'Notify All Members')}
          </button>
        )}
      </div>
    </div>
  );
}
