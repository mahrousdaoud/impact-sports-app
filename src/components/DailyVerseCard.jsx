import React from 'react';
import { Flame, BookOpen } from 'lucide-react';
import { getTodayVerse } from '../data/dailyVerses';
import { useThemeLang } from '../context/ThemeLangContext';
import { useAuth } from '../context/AuthContext';
import { store } from '../lib/store';

export function DailyVerseCard() {
  const { lang } = useThemeLang();
  const { currentUser } = useAuth();
  const verse = getTodayVerse();
  const streak = currentUser ? store.getKhalwaStreak(currentUser.id) : 0;

  return (
    <div className="hero-banner">
      <div className="row-between" style={{ alignItems: 'flex-start', gap: 14, position: 'relative', zIndex: 1 }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <span
              className="badge"
              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', backdropFilter: 'blur(6px)' }}
            >
              <BookOpen size={13} />
              {lang === 'ar' ? 'آية اليوم' : 'Verse of the Day'}
            </span>
          </div>
          <p style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 800, lineHeight: 1.65 }}>
            «{lang === 'ar' ? verse.textAr : verse.textEn}»
          </p>
          <div style={{ fontSize: '0.88rem', opacity: 0.9, fontWeight: 700 }}>
            — {lang === 'ar' ? verse.refAr : verse.refEn}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.16)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.28)',
            borderRadius: 18,
            padding: '12px 18px',
            textAlign: 'center',
            minWidth: 118
          }}
        >
          <Flame size={24} color="#FDBA74" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '1.65rem', fontWeight: 900, lineHeight: 1 }}>{streak}</div>
          <div style={{ fontSize: '0.75rem', opacity: 0.92, fontWeight: 700 }}>
            {lang === 'ar' ? 'يوم خلوة متتالي' : 'Day Streak'}
          </div>
        </div>
      </div>
    </div>
  );
}
