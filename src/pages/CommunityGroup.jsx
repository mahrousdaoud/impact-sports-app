import React, { useMemo, useState } from 'react';
import { MessageSquare, Image as ImageIcon, Paperclip, Send, Trash2, Download } from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { TEAMS, getTeamName } from '../lib/constants';
import { fileToSafeDataUrl } from '../lib/media';
import { extractMentions } from '../lib/mentions';
import { MentionInput } from '../components/MentionInput';
import { MentionText } from '../components/MentionText';
import { ReactionBar } from '../components/ReactionBar';
import { Avatar } from '../components/Avatar';
import { PollsSection } from '../components/PollsSection';

export function CommunityGroup() {
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [teamFilter, setTeamFilter] = useState('all');
  const [text, setText] = useState('');
  const [targetTeam, setTargetTeam] = useState('all');
  const [attachments, setAttachments] = useState([]);
  const [commentText, setCommentText] = useState({});
  const [replyOpen, setReplyOpen] = useState({});
  const [replyText, setReplyText] = useState({});

  const memberMap = useMemo(
    () => Object.fromEntries(publicMembers.map((m) => [m.id, m])),
    [publicMembers]
  );

  const posts = (db.communityPosts || []).filter(
    (p) => teamFilter === 'all' || p.targetTeam === 'all' || p.targetTeam === teamFilter
  );

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToSafeDataUrl(file);
      setAttachments((p) => [
        ...p,
        { id: store.uid('att'), name: file.name, type: file.type.startsWith('image/') ? 'image' : 'file', dataUrl }
      ]);
      toast(lang === 'ar' ? 'تم تجهيز المرفق بنجاح!' : 'Attachment ready!', 'success');
    } catch (err) {
      if (err.code === 'FILE_TOO_LARGE') {
        toast(lang === 'ar' ? 'الملف أكبر من 650KB — ارفعه على Google Drive وضع الرابط' : 'File > 650KB — use Google Drive link', 'error');
      } else {
        toast(lang === 'ar' ? 'تعذر قراءة الملف' : 'File error', 'error');
      }
    }
    e.target.value = '';
  };

  const publish = async (e) => {
    e.preventDefault();
    if (!text.trim() && attachments.length === 0) return;
    const post = {
      id: store.uid('cp'),
      targetTeam,
      authorId: currentUser.id,
      authorName: currentUser.name,
      text: text.trim(),
      attachments,
      reactions: {},
      comments: [],
      createdAt: new Date().toISOString()
    };
    store.update((s) => ({ ...s, communityPosts: [post, ...(s.communityPosts || [])] }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', post.id), post).catch(() => {});
    }
    const { isAll, mentionedIds } = extractMentions(post.text, publicMembers);
    if (isAll) {
      store.notifyMany(publicMembers.filter((m) => m.id !== currentUser.id).map((m) => m.id), {
        type: 'community',
        title: `📣 @all — ${currentUser.name}`,
        body: post.text.slice(0, 120),
        link: '/community'
      });
    } else if (mentionedIds.length > 0) {
      store.notifyMany(mentionedIds, {
        type: 'mentions',
        title: `📣 منشن من ${currentUser.name}`,
        body: post.text.slice(0, 120),
        link: '/community'
      });
    }
    setText('');
    setAttachments([]);
    toast(lang === 'ar' ? 'تم نشر المنشور!' : 'Post published!', 'success');
  };

  const deletePost = async (id) => {
    store.update((s) => ({ ...s, communityPosts: s.communityPosts.filter((p) => p.id !== id) }));
    if (isFirebaseConfigured && firestoreDb) {
      await deleteDoc(doc(firestoreDb, 'communityPosts', id)).catch(() => {});
    }
  };

  const toggleReaction = async (postId, emoji) => {
    const post = (db.communityPosts || []).find((p) => p.id === postId);
    if (!post) return;
    const next = { ...(post.reactions || {}) };
    const arr = new Set(next[emoji] || []);
    if (arr.has(currentUser.id)) arr.delete(currentUser.id);
    else arr.add(currentUser.id);
    next[emoji] = Array.from(arr);

    store.update((s) => ({
      ...s,
      communityPosts: s.communityPosts.map((p) => (p.id === postId ? { ...p, reactions: next } : p))
    }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', postId), { reactions: next }, { merge: true }).catch(() => {});
    }
  };

  const addComment = async (postId) => {
    const val = (commentText[postId] || '').trim();
    if (!val) return;
    const post = (db.communityPosts || []).find((p) => p.id === postId);
    if (!post) return;
    const c = { id: store.uid('cpc'), authorId: currentUser.id, authorName: currentUser.name, text: val, createdAt: new Date().toISOString(), reactions: {}, replies: [] };
    const nextComments = [...(post.comments || []), c];
    store.update((s) => ({
      ...s,
      communityPosts: s.communityPosts.map((p) => (p.id === postId ? { ...p, comments: nextComments } : p))
    }));
    setCommentText((p) => ({ ...p, [postId]: '' }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', postId), { comments: nextComments }, { merge: true }).catch(() => {});
    }
  };

  const addReply = async (postId, commentId) => {
    const key = `${postId}-${commentId}`;
    const val = (replyText[key] || '').trim();
    if (!val) return;
    const post = (db.communityPosts || []).find((p) => p.id === postId);
    if (!post) return;
    const r = { id: store.uid('cpr'), authorId: currentUser.id, authorName: currentUser.name, text: val, createdAt: new Date().toISOString() };
    const nextComments = (post.comments || []).map((c) => (c.id === commentId ? { ...c, replies: [...(c.replies || []), r] } : c));
    store.update((s) => ({
      ...s,
      communityPosts: s.communityPosts.map((p) => (p.id === postId ? { ...p, comments: nextComments } : p))
    }));
    setReplyText((p) => ({ ...p, [key]: '' }));
    setReplyOpen((p) => ({ ...p, [key]: false }));
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'communityPosts', postId), { comments: nextComments }, { merge: true }).catch(() => {});
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
            <MessageSquare size={22} color="var(--brand-primary-soft)" />
            {lang === 'ar' ? 'مجتمع IMPACT' : 'IMPACT Community'}
          </h2>
          <div className="chip-bar">
            <button className={`chip ${teamFilter === 'all' ? 'active' : ''}`} onClick={() => setTeamFilter('all')}>
              {lang === 'ar' ? 'كل المجموعات' : 'All'}
            </button>
            {TEAMS.map((t) => (
              <button key={t.id} className={`chip ${teamFilter === t.id ? 'active' : ''}`} onClick={() => setTeamFilter(t.id)}>
                {t.emoji} {lang === 'ar' ? t.shortAr : t.shortEn}
              </button>
            ))}
          </div>
        </div>

        {/* Composer */}
        <form onSubmit={publish} className="stack" style={{ gap: 10 }}>
          <MentionInput
            rows={3}
            value={text}
            onChange={setText}
            placeholder={lang === 'ar' ? 'شارك خبر أو صورة أو تشجيع... (يدعم @all و @الأسماء و #هاشتاج)' : 'Share an update... (@all, @name, #tag)'}
          />
          {attachments.length > 0 && (
            <div className="row" style={{ gap: 8 }}>
              {attachments.map((a) => (
                <div key={a.id} className="badge badge-info" style={{ padding: '6px 10px' }}>
                  {a.type === 'image' ? '🖼️' : '📎'} {a.name}
                  <button type="button" onClick={() => setAttachments((p) => p.filter((x) => x.id !== a.id))} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'inherit' }}>✕</button>
                </div>
              ))}
            </div>
          )}
          <div className="row-between">
            <div className="row" style={{ gap: 8 }}>
              <select className="select" style={{ width: 'auto' }} value={targetTeam} onChange={(e) => setTargetTeam(e.target.value)}>
                <option value="all">{lang === 'ar' ? '📢 كل المجموعات' : '📢 All Groups'}</option>
                {TEAMS.map((t) => (
                  <option key={t.id} value={t.id}>{t.emoji} {lang === 'ar' ? t.nameAr : t.nameEn}</option>
                ))}
              </select>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <ImageIcon size={15} /> {lang === 'ar' ? 'صورة' : 'Image'}
                <input type="file" accept="image/*" hidden onChange={handleFile} />
              </label>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Paperclip size={15} /> {lang === 'ar' ? 'ملف ≤650KB' : 'File ≤650KB'}
                <input type="file" hidden onChange={handleFile} />
              </label>
            </div>
            <button type="submit" className="btn btn-primary">
              <Send size={15} /> {lang === 'ar' ? 'نشر' : 'Post'}
            </button>
          </div>
        </form>
      </div>

      {/* Quick Polls Section */}
      <PollsSection teamFilter={teamFilter} />

      {/* Posts Feed */}
      {posts.map((p) => {
        const author = memberMap[p.authorId];
        const canDelete = p.authorId === currentUser.id || perms.isGeneralAdmin;
        return (
          <div key={p.id} className="card">
            <div className="row-between" style={{ marginBottom: 10 }}>
              <div className="row" style={{ gap: 10 }}>
                <Avatar name={author?.name || '?'} src={author?.photo} size={40} />
                <div>
                  <div className="fw-bold text-sm">{author?.name || 'عضو'}</div>
                  <div className="text-xs soft">
                    {author ? getTeamName(author.team, lang) : ''} • {new Date(p.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                </div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {p.type === 'daily_verse' && (
                  <span className="badge badge-warning">📖 {lang === 'ar' ? 'آية اليوم' : 'Daily Verse'}</span>
                )}
                <span className="badge badge-info">
                  {p.targetTeam === 'all' ? (lang === 'ar' ? 'كل المجموعات' : 'All Groups') : getTeamName(p.targetTeam, lang)}
                </span>
                {canDelete && (
                  <button className="btn btn-ghost btn-icon" onClick={() => deletePost(p.id)} style={{ color: 'var(--danger)' }}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            {p.text && <div style={{ marginBottom: 12, fontSize: '0.97rem' }}><MentionText text={p.text} /></div>}

            {(p.attachments || []).map((a) =>
              a.type === 'image' ? (
                <img key={a.id} src={a.dataUrl} alt={a.name} style={{ borderRadius: 14, maxHeight: 420, objectFit: 'cover', marginBottom: 10 }} />
              ) : (
                <a key={a.id} href={a.dataUrl} download={a.name} className="btn btn-secondary btn-sm" style={{ marginBottom: 10 }}>
                  <Download size={14} /> {a.name}
                </a>
              )
            )}

            <ReactionBar reactions={p.reactions} onToggle={(emoji) => toggleReaction(p.id, emoji)} />

            <div className="divider" />

            <div className="stack" style={{ gap: 8 }}>
              {(p.comments || []).map((c) => {
                const ca = memberMap[c.authorId];
                const rKey = `${p.id}-${c.id}`;
                return (
                  <div key={c.id} style={{ background: 'var(--bg-subtle)', padding: 10, borderRadius: 12 }}>
                    <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
                      <Avatar name={ca?.name || '?'} src={ca?.photo} size={28} />
                      <div style={{ flex: 1 }}>
                        <div className="fw-bold text-xs">{ca?.name || 'عضو'}</div>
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
                          <div className="stack" style={{ gap: 5, marginTop: 6, paddingInlineStart: 12, borderInlineStart: '2px solid var(--border-strong)' }}>
                            {c.replies.map((r) => {
                              const ra = memberMap[r.authorId];
                              return (
                                <div key={r.id} className="text-xs">
                                  <strong>{ra?.name || 'عضو'}:</strong> <MentionText text={r.text} />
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
                              onKeyDown={(e) => { if (e.key === 'Enter') addReply(p.id, c.id); }}
                            />
                            <button className="btn btn-primary btn-sm" onClick={() => addReply(p.id, c.id)}><Send size={13} /></button>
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
                  value={commentText[p.id] || ''}
                  onChange={(val) => setCommentText((prev) => ({ ...prev, [p.id]: val }))}
                  placeholder={lang === 'ar' ? 'اكتب تعليقاً...' : 'Write a comment...'}
                  onKeyDown={(e) => { if (e.key === 'Enter') addComment(p.id); }}
                />
                <button className="btn btn-primary btn-sm" onClick={() => addComment(p.id)}><Send size={14} /></button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
