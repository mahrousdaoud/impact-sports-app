import React, { useMemo, useState } from 'react';
import { HeartHandshake, Plus, Sparkles, Lock, Send, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { PRAYER_CATEGORIES, getTeamName } from '../lib/constants';
import { Avatar } from '../components/Avatar';
import { ReactionBar } from '../components/ReactionBar';

export function PrayerWall() {
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [catFilter, setCatFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', category: 'spiritual', isAnonymous: false });
  const [writtenText, setWrittenText] = useState({});

  const memberMap = useMemo(
    () => Object.fromEntries(publicMembers.map((m) => [m.id, m])),
    [publicMembers]
  );

  const filtered = (db.prayers || []).filter((p) => catFilter === 'all' || p.category === catFilter);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    const prayer = {
      id: store.uid('pr'),
      title: form.title.trim(),
      body: form.body.trim(),
      category: form.category,
      isAnonymous: form.isAnonymous,
      authorId: currentUser.id,
      answered: false,
      writtenPrayers: [],
      reactions: {},
      createdAt: new Date().toISOString()
    };
    store.update((s) => ({ ...s, prayers: [prayer, ...s.prayers] }));
    setForm({ title: '', body: '', category: 'spiritual', isAnonymous: false });
    setShowAdd(false);
    toast(lang === 'ar' ? 'تم نشر طلبة الصلاة — بنصلي معاك 🙏' : 'Prayer request posted!', 'success');
  };

  const toggleAnswered = (p) => {
    store.update((s) => ({
      ...s,
      prayers: s.prayers.map((x) => (x.id === p.id ? { ...x, answered: !x.answered } : x))
    }));
  };

  const deletePrayer = (id) => {
    store.update((s) => ({ ...s, prayers: s.prayers.filter((x) => x.id !== id) }));
  };

  const addWrittenPrayer = (p) => {
    const text = (writtenText[p.id] || '').trim();
    if (!text) return;
    const entry = {
      id: store.uid('wp'),
      authorId: currentUser.id,
      text,
      createdAt: new Date().toISOString()
    };
    store.update((s) => ({
      ...s,
      prayers: s.prayers.map((x) =>
        x.id === p.id ? { ...x, writtenPrayers: [...(x.writtenPrayers || []), entry] } : x
      )
    }));
    // Private notification to owner without exposing anonymous identity
    if (p.authorId !== currentUser.id) {
      store.addNotification({
        recipientId: p.authorId,
        type: 'prayers',
        title: '🙏 شخص كتب صلاة من أجلك',
        body: `${currentUser.name} كتب صلاة لطلبتك: "${p.title}"`,
        link: '/prayers'
      });
    }
    setWrittenText((prev) => ({ ...prev, [p.id]: '' }));
    toast(lang === 'ar' ? 'تم إرسال صلاتك وإشعار صاحب الطلبة 🙏' : 'Your prayer was added!', 'success');
  };

  const toggleReaction = (prayerId, emoji) => {
    store.update((s) => ({
      ...s,
      prayers: s.prayers.map((p) => {
        if (p.id !== prayerId) return p;
        const next = { ...(p.reactions || {}) };
        const arr = new Set(next[emoji] || []);
        if (arr.has(currentUser.id)) arr.delete(currentUser.id);
        else arr.add(currentUser.id);
        next[emoji] = Array.from(arr);
        return { ...p, reactions: next };
      })
    }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <HeartHandshake size={22} color="var(--brand-primary-soft)" />
              {lang === 'ar' ? 'حائط طلبات الصلاة' : 'Prayer Wall'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar'
                ? 'يمكنك مشاركة طلبتك بدون اسم (سرية) وكتابة صلوات بالأيد لتشجيع إخوتك'
                : 'Share requests anonymously and write prayers to encourage each other'}
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={16} />
            {lang === 'ar' ? 'طلبة صلاة جديدة' : 'New Request'}
          </button>
        </div>

        <div className="chip-bar" style={{ marginTop: 14 }}>
          <button className={`chip ${catFilter === 'all' ? 'active' : ''}`} onClick={() => setCatFilter('all')}>
            {lang === 'ar' ? 'الكل' : 'All'}
          </button>
          {PRAYER_CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${catFilter === c.id ? 'active' : ''}`} onClick={() => setCatFilter(c.id)}>
              {c.emoji} {lang === 'ar' ? c.labelAr : c.labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        {filtered.map((p) => {
          const cat = PRAYER_CATEGORIES.find((c) => c.id === p.category) || PRAYER_CATEGORIES[0];
          const author = p.isAnonymous ? null : memberMap[p.authorId];
          const canOwn = p.authorId === currentUser.id || perms.isGeneralAdmin;

          return (
            <div key={p.id} className="card" style={{ border: p.answered ? '2px solid var(--success)' : undefined }}>
              <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                <div className="row" style={{ gap: 9 }}>
                  {p.isAnonymous ? (
                    <div className="avatar" style={{ width: 38, height: 38, background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                      <Lock size={16} />
                    </div>
                  ) : (
                    <Avatar name={author?.name || '?'} src={author?.photo} size={38} />
                  )}
                  <div>
                    <div className="fw-bold text-sm">
                      {p.isAnonymous ? (lang === 'ar' ? 'طلبة سرية (بدون اسم)' : 'Anonymous') : (author?.name || 'عضو')}
                    </div>
                    <div className="text-xs soft">
                      {!p.isAnonymous && author ? `${getTeamName(author.team, lang)} • ` : ''}
                      {cat.emoji} {lang === 'ar' ? cat.labelAr : cat.labelEn}
                    </div>
                  </div>
                </div>

                <div className="row" style={{ gap: 4 }}>
                  {p.answered && (
                    <span className="badge badge-success">
                      <Sparkles size={12} />
                      {lang === 'ar' ? 'الرب استجاب' : 'Answered'}
                    </span>
                  )}
                  {canOwn && (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggleAnswered(p)} title="Toggle Answered">
                        ✨
                      </button>
                      <button className="btn btn-ghost btn-icon" onClick={() => deletePrayer(p.id)} style={{ color: 'var(--danger)' }}>
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem', fontWeight: 800 }}>{p.title}</h3>
              <p className="text-sm muted" style={{ margin: '0 0 12px', whiteSpace: 'pre-wrap' }}>{p.body}</p>

              <ReactionBar compact reactions={p.reactions} onToggle={(emoji) => toggleReaction(p.id, emoji)} />

              <div className="divider" />

              <div className="stack" style={{ gap: 8 }}>
                <div className="text-xs fw-bold muted">
                  🙏 {lang === 'ar' ? `الصلوات المكتوبة (${(p.writtenPrayers || []).length})` : `Written Prayers (${(p.writtenPrayers || []).length})`}
                </div>
                {(p.writtenPrayers || []).map((wp) => {
                  const wa = memberMap[wp.authorId];
                  return (
                    <div key={wp.id} style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-subtle)' }}>
                      <div className="row" style={{ gap: 7, marginBottom: 4 }}>
                        <Avatar name={wa?.name || '?'} src={wa?.photo} size={24} />
                        <span className="fw-bold text-xs">{wa?.name || 'عضو'}</span>
                        <span className="text-xs soft">• {wa ? getTeamName(wa.team, lang) : ''}</span>
                      </div>
                      <div className="text-sm">{wp.text}</div>
                    </div>
                  );
                })}
                <div className="row" style={{ flexWrap: 'nowrap' }}>
                  <input
                    className="input"
                    value={writtenText[p.id] || ''}
                    onChange={(e) => setWrittenText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder={lang === 'ar' ? 'اكتب صلاتك بكلماتك...' : 'Write your prayer...'}
                    onKeyDown={(e) => { if (e.key === 'Enter') addWrittenPrayer(p); }}
                  />
                  <button className="btn btn-primary btn-sm" onClick={() => addWrittenPrayer(p)}>
                    <Send size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إضافة طلبة صلاة' : 'Add Prayer Request'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAdd} className="stack">
              <div className="field">
                <label>{lang === 'ar' ? 'عنوان الطلبة' : 'Title'}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'التصنيف' : 'Category'}</label>
                <select className="select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  {PRAYER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.emoji} {lang === 'ar' ? c.labelAr : c.labelEn}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'التفاصيل' : 'Details'}</label>
                <textarea className="textarea" required value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
              </div>
              <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.isAnonymous} onChange={(e) => setForm((p) => ({ ...p, isAnonymous: e.target.checked }))} />
                <span className="fw-bold text-sm">
                  🔒 {lang === 'ar' ? 'نشر الطلبة بدون اسم (سرية تماماً)' : 'Post anonymously (keep identity private)'}
                </span>
              </label>
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'نشر الطلبة' : 'Submit Request'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
