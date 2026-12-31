import React, { useMemo, useState } from 'react';
import { Flame, BookOpen, Plus, Trash2, X, List, Send } from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { getTodayVerse } from '../data/dailyVerses';
import { useThemeLang } from '../context/ThemeLangContext';
import { useAuth } from '../context/AuthContext';
import { store } from '../lib/store';
import { getTeamName } from '../lib/constants';
import { Avatar } from './Avatar';
import { ReactionBar } from './ReactionBar';

export function DailyVerseCard() {
  const { lang } = useThemeLang();
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const [showPublish, setShowPublish] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [verseText, setVerseText] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const fallbackVerse = getTodayVerse();
  const streak = currentUser ? store.getKhalwaStreak(currentUser.id) : 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  const memberMap = useMemo(
    () => Object.fromEntries((publicMembers || []).map((m) => [m.id, m])),
    [publicMembers]
  );

  // Member-published daily verses (stored in communityPosts with type === 'daily_verse' for instant Firestore live sync)
  const todayVerses = useMemo(() => {
    return (db.communityPosts || [])
      .filter((p) => p.type === 'daily_verse' && p.date === todayStr)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [db.communityPosts, todayStr]);

  const activeVerse = todayVerses[0] || null;
  const activeAuthor = activeVerse ? memberMap[activeVerse.authorId] : null;

  const publishVerse = async (e) => {
    e.preventDefault();
    if (!verseText.trim()) return;
    setBusy(true);
    try {
      const id = store.uid('dv');
      const post = {
        id,
        type: 'daily_verse',
        date: todayStr,
        targetTeam: 'all',
        verseText: verseText.trim(),
        reference: reference.trim(),
        note: note.trim(),
        text: verseText.trim(),
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorTeam: currentUser.team,
        reactions: {},
        comments: [],
        attachments: [],
        createdAt: new Date().toISOString()
      };

      store.update((s) => ({
        ...s,
        communityPosts: [post, ...(s.communityPosts || []).filter((p) => p.id !== id)]
      }));

      if (isFirebaseConfigured && firestoreDb) {
        await setDoc(doc(firestoreDb, 'communityPosts', id), post);
      }

      setVerseText('');
      setReference('');
      setNote('');
      setShowPublish(false);
      toast(
        lang === 'ar'
          ? 'تم نشر آية اليوم لجميع أعضاء IMPACT! 📖✨'
          : 'Daily verse published for everyone!',
        'success'
      );
    } catch (err) {
      toast(lang === 'ar' ? `تعذر نشر الآية: ${err?.message || ''}` : 'Publish failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const deleteVerse = async (v) => {
    if (!window.confirm(lang === 'ar' ? 'هل تريد حذف هذه الآية؟' : 'Delete this verse?')) return;
    try {
      store.update((s) => ({
        ...s,
        communityPosts: (s.communityPosts || []).filter((p) => p.id !== v.id)
      }));
      if (isFirebaseConfigured && firestoreDb) {
        await deleteDoc(doc(firestoreDb, 'communityPosts', v.id));
      }
      toast(lang === 'ar' ? 'تم حذف الآية' : 'Deleted', 'info');
    } catch (err) {
      toast(lang === 'ar' ? `تعذر الحذف: ${err?.message || ''}` : 'Delete failed', 'error');
    }
  };

  const toggleReaction = async (v, emoji) => {
    const nextReactions = { ...(v.reactions || {}) };
    const set = new Set(nextReactions[emoji] || []);
    if (set.has(currentUser.id)) set.delete(currentUser.id);
    else set.add(currentUser.id);
    nextReactions[emoji] = Array.from(set);

    store.update((s) => ({
      ...s,
      communityPosts: (s.communityPosts || []).map((p) =>
        p.id === v.id ? { ...p, reactions: nextReactions } : p
      )
    }));

    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', v.id), { reactions: nextReactions }, { merge: true }).catch(() => {});
    }
  };

  return (
    <>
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
              {activeVerse && (
                <span
                  className="badge"
                  style={{ background: 'rgba(0,212,255,0.25)', color: '#fff' }}
                >
                  {lang === 'ar' ? 'مشاركة الأعضاء ✨' : 'Member Shared ✨'}
                </span>
              )}
            </div>

            <p style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 800, lineHeight: 1.65 }}>
              «{activeVerse ? activeVerse.verseText : (lang === 'ar' ? fallbackVerse.textAr : fallbackVerse.textEn)}»
            </p>

            <div className="row" style={{ gap: 10, fontSize: '0.88rem', opacity: 0.94, fontWeight: 700, marginBottom: activeVerse?.note ? 6 : 10 }}>
              <span>
                — {activeVerse
                  ? (activeVerse.reference || (lang === 'ar' ? 'آية اليوم' : 'Daily Verse'))
                  : (lang === 'ar' ? fallbackVerse.refAr : fallbackVerse.refEn)}
              </span>
              {activeVerse && (
                <span className="row" style={{ gap: 6, fontSize: '0.78rem', opacity: 0.92 }}>
                  <Avatar name={activeAuthor?.name || activeVerse.authorName || '?'} src={activeAuthor?.photo} size={22} />
                  <span>
                    {lang === 'ar' ? 'نشرها:' : 'By:'} {activeAuthor?.name || activeVerse.authorName}
                  </span>
                </span>
              )}
            </div>

            {activeVerse?.note && (
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', opacity: 0.92 }}>
                💡 {activeVerse.note}
              </p>
            )}

            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPublish(true)}
                className="btn btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.22)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.4)'
                }}
              >
                <Plus size={14} />
                {lang === 'ar' ? 'انشر آية اليوم بنفسك' : 'Share a Verse'}
              </button>

              {todayVerses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="btn btn-sm"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.25)'
                  }}
                >
                  <List size={14} />
                  {lang === 'ar' ? `آيات اليوم (${todayVerses.length})` : `Today's Verses (${todayVerses.length})`}
                </button>
              )}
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

      {/* Publish Daily Verse Modal (Open to ALL approved members!) */}
      {showPublish && (
        <div className="modal-backdrop" onClick={() => setShowPublish(false)}>
          <div className="modal-panel" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <BookOpen size={19} color="var(--brand-primary-soft)" />
                {lang === 'ar' ? 'انشر آية اليوم بنفسك' : 'Publish Verse of the Day'}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowPublish(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={publishVerse} className="stack">
              <div className="field">
                <label>{lang === 'ar' ? 'نص الآية *' : 'Verse Text *'}</label>
                <textarea
                  className="textarea"
                  required
                  value={verseText}
                  onChange={(e) => setVerseText(e.target.value)}
                  placeholder={lang === 'ar' ? 'اكتب الآية التي لمست قلبك النهارده...' : 'Write the verse that spoke to you today...'}
                />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'الشاهد الكتابي (مثال: مزمور ٢٣: ١)' : 'Reference (e.g. Psalm 23:1)'}</label>
                <input
                  className="input"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder={lang === 'ar' ? 'فيلبي ٤: ١٣' : 'Philippians 4:13'}
                />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'كلمة تشجيع قصيرة (اختياري)' : 'Short reflection (optional)'}</label>
                <input
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={lang === 'ar' ? 'ليه الآية دي فرقت معاك؟' : 'Why this verse encouraged you'}
                />
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary btn-lg">
                <Send size={16} />
                {busy
                  ? (lang === 'ar' ? 'جارٍ النشر...' : 'Publishing...')
                  : (lang === 'ar' ? 'نشر آية اليوم للجميع' : 'Publish for Everyone')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* All Today's Verses Modal */}
      {showAll && (
        <div className="modal-backdrop" onClick={() => setShowAll(false)}>
          <div className="modal-panel" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <BookOpen size={19} color="var(--brand-primary-soft)" />
                {lang === 'ar' ? `آيات اليوم (${todayVerses.length})` : `Today's Verses (${todayVerses.length})`}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAll(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="stack" style={{ gap: 12 }}>
              {todayVerses.map((v) => {
                const au = memberMap[v.authorId];
                const canDelete = v.authorId === currentUser.id || perms.isGeneralAdmin;
                return (
                  <div key={v.id} className="card" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
                    <div className="row-between" style={{ marginBottom: 8 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <Avatar name={au?.name || v.authorName || '?'} src={au?.photo} size={32} />
                        <div>
                          <div className="fw-bold text-sm">{au?.name || v.authorName}</div>
                          <div className="text-xs soft">{getTeamName(au?.team || v.authorTeam, lang)}</div>
                        </div>
                      </div>
                      {canDelete && (
                        <button className="btn btn-ghost btn-icon" onClick={() => deleteVerse(v)} style={{ color: 'var(--danger)' }}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                    <p style={{ margin: '0 0 4px', fontWeight: 800, fontSize: '1rem', lineHeight: 1.7 }}>
                      «{v.verseText}»
                    </p>
                    {v.reference && <div className="text-xs muted fw-bold" style={{ marginBottom: 6 }}>— {v.reference}</div>}
                    {v.note && <div className="text-sm muted" style={{ marginBottom: 8 }}>💡 {v.note}</div>}
                    <ReactionBar compact reactions={v.reactions} onToggle={(emoji) => toggleReaction(v, emoji)} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
