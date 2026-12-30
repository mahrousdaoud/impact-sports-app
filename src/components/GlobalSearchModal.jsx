import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Calendar, BookOpen, Dumbbell, FileText, Music, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { getTeamName } from '../lib/constants';

export function GlobalSearchModal({ onClose }) {
  const { db, perms } = useAuth();
  const { lang } = useThemeLang();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list = [];

    (db.meetings || []).forEach((m) => {
      if (`${m.title} ${m.locationName} ${m.notes}`.toLowerCase().includes(q)) {
        list.push({ type: 'meeting', id: m.id, title: m.title, sub: `${m.date} • ${m.locationName}`, link: '/meetings', icon: Calendar });
      }
    });
    (db.devotionals || []).forEach((d) => {
      if (`${d.title} ${d.verse} ${d.body}`.toLowerCase().includes(q)) {
        list.push({ type: 'devotional', id: d.id, title: d.title, sub: d.verse, link: `/devotionals?id=${d.id}`, icon: BookOpen });
      }
    });
    (db.drills || []).forEach((dr) => {
      if (`${dr.title} ${dr.objective} ${dr.spiritualLesson}`.toLowerCase().includes(q)) {
        list.push({ type: 'drill', id: dr.id, title: dr.title, sub: dr.duration, link: '/drills', icon: Dumbbell });
      }
    });
    (db.reports || []).forEach((r) => {
      if (`${r.title} ${r.summary}`.toLowerCase().includes(q)) {
        list.push({ type: 'report', id: r.id, title: r.title, sub: r.summary, link: '/reports', icon: FileText });
      }
    });
    (db.mediaLibrary || []).forEach((ml) => {
      if (`${ml.title} ${ml.category} ${ml.lyrics}`.toLowerCase().includes(q)) {
        list.push({ type: 'media', id: ml.id, title: ml.title, sub: ml.category, link: '/media', icon: Music });
      }
    });

    if (perms.hasAnyAdminAccess) {
      (db.users || []).forEach((u) => {
        if (perms.isGeneralAdmin || perms.canManageTeam(u.team)) {
          if (`${u.name} ${u.phone} ${u.shortCode} ${u.area}`.toLowerCase().includes(q)) {
            list.push({ type: 'member', id: u.id, title: u.name, sub: `${getTeamName(u.team, lang)} • ${u.shortCode}`, link: `/admin?tab=students&q=${encodeURIComponent(u.name)}`, icon: Users });
          }
        }
      });
    }
    return list.slice(0, 24);
  }, [query, db, perms, lang]);

  const go = (link) => {
    navigate(link);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ alignSelf: 'flex-start', marginTop: '6vh' }}>
        <div className="row" style={{ marginBottom: 12 }}>
          <Search size={20} color="var(--brand-primary-soft)" />
          <input
            autoFocus
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'ابحث في اللقاءات، التأملات، الألعاب، التقارير، الترانيم...'
                : 'Search meetings, devotionals, drills, reports, hymns...'
            }
          />
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {!query.trim() ? (
          <div className="empty-state text-sm">
            {lang === 'ar'
              ? 'اكتب كلمة للبحث السريع داخل كل أقسام IMPACT'
              : 'Type a keyword to search across all IMPACT sections'}
          </div>
        ) : results.length === 0 ? (
          <div className="empty-state text-sm">
            {lang === 'ar' ? 'لا توجد نتائج مطابقة' : 'No matching results'}
          </div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {results.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={`${r.type}-${r.id}`}
                  type="button"
                  onClick={() => go(r.link)}
                  className="row"
                  style={{
                    width: '100%',
                    textAlign: 'start',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-subtle)',
                    cursor: 'pointer'
                  }}
                >
                  <Icon size={18} color="var(--brand-primary-soft)" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="fw-bold text-sm">{r.title}</div>
                    <div className="text-xs soft" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
