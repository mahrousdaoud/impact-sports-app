import React, { useState } from 'react';
import { REACTION_EMOJIS, getTeamName } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { Avatar } from './Avatar';
import { Users, X } from 'lucide-react';

export function ReactionBar({ reactions = {}, onToggle, compact = false }) {
  const { currentUser, publicMembers } = useAuth();
  const { lang } = useThemeLang();
  const [showList, setShowList] = useState(false);

  const memberMap = Object.fromEntries(publicMembers.map((m) => [m.id, m]));
  const totalCount = Object.values(reactions || {}).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );

  const allReactors = [];
  Object.entries(reactions || {}).forEach(([emoji, ids]) => {
    (ids || []).forEach((uid) => {
      allReactors.push({ emoji, uid, member: memberMap[uid] });
    });
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row" style={{ gap: 6 }}>
        {REACTION_EMOJIS.slice(0, compact ? 4 : 6).map((emoji) => {
          const ids = Array.isArray(reactions?.[emoji]) ? reactions[emoji] : [];
          const active = currentUser && ids.includes(currentUser.id);
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => onToggle(emoji)}
              className="btn btn-sm"
              style={{
                padding: compact ? '3px 8px' : '4px 10px',
                borderRadius: 999,
                background: active ? 'rgba(91,33,182,0.18)' : 'var(--bg-subtle)',
                border: active ? '1px solid var(--brand-primary-soft)' : '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: compact ? '0.78rem' : '0.84rem'
              }}
            >
              <span>{emoji}</span>
              {ids.length > 0 && <span className="fw-bold">{ids.length}</span>}
            </button>
          );
        })}

        {totalCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowList(true)}
            style={{ borderRadius: 999, fontSize: '0.76rem' }}
          >
            <Users size={13} />
            {totalCount} {lang === 'ar' ? 'متفاعل' : 'reacted'}
          </button>
        )}
      </div>

      {showList && (
        <div className="modal-backdrop" onClick={() => setShowList(false)}>
          <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <Users size={18} />
                {lang === 'ar' ? `المتفاعلون (${totalCount})` : `Reactions (${totalCount})`}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowList(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {allReactors.map((r, i) => (
                <div
                  key={`${r.uid}-${r.emoji}-${i}`}
                  className="row-between"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 12,
                    background: 'var(--bg-subtle)'
                  }}
                >
                  <div className="row" style={{ gap: 10 }}>
                    <Avatar name={r.member?.name || '?'} src={r.member?.photo} size={34} />
                    <div>
                      <div className="fw-bold text-sm">{r.member?.name || (lang === 'ar' ? 'عضو' : 'Member')}</div>
                      <div className="text-xs soft">{r.member ? getTeamName(r.member.team, lang) : ''}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: '1.2rem' }}>{r.emoji}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
