import React, { useState } from 'react';
import { REACTION_EMOJIS, getTeamName } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { Avatar } from './Avatar';
import { Users, SmilePlus, X } from 'lucide-react';

const EXTRA_EMOJIS = [
  '❤️', '🙏', '🔥', '👏', '😂', '💪',
  '😍', '🥳', '🥹', '🙌', '✨', '🌟',
  '💯', '👍', '🤝', '✝️', '🕊️', '📖',
  '⚽', '🏆', '🎉', '💐', '🌸', '☀️',
  '💜', '💙', '💚', '🧡', '🤍', '👑',
  '😊', '😇', '🤗', '😭', '🤩', '🫶'
];

export function ReactionBar({ reactions = {}, onToggle, compact = false, light = false }) {
  const { currentUser, publicMembers } = useAuth();
  const { lang } = useThemeLang();
  const [showList, setShowList] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [customEmoji, setCustomEmoji] = useState('');

  const memberMap = Object.fromEntries((publicMembers || []).map((m) => [m.id, m]));

  // Show default quick emojis + ANY custom emoji that already has >= 1 reaction
  const defaultSet = REACTION_EMOJIS.slice(0, compact ? 4 : 6);
  const customWithCounts = Object.keys(reactions || {}).filter(
    (e) => !defaultSet.includes(e) && Array.isArray(reactions[e]) && reactions[e].length > 0
  );
  const visibleEmojis = [...defaultSet, ...customWithCounts];

  const totalCount = Object.values(reactions || {}).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );

  // Group reactors per person so multi-reactions show clearly together
  const groupedReactors = [];
  const byUser = new Map();
  Object.entries(reactions || {}).forEach(([emoji, ids]) => {
    (ids || []).forEach((uid) => {
      if (!byUser.has(uid)) {
        const rec = { uid, member: memberMap[uid], emojis: [] };
        byUser.set(uid, rec);
        groupedReactors.push(rec);
      }
      byUser.get(uid).emojis.push(emoji);
    });
  });

  const pickEmoji = (emoji) => {
    const clean = (emoji || '').trim();
    if (!clean) return;
    onToggle(clean);
    setCustomEmoji('');
    setShowPicker(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, position: 'relative' }}>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        {visibleEmojis.map((emoji) => {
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
                background: light
                  ? (active ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.16)')
                  : (active ? 'rgba(91,33,182,0.18)' : 'var(--bg-subtle)'),
                border: light
                  ? (active ? '1.5px solid #fff' : '1px solid rgba(255,255,255,0.3)')
                  : (active ? '1.5px solid var(--brand-primary-soft)' : '1px solid var(--border)'),
                color: light ? '#fff' : 'var(--text)',
                fontSize: compact ? '0.78rem' : '0.84rem'
              }}
            >
              <span>{emoji}</span>
              {ids.length > 0 && <span className="fw-bold">{ids.length}</span>}
            </button>
          );
        })}

        {/* Free Emoji Picker Button (ANY emoji + multiple reactions!) */}
        <button
          type="button"
          onClick={() => setShowPicker((v) => !v)}
          className="btn btn-sm"
          title={lang === 'ar' ? 'أضف أي رياكت أو إيموجي' : 'Add any emoji reaction'}
          style={{
            padding: compact ? '3px 8px' : '4px 9px',
            borderRadius: 999,
            background: light ? 'rgba(255,255,255,0.16)' : 'var(--bg-subtle)',
            border: light ? '1px dashed rgba(255,255,255,0.5)' : '1px dashed var(--border-strong)',
            color: light ? '#fff' : 'var(--text-muted)'
          }}
        >
          <SmilePlus size={14} />
        </button>

        {totalCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowList(true)}
            style={{
              borderRadius: 999,
              fontSize: '0.76rem',
              color: light ? '#fff' : 'var(--text-muted)',
              background: light ? 'rgba(255,255,255,0.12)' : undefined
            }}
          >
            <Users size={13} />
            {groupedReactors.length} {lang === 'ar' ? 'متفاعل' : 'reacted'} ({totalCount})
          </button>
        )}
      </div>

      {/* Rich Emoji Picker Modal */}
      {showPicker && (
        <div className="modal-backdrop" onClick={() => setShowPicker(false)}>
          <div className="modal-panel" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h3 className="card-title">
                <SmilePlus size={18} />
                {lang === 'ar' ? 'اختر أي رياكت (تقدر تختار أكتر من واحد)' : 'Pick any emoji (multiple allowed)'}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowPicker(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, marginBottom: 12 }}>
              {EXTRA_EMOJIS.map((em) => {
                const active = currentUser && (reactions?.[em] || []).includes(currentUser.id);
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => pickEmoji(em)}
                    style={{
                      fontSize: '1.35rem',
                      padding: '8px 0',
                      borderRadius: 12,
                      cursor: 'pointer',
                      border: active ? '2px solid var(--brand-primary-soft)' : '1px solid var(--border)',
                      background: active ? 'rgba(91,33,182,0.16)' : 'var(--bg-subtle)'
                    }}
                  >
                    {em}
                  </button>
                );
              })}
            </div>

            <form
              className="row"
              style={{ flexWrap: 'nowrap', gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                pickEmoji(customEmoji);
              }}
            >
              <input
                className="input"
                value={customEmoji}
                onChange={(e) => setCustomEmoji(e.target.value)}
                placeholder={lang === 'ar' ? 'أو اكتب أي إيموجي من الكيبورد...' : 'Or type any emoji...'}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                {lang === 'ar' ? 'تفاعل' : 'React'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Real Reactors List Modal */}
      {showList && (
        <div className="modal-backdrop" onClick={() => setShowList(false)}>
          <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <Users size={18} />
                {lang === 'ar' ? `المتفاعلون (${groupedReactors.length})` : `Reactors (${groupedReactors.length})`}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowList(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {groupedReactors.map((r) => (
                <div
                  key={r.uid}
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
                  <div className="row" style={{ gap: 4, fontSize: '1.2rem' }}>
                    {r.emojis.map((em) => (
                      <span key={em}>{em}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
