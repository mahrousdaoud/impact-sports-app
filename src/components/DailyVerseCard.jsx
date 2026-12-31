import React, { useMemo, useState } from 'react';
import { Flame, BookOpen, Plus, Trash2, X, List, Send, MessageCircle } from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { getTodayVerse } from '../data/dailyVerses';
import { useThemeLang } from '../context/ThemeLangContext';
import { useAuth } from '../context/AuthContext';
import { store } from '../lib/store';
import { getTeamName } from '../lib/constants';
import { Avatar } from './Avatar';
import { ReactionBar } from './ReactionBar';
import { MentionInput } from './MentionInput';
import { MentionText } from './MentionText';

export function DailyVerseCard() {
  const { lang } = useThemeLang();
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const [showPublish, setShowPublish] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [verseText, setVerseText] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [commentText, setCommentText] = useState({});
  const [replyOpen, setReplyOpen] = useState({});
  const [replyText, setReplyText] = useState({});

  const fallbackVerse = getTodayVerse();
  const streak = currentUser ? store.getKhalwaStreak(currentUser.id) : 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  const memberMap = useMemo(
    () => Object.fromEntries((publicMembers || []).map((m) => [m.id, m])),
    [publicMembers]
  );

  // All member-published daily verses (today + recent visible to everyone!)
  const allVerses = useMemo(() => {
    return (db.communityPosts || [])
      .filter((p) => p.type === 'daily_verse')
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [db.communityPosts]);

  const todayVerses = useMemo(
    () => allVerses.filter((p) => p.date === todayStr),
    [allVerses, todayStr]
  );

  const activeVerse = todayVerses[0] || allVerses[0] || null;
  const activeAuthor = activeVerse ? memberMap[activeVerse.authorId] : null;
  const activeCommentCount = (activeVerse?.comments || []).reduce(
    (sum, c) => sum + 1 + (c.replies?.length || 0),
    0
  );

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
        text: `${verseText.trim()}${reference.trim() ? `\n— ${reference.trim()}` : ''}${note.trim() ? `\n💡 ${note.trim()}` : ''}`,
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

  const addComment = async (v) => {
    const val = (commentText[v.id] || '').trim();
    if (!val) return;
    const newComment = {
      id: store.uid('dvc'),
      authorId: currentUser.id,
      authorName: currentUser.name,
      text: val,
      createdAt: new Date().toISOString(),
      replies: []
    };
    const nextComments = [...(v.comments || []), newComment];
    store.update((s) => ({
      ...s,
      communityPosts: (s.communityPosts || []).map((p) =>
        p.id === v.id ? { ...p, comments: nextComments } : p
      )
    }));
    setCommentText((p) => ({ ...p, [v.id]: '' }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', v.id), { comments: nextComments }, { merge: true }).catch(() => {});
    }
  };

  const addReply = async (v, commentId) => {
    const key = `${v.id}-${commentId}`;
    const val = (replyText[key] || '').trim();
    if (!val) return;
    const newReply = {
      id: store.uid('dvr'),
      authorId: currentUser.id,
      authorName: currentUser.name,
      text: val,
      createdAt: new Date().toISOString()
    };
    const nextComments = (v.comments || []).map((c) =>
      c.id === commentId ? { ...c, replies: [...(c.replies || []), newReply] } : c
    );
    store.update((s) => ({
      ...s,
      communityPosts: (s.communityPosts || []).map((p) =>
        p.id === v.id ? { ...p, comments: nextComments } : p
      )
    }));
    setReplyText((p) => ({ ...p, [key]: '' }));
    setReplyOpen((p) => ({ ...p, [key]: false }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', v.id), { comments: nextComments }, { merge: true }).catch(() => {});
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
                <span className="badge" style={{ background: 'rgba(0,212,255,0.25)', color: '#fff' }}>
                  {lang === 'ar' ? 'ظاهرة للجميع ✨' : 'Shared with Everyone ✨'}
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
                    {activeAuthor ? ` (${getTeamName(activeAuthor.team, lang)})` : ''}
                  </span>
                </span>
              )}
            </div>

            {activeVerse?.note && (
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', opacity: 0.92 }}>
                💡 {activeVerse.note}
              </p>
            )}

            {/* Direct live Reaction Bar right on the hero card */}
            {activeVerse && (
              <div style={{ marginBottom: 12 }}>
                <ReactionBar
                  compact
                  light
                  reactions={activeVerse.reactions}
                  onToggle={(emoji) => toggleReaction(activeVerse, emoji)}
                />
              </div>
            )}

            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPublish(true)}
                className="btn btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.24)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.45)'
                }}
              >
                <Plus size={14} />
                {lang === 'ar' ? 'انشر آية اليوم بنفسك' : 'Share a Verse'}
              </button>

              {allVerses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="btn btn-sm"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.28)'
                  }}
                >
                  <MessageCircle size={14} />
                  {lang === 'ar'
                    ? `التعليقات (${activeCommentCount}) وكل الآيات (${allVerses.length})`
                    : `Comments (${activeCommentCount}) & All (${allVerses.length})`}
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

      {/* Directly Visible Inline Section: All Members Who Published Verses */}
      <div className="card" id="published-verses">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">
              <BookOpen size={19} color="var(--brand-primary-soft)" />
              {lang === 'ar'
                ? `الأعضاء الذين نشروا آية (${allVerses.length})`
                : `Members Who Shared a Verse (${allVerses.length})`}
            </h3>
            <div className="text-xs soft">
              {lang === 'ar'
                ? 'كل آية منشورة بتظهر هنا للجميع مع التعليقات والرياكتات الحرة لايف'
                : 'Every published verse appears here live with comments & free reactions'}
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowPublish(true)}>
            <Plus size={14} /> {lang === 'ar' ? 'انشر آية' : 'Share Verse'}
          </button>
        </div>

        {allVerses.length === 0 ? (
          <div className="empty-state text-sm" style={{ padding: '20px 12px' }}>
            {lang === 'ar'
              ? 'محدش نشر آية لسه — كن أول واحد يشارك آية اليوم للجميع! 📖✨'
              : 'No verses published yet — be the first to share one! 📖✨'}
          </div>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            {/* Quick summary chips of who published */}
            <div className="row" style={{ gap: 8 }}>
              {Array.from(
                new Map(
                  allVerses.map((v) => [
                    v.authorId || v.authorName,
                    {
                      id: v.authorId || v.authorName,
                      name: memberMap[v.authorId]?.name || v.authorName || 'عضو',
                      photo: memberMap[v.authorId]?.photo || '',
                      team: memberMap[v.authorId]?.team || v.authorTeam || ''
                    }
                  ])
                ).values()
              ).map((au) => (
                <span
                  key={au.id}
                  className="row"
                  style={{
                    gap: 6,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8rem',
                    fontWeight: 700
                  }}
                >
                  <Avatar name={au.name} src={au.photo} size={22} />
                  <span>{au.name}</span>
                  {au.team && <span className="text-xs soft">• {getTeamName(au.team, lang)}</span>}
                </span>
              ))}
            </div>

            {/* Each published verse card right on the page */}
            {allVerses.slice(0, 5).map((v) => {
              const au = memberMap[v.authorId];
              const canDelete = v.authorId === currentUser.id || perms.isGeneralAdmin;
              const cCount = (v.comments || []).reduce((s, c) => s + 1 + (c.replies?.length || 0), 0);
              return (
                <div key={v.id} style={{ padding: 14, borderRadius: 14, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <div className="row" style={{ gap: 9 }}>
                      <Avatar name={au?.name || v.authorName || '?'} src={au?.photo} size={36} />
                      <div>
                        <div className="fw-bold text-sm">{au?.name || v.authorName || 'عضو'}</div>
                        <div className="text-xs soft">
                          {getTeamName(au?.team || v.authorTeam, lang)} • {v.date}
                        </div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <span className="badge badge-primary">📖 {lang === 'ar' ? 'آية' : 'Verse'}</span>
                      {canDelete && (
                        <button className="btn btn-ghost btn-icon" onClick={() => deleteVerse(v)} style={{ color: 'var(--danger)' }}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  <p style={{ margin: '0 0 4px', fontWeight: 800, fontSize: '1.02rem', lineHeight: 1.7 }}>
                    «{v.verseText}»
                  </p>
                  {v.reference && <div className="text-xs muted fw-bold" style={{ marginBottom: 6 }}>— {v.reference}</div>}
                  {v.note && <div className="text-sm muted" style={{ marginBottom: 10 }}>💡 {v.note}</div>}

                  <ReactionBar compact reactions={v.reactions} onToggle={(emoji) => toggleReaction(v, emoji)} />

                  <div className="divider" />

                  <div className="stack" style={{ gap: 7 }}>
                    {(v.comments || []).map((c) => {
                      const ca = memberMap[c.authorId];
                      const rKey = `inline-${v.id}-${c.id}`;
                      return (
                        <div key={c.id} style={{ background: 'var(--bg-elevated)', padding: 9, borderRadius: 11, border: '1px solid var(--border)' }}>
                          <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
                            <Avatar name={ca?.name || c.authorName || '?'} src={ca?.photo} size={26} />
                            <div style={{ flex: 1 }}>
                              <div className="fw-bold text-xs">{ca?.name || c.authorName || 'عضو'}</div>
                              <div className="text-sm"><MentionText text={c.text} /></div>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '1px 6px', fontSize: '0.74rem' }}
                                onClick={() => setReplyOpen((prev) => ({ ...prev, [rKey]: !prev[rKey] }))}
                              >
                                {lang === 'ar' ? 'رد' : 'Reply'}
                              </button>
                              {(c.replies || []).length > 0 && (
                                <div className="stack" style={{ gap: 4, marginTop: 5, paddingInlineStart: 10, borderInlineStart: '2px solid var(--border-strong)' }}>
                                  {c.replies.map((r) => {
                                    const ra = memberMap[r.authorId];
                                    return (
                                      <div key={r.id} className="text-xs">
                                        <strong>{ra?.name || r.authorName || 'عضو'}:</strong> <MentionText text={r.text} />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              {replyOpen[rKey] && (
                                <div className="row" style={{ marginTop: 6, flexWrap: 'nowrap' }}>
                                  <MentionInput
                                    multiline={false}
                                    value={replyText[rKey] || ''}
                                    onChange={(val) => setReplyText((prev) => ({ ...prev, [rKey]: val }))}
                                    placeholder={lang === 'ar' ? 'اكتب ردك...' : 'Write reply...'}
                                    onKeyDown={(e) => { if (e.key === 'Enter') addReply(v, c.id); }}
                                  />
                                  <button type="button" className="btn btn-primary btn-sm" onClick={() => addReply(v, c.id)}>
                                    <Send size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <MentionInput
                        multiline={false}
                        value={commentText[v.id] || ''}
                        onChange={(val) => setCommentText((prev) => ({ ...prev, [v.id]: val }))}
                        placeholder={lang === 'ar' ? `اكتب تعليقك (${cCount})...` : `Add comment (${cCount})...`}
                        onKeyDown={(e) => { if (e.key === 'Enter') addComment(v); }}
                      />
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => addComment(v)}>
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {allVerses.length > 5 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAll(true)}>
                <List size={14} />
                {lang === 'ar' ? `عرض كل الآيات المنشورة (${allVerses.length})` : `Show all verses (${allVerses.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Publish Daily Verse Modal (Open to ALL approved members!) */}
      {showPublish && (
        <div className="modal-backdrop" onClick={() => setShowPublish(false)}>
          <div className="modal-panel" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <BookOpen size={19} color="var(--brand-primary-soft)" />
                {lang === 'ar' ? 'انشر آية اليوم بنفسك (تظهر للجميع)' : 'Publish Verse of the Day'}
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

      {/* All Published Verses Modal (with Full Comments, Replies, & Unlimited Emoji Reactions!) */}
      {showAll && (
        <div className="modal-backdrop" onClick={() => setShowAll(false)}>
          <div className="modal-panel modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">
                <List size={19} color="var(--brand-primary-soft)" />
                {lang === 'ar' ? `الآيات المنشورة للجميع (${allVerses.length})` : `Published Verses (${allVerses.length})`}
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAll(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="stack" style={{ gap: 14 }}>
              {allVerses.map((v) => {
                const au = memberMap[v.authorId];
                const canDelete = v.authorId === currentUser.id || perms.isGeneralAdmin;
                return (
                  <div key={v.id} className="card" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
                    <div className="row-between" style={{ marginBottom: 8 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <Avatar name={au?.name || v.authorName || '?'} src={au?.photo} size={34} />
                        <div>
                          <div className="fw-bold text-sm">{au?.name || v.authorName}</div>
                          <div className="text-xs soft">
                            {getTeamName(au?.team || v.authorTeam, lang)} • {v.date}
                          </div>
                        </div>
                      </div>
                      {canDelete && (
                        <button className="btn btn-ghost btn-icon" onClick={() => deleteVerse(v)} style={{ color: 'var(--danger)' }}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <p style={{ margin: '0 0 4px', fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.7 }}>
                      «{v.verseText}»
                    </p>
                    {v.reference && <div className="text-xs muted fw-bold" style={{ marginBottom: 6 }}>— {v.reference}</div>}
                    {v.note && <div className="text-sm muted" style={{ marginBottom: 10 }}>💡 {v.note}</div>}

                    <ReactionBar reactions={v.reactions} onToggle={(emoji) => toggleReaction(v, emoji)} />

                    <div className="divider" />

                    <div className="stack" style={{ gap: 8 }}>
                      {(v.comments || []).map((c) => {
                        const ca = memberMap[c.authorId];
                        const rKey = `${v.id}-${c.id}`;
                        return (
                          <div key={c.id} style={{ background: 'var(--bg-elevated)', padding: 10, borderRadius: 12, border: '1px solid var(--border)' }}>
                            <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
                              <Avatar name={ca?.name || c.authorName || '?'} src={ca?.photo} size={28} />
                              <div style={{ flex: 1 }}>
                                <div className="fw-bold text-xs">{ca?.name || c.authorName || 'عضو'}</div>
                                <div className="text-sm"><MentionText text={c.text} /></div>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ padding: '2px 6px', fontSize: '0.75rem' }}
                                  onClick={() => setReplyOpen((prev) => ({ ...prev, [rKey]: !prev[rKey] }))}
                                >
                                  {lang === 'ar' ? 'رد' : 'Reply'}
                                </button>
                                {(c.replies || []).length > 0 && (
                                  <div className="stack" style={{ gap: 4, marginTop: 6, paddingInlineStart: 10, borderInlineStart: '2px solid var(--border-strong)' }}>
                                    {c.replies.map((r) => {
                                      const ra = memberMap[r.authorId];
                                      return (
                                        <div key={r.id} className="text-xs">
                                          <strong>{ra?.name || r.authorName || 'عضو'}:</strong> <MentionText text={r.text} />
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                                {replyOpen[rKey] && (
                                  <div className="row" style={{ marginTop: 6, flexWrap: 'nowrap' }}>
                                    <MentionInput
                                      multiline={false}
                                      value={replyText[rKey] || ''}
                                      onChange={(val) => setReplyText((prev) => ({ ...prev, [rKey]: val }))}
                                      placeholder={lang === 'ar' ? 'اكتب ردك...' : 'Write reply...'}
                                      onKeyDown={(e) => { if (e.key === 'Enter') addReply(v, c.id); }}
                                    />
                                    <button className="btn btn-primary btn-sm" onClick={() => addReply(v, c.id)}>
                                      <Send size={13} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <MentionInput
                          multiline={false}
                          value={commentText[v.id] || ''}
                          onChange={(val) => setCommentText((prev) => ({ ...prev, [v.id]: val }))}
                          placeholder={lang === 'ar' ? 'اكتب تعليقك على الآية...' : 'Comment on this verse...'}
                          onKeyDown={(e) => { if (e.key === 'Enter') addComment(v); }}
                        />
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => addComment(v)}>
                          <Send size={14} />
                        </button>
                      </div>
                    </div>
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
