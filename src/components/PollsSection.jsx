import React, { useState } from 'react';
import { BarChart3, Plus, Lock, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { TEAMS, getTeamName } from '../lib/constants';

export function PollsSection({ teamFilter = 'all' }) {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [showCreate, setShowCreate] = useState(false);
  const [question, setQuestion] = useState('');
  const [targetTeam, setTargetTeam] = useState('all');
  const [options, setOptions] = useState(['', '']);

  const polls = (db.polls || []).filter(
    (p) => teamFilter === 'all' || p.targetTeam === 'all' || p.targetTeam === teamFilter
  );

  const createPoll = (e) => {
    e.preventDefault();
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || cleanOpts.length < 2) {
      toast(lang === 'ar' ? 'اكتب سؤالاً وخيارين على الأقل' : 'Enter a question and at least 2 options', 'error');
      return;
    }
    const poll = {
      id: store.uid('poll'),
      targetTeam,
      question: question.trim(),
      options: cleanOpts.map((text, idx) => ({ id: `opt-${idx}`, text, votes: [] })),
      closed: false,
      authorId: currentUser.id,
      createdAt: new Date().toISOString()
    };
    store.update((s) => ({ ...s, polls: [poll, ...(s.polls || [])] }));
    setQuestion('');
    setOptions(['', '']);
    setShowCreate(false);
    toast(lang === 'ar' ? 'تم نشر الاستطلاع!' : 'Poll created!', 'success');
  };

  const vote = (pollId, optionId) => {
    store.update((s) => ({
      ...s,
      polls: s.polls.map((p) => {
        if (p.id !== pollId || p.closed) return p;
        return {
          ...p,
          options: p.options.map((o) => {
            const without = (o.votes || []).filter((uid) => uid !== currentUser.id);
            return o.id === optionId ? { ...o, votes: [...without, currentUser.id] } : { ...o, votes: without };
          })
        };
      })
    }));
  };

  const toggleClose = (pollId) => {
    store.update((s) => ({
      ...s,
      polls: s.polls.map((p) => (p.id === pollId ? { ...p, closed: !p.closed } : p))
    }));
  };

  const deletePoll = (pollId) => {
    store.update((s) => ({ ...s, polls: s.polls.filter((p) => p.id !== pollId) }));
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          <BarChart3 size={19} color="var(--brand-cyan)" />
          {lang === 'ar' ? 'استطلاعات الرأي السريعة' : 'Quick Polls'}
        </h3>
        <button className="btn btn-secondary btn-sm" onClick={() => setShowCreate(true)}>
          <Plus size={14} /> {lang === 'ar' ? 'استطلاع جديد' : 'New Poll'}
        </button>
      </div>

      {polls.length === 0 ? (
        <div className="text-sm soft">{lang === 'ar' ? 'لا توجد استطلاعات حالياً' : 'No polls yet'}</div>
      ) : (
        <div className="grid grid-2">
          {polls.map((p) => {
            const totalVotes = p.options.reduce((s, o) => s + (o.votes?.length || 0), 0);
            const canManage = p.authorId === currentUser.id || perms.isGeneralAdmin;
            return (
              <div key={p.id} style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <span className="badge badge-primary">
                    {p.targetTeam === 'all' ? (lang === 'ar' ? 'كل المجموعات' : 'All Groups') : getTeamName(p.targetTeam, lang)}
                  </span>
                  <div className="row" style={{ gap: 4 }}>
                    {p.closed && <span className="badge badge-danger"><Lock size={11} /> {lang === 'ar' ? 'مغلق' : 'Closed'}</span>}
                    {canManage && (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleClose(p.id)}>
                          {p.closed ? (lang === 'ar' ? 'فتح' : 'Reopen') : (lang === 'ar' ? 'إغلاق' : 'Close')}
                        </button>
                        <button className="btn btn-ghost btn-icon" onClick={() => deletePoll(p.id)} style={{ color: 'var(--danger)' }}>
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="fw-bold" style={{ marginBottom: 10 }}>{p.question}</div>
                <div className="stack" style={{ gap: 7 }}>
                  {p.options.map((o) => {
                    const count = o.votes?.length || 0;
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    const picked = (o.votes || []).includes(currentUser.id);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        disabled={p.closed}
                        onClick={() => vote(p.id, o.id)}
                        style={{
                          position: 'relative',
                          overflow: 'hidden',
                          borderRadius: 10,
                          border: picked ? '2px solid var(--brand-primary-soft)' : '1px solid var(--border-strong)',
                          background: 'var(--bg-elevated)',
                          padding: '8px 12px',
                          cursor: p.closed ? 'default' : 'pointer',
                          textAlign: 'start'
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            insetBlock: 0,
                            insetInlineStart: 0,
                            width: `${pct}%`,
                            background: picked ? 'rgba(91,33,182,0.18)' : 'rgba(14,165,233,0.14)',
                            transition: 'width 0.3s ease'
                          }}
                        />
                        <div className="row-between" style={{ position: 'relative', zIndex: 1 }}>
                          <span className="fw-bold text-sm">{picked ? '✓ ' : ''}{o.text}</span>
                          <span className="text-xs fw-bold">{pct}% ({count})</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs soft" style={{ marginTop: 8 }}>
                  {lang === 'ar' ? `إجمالي الأصوات: ${totalVotes}` : `Total votes: ${totalVotes}`}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'استطلاع رأي جديد' : 'New Poll'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreate(false)}><X size={18} /></button>
            </div>
            <form onSubmit={createPoll} className="stack">
              <div className="field">
                <label>{lang === 'ar' ? 'السؤال' : 'Question'}</label>
                <input className="input" required value={question} onChange={(e) => setQuestion(e.target.value)} />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'موجّه إلى' : 'Target Group'}</label>
                <select className="select" value={targetTeam} onChange={(e) => setTargetTeam(e.target.value)}>
                  <option value="all">{lang === 'ar' ? 'كل المجموعات' : 'All Groups'}</option>
                  {TEAMS.map((t) => <option key={t.id} value={t.id}>{lang === 'ar' ? t.nameAr : t.nameEn}</option>)}
                </select>
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="field">
                  <label>{lang === 'ar' ? `خيار ${idx + 1}` : `Option ${idx + 1}`}</label>
                  <input
                    className="input"
                    value={opt}
                    onChange={(e) => setOptions((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))}
                  />
                </div>
              ))}
              {options.length < 5 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOptions((p) => [...p, ''])}>
                  + {lang === 'ar' ? 'إضافة خيار' : 'Add option'}
                </button>
              )}
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'نشر الاستطلاع' : 'Publish Poll'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
