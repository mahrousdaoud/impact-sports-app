import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen, Plus, Edit3, Trash2, Share2, CheckCircle2,
  Send, Copy, Link2, MessageCircle, Flame, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { MentionInput } from '../components/MentionInput';
import { MentionText } from '../components/MentionText';
import { ReactionBar } from '../components/ReactionBar';
import { Avatar } from '../components/Avatar';
import { extractMentions } from '../lib/mentions';
import { copyTextSafe } from '../lib/media';

export function Devotionals() {
  const { db, currentUser, perms, publicMembers, toast } = useAuth();
  const { lang } = useThemeLang();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('id');

  const [showEditor, setShowEditor] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', verse: '', body: '' });
  const [commentText, setCommentText] = useState({});
  const [replyText, setReplyText] = useState({});
  const [replyOpen, setReplyOpen] = useState({});
  const [shareItem, setShareItem] = useState(null);

  const memberMap = useMemo(
    () => Object.fromEntries(publicMembers.map((m) => [m.id, m])),
    [publicMembers]
  );

  const todayStr = new Date().toISOString().slice(0, 10);
  const tookToday = (db.khalwaLogs || []).some(
    (l) => l.userId === currentUser.id && l.date === todayStr
  );
  const streak = store.getKhalwaStreak(currentUser.id);

  useEffect(() => {
    if (highlightId) {
      setTimeout(() => {
        const el = document.getElementById(`dev-${highlightId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    }
  }, [highlightId]);

  const handleTookKhalwa = (devotionalId = '') => {
    if (tookToday) {
      toast(lang === 'ar' ? 'أنت سجّلت خلوتك النهارده بالفعل 🙌' : 'You already logged today’s Khulwa!', 'info');
      return;
    }
    store.update((s) => ({
      ...s,
      khalwaLogs: [
        {
          id: store.uid('kl'),
          userId: currentUser.id,
          userName: currentUser.name,
          team: currentUser.team,
          date: todayStr,
          createdAt: new Date().toISOString(),
          devotionalId
        },
        ...(s.khalwaLogs || [])
      ]
    }));

    // Notify Team Leader + General Admin / Super Admin
    const recipients = [
      ...store.getTeamLeaderIds(currentUser.team),
      ...store.getSuperAndGeneralAdminIds()
    ].filter((id) => id !== currentUser.id);

    store.notifyMany(recipients, {
      type: 'khalwa',
      title: '📖 إشعار خلوة يومية',
      body: `${currentUser.name} أخذ خلوته اليوم! 🔥`,
      link: devotionalId ? `/devotionals?id=${devotionalId}` : '/devotionals'
    });

    toast(
      lang === 'ar'
        ? 'تم تسجيل خلوتك وإرسال إشعار لقائد مجموعتك والأدمن العام! 🔥'
        : 'Khulwa logged! Your team leader and general admin were notified.',
      'success'
    );
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', verse: '', body: '' });
    setShowEditor(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({ title: d.title, verse: d.verse || '', body: d.body });
    setShowEditor(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    if (editing) {
      // Preserve comments & reactions when editing + mark edited!
      store.update((s) => ({
        ...s,
        devotionals: s.devotionals.map((d) =>
          d.id === editing.id
            ? {
                ...d,
                title: form.title.trim(),
                verse: form.verse.trim(),
                body: form.body.trim(),
                updatedAt: new Date().toISOString(),
                edited: true
              }
            : d
        )
      }));
      toast(lang === 'ar' ? 'تم تعديل التأمل مع حفظ كل التعليقات والتفاعلات' : 'Devotional updated!', 'success');
    } else {
      const id = store.uid('dev');
      const newDev = {
        id,
        title: form.title.trim(),
        verse: form.verse.trim(),
        body: form.body.trim(),
        authorId: currentUser.id,
        authorName: currentUser.name,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        edited: false,
        reactions: {},
        comments: []
      };
      store.update((s) => ({ ...s, devotionals: [newDev, ...s.devotionals] }));
      const { isAll, mentionedIds } = extractMentions(newDev.body, publicMembers);
      if (isAll) {
        store.notifyMany(publicMembers.filter((m) => m.id !== currentUser.id).map((m) => m.id), {
          type: 'devotionals',
          title: `📣 @all — ${newDev.title}`,
          body: newDev.body.slice(0, 120),
          link: `/devotionals?id=${id}`
        });
      } else if (mentionedIds.length > 0) {
        store.notifyMany(mentionedIds, {
          type: 'mentions',
          title: `📣 منشن في تأمل: ${newDev.title}`,
          body: newDev.body.slice(0, 120),
          link: `/devotionals?id=${id}`
        });
      }
      toast(lang === 'ar' ? 'تم نشر التأمل الجديد بنجاح' : 'Devotional published!', 'success');
    }
    setShowEditor(false);
  };

  const handleDelete = (id) => {
    if (!window.confirm(lang === 'ar' ? 'هل تريد حذف هذا التأمل؟' : 'Delete this devotional?')) return;
    store.update((s) => ({ ...s, devotionals: s.devotionals.filter((d) => d.id !== id) }));
    toast(lang === 'ar' ? 'تم حذف التأمل' : 'Deleted', 'info');
  };

  const toggleReaction = (devId, emoji) => {
    store.update((s) => ({
      ...s,
      devotionals: s.devotionals.map((d) => {
        if (d.id !== devId) return d;
        const next = { ...(d.reactions || {}) };
        const arr = new Set(next[emoji] || []);
        if (arr.has(currentUser.id)) arr.delete(currentUser.id);
        else arr.add(currentUser.id);
        next[emoji] = Array.from(arr);
        return { ...d, reactions: next };
      })
    }));
  };

  const addComment = (devId) => {
    const text = (commentText[devId] || '').trim();
    if (!text) return;
    const comment = {
      id: store.uid('dc'),
      authorId: currentUser.id,
      text,
      createdAt: new Date().toISOString(),
      reactions: {},
      replies: []
    };
    store.update((s) => ({
      ...s,
      devotionals: s.devotionals.map((d) =>
        d.id === devId ? { ...d, comments: [...(d.comments || []), comment] } : d
      )
    }));
    const { isAll, mentionedIds } = extractMentions(text, publicMembers);
    if (isAll) {
      store.notifyMany(publicMembers.filter((m) => m.id !== currentUser.id).map((m) => m.id), {
        type: 'mentions',
        title: `📣 @all — تعليق من ${currentUser.name}`,
        body: text.slice(0, 120),
        link: `/devotionals?id=${devId}`
      });
    } else if (mentionedIds.length > 0) {
      store.notifyMany(mentionedIds, {
        type: 'mentions',
        title: `📣 منشن من ${currentUser.name}`,
        body: text.slice(0, 120),
        link: `/devotionals?id=${devId}`
      });
    }
    setCommentText((p) => ({ ...p, [devId]: '' }));
  };

  const addReply = (devId, commentId) => {
    const key = `${devId}-${commentId}`;
    const text = (replyText[key] || '').trim();
    if (!text) return;
    const reply = { id: store.uid('dr'), authorId: currentUser.id, text, createdAt: new Date().toISOString() };
    store.update((s) => ({
      ...s,
      devotionals: s.devotionals.map((d) => {
        if (d.id !== devId) return d;
        return {
          ...d,
          comments: (d.comments || []).map((c) =>
            c.id === commentId ? { ...c, replies: [...(c.replies || []), reply] } : c
          )
        };
      })
    }));
    setReplyText((p) => ({ ...p, [key]: '' }));
    setReplyOpen((p) => ({ ...p, [key]: false }));
  };

  const getShareUrl = (d) => `${window.location.origin}/devotionals?id=${d.id}`;
  const getFullText = (d) => `📖 ${d.title}\n${d.verse ? `${d.verse}\n\n` : '\n'}${d.body}\n\n🔗 ${getShareUrl(d)}`;

  const doCopy = async (text) => {
    const ok = await copyTextSafe(text);
    toast(ok ? (lang === 'ar' ? 'تم النسخ بنجاح (آمن للآيفون)!' : 'Copied!') : (lang === 'ar' ? 'تعذر النسخ التلقائي' : 'Copy failed'), ok ? 'success' : 'error');
  };

  const nativeShare = async (d, mode = 'link') => {
    const url = getShareUrl(d);
    const text = mode === 'link' ? `📖 ${d.title}` : getFullText(d);
    if (navigator.share) {
      try {
        await navigator.share({ title: d.title, text, url: mode === 'link' ? url : undefined });
        return;
      } catch {
        // user cancelled
      }
    }
    doCopy(mode === 'link' ? url : text);
  };

  return (
    <div className="stack">
      {/* Header + Big "I took my Khulwa" Button */}
      <div className="card" style={{ borderInlineStart: '5px solid var(--devotional-text)', background: 'var(--devotional-bg)' }}>
        <div className="row-between" style={{ gap: 14 }}>
          <div>
            <h2 className="devotional-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={22} />
              {lang === 'ar' ? 'الخلوة والتأملات الروحية' : 'Daily Khulwa & Devotionals'}
            </h2>
            <p className="text-sm" style={{ color: 'var(--devotional-text)', margin: '4px 0 0' }}>
              {lang === 'ar'
                ? 'دوس زرار «أخدت خلوتي» ليصل إشعار فوري لقائد مجموعتك والأدمن العام'
                : 'Tap "I Took My Khulwa" to notify your group leader & general admin'}
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="badge badge-warning" style={{ padding: '7px 12px', fontSize: '0.84rem' }}>
              <Flame size={15} />
              {streak} {lang === 'ar' ? 'يوم متتالي' : 'day streak'}
            </span>
            <button
              type="button"
              onClick={() => handleTookKhalwa(db.devotionals?.[0]?.id || '')}
              className={`btn btn-lg ${tookToday ? 'btn-success' : 'btn-orange'}`}
            >
              <CheckCircle2 size={19} />
              {tookToday
                ? (lang === 'ar' ? 'أخدت خلوتي النهارده ✓' : 'Khulwa Done Today ✓')
                : (lang === 'ar' ? 'أخدت خلوتي النهارده' : 'I Took My Khulwa')}
            </button>
            {perms.isDevotionalAdmin && (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={17} />
                {lang === 'ar' ? 'نشر تأمل' : 'New Devotional'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Devotionals Feed */}
      {(db.devotionals || []).length === 0 ? (
        <div className="card empty-state">{lang === 'ar' ? 'لا توجد تأملات بعد' : 'No devotionals yet'}</div>
      ) : (
        (db.devotionals || []).map((d) => {
          const isHighlighted = highlightId === d.id;
          return (
            <article
              key={d.id}
              id={`dev-${d.id}`}
              className={`card devotional-card ${isHighlighted ? 'devotional-highlight' : ''}`}
            >
              <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <h3 className="devotional-title">{d.title}</h3>
                  <div className="row text-xs soft" style={{ marginTop: 4, gap: 8 }}>
                    <span>{d.authorName}</span>
                    <span>•</span>
                    <span>{new Date(d.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}</span>
                    {d.edited && (
                      <span className="badge badge-warning">
                        {lang === 'ar' ? '(تم التعديل)' : '(Edited)'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="row" style={{ gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShareItem(d)}
                  >
                    <Share2 size={14} />
                    {lang === 'ar' ? 'مشاركة' : 'Share'}
                  </button>
                  {perms.isDevotionalAdmin && (
                    <>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEdit(d)} title="Edit">
                        <Edit3 size={16} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => handleDelete(d.id)} title="Delete" style={{ color: 'var(--danger)' }}>
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {d.verse && <div className="devotional-verse" style={{ marginBottom: 12 }}>{d.verse}</div>}

              <div className="devotional-body" style={{ marginBottom: 14 }}>
                <MentionText text={d.body} />
              </div>

              <ReactionBar reactions={d.reactions} onToggle={(emoji) => toggleReaction(d.id, emoji)} />

              <div className="divider" />

              {/* Comments & Nested Replies */}
              <div className="stack" style={{ gap: 10 }}>
                {(d.comments || []).map((c) => {
                  const author = memberMap[c.authorId];
                  const rKey = `${d.id}-${c.id}`;
                  return (
                    <div key={c.id} style={{ background: 'var(--bg-elevated)', padding: 10, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
                        <Avatar name={author?.name || '?'} src={author?.photo} size={30} />
                        <div style={{ flex: 1 }}>
                          <div className="fw-bold text-xs">{author?.name || 'عضو'}</div>
                          <div className="text-sm"><MentionText text={c.text} /></div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 6px', fontSize: '0.75rem' }}
                            onClick={() => setReplyOpen((p) => ({ ...p, [rKey]: !p[rKey] }))}
                          >
                            {lang === 'ar' ? 'رد' : 'Reply'}
                          </button>

                          {(c.replies || []).length > 0 && (
                            <div className="stack" style={{ gap: 6, marginTop: 6, paddingInlineStart: 12, borderInlineStart: '2px solid var(--border)' }}>
                              {c.replies.map((r) => {
                                const ra = memberMap[r.authorId];
                                return (
                                  <div key={r.id} className="row" style={{ gap: 7, alignItems: 'flex-start' }}>
                                    <Avatar name={ra?.name || '?'} src={ra?.photo} size={24} />
                                    <div>
                                      <span className="fw-bold text-xs">{ra?.name || 'عضو'}: </span>
                                      <span className="text-xs"><MentionText text={r.text} /></span>
                                    </div>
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
                                onChange={(val) => setReplyText((p) => ({ ...p, [rKey]: val }))}
                                placeholder={lang === 'ar' ? 'اكتب ردك...' : 'Write reply...'}
                                onKeyDown={(e) => { if (e.key === 'Enter') addReply(d.id, c.id); }}
                              />
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => addReply(d.id, c.id)}>
                                <Send size={14} />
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
                    value={commentText[d.id] || ''}
                    onChange={(val) => setCommentText((p) => ({ ...p, [d.id]: val }))}
                    placeholder={lang === 'ar' ? 'أضف تعليقك... (اكتب @ للمنشن أو # هاشتاج)' : 'Add comment... (@mention or #tag)'}
                    onKeyDown={(e) => { if (e.key === 'Enter') addComment(d.id); }}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => addComment(d.id)}>
                    <Send size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })
      )}

      {/* Create / Edit Modal */}
      {showEditor && (
        <div className="modal-backdrop" onClick={() => setShowEditor(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{editing ? (lang === 'ar' ? 'تعديل التأمل' : 'Edit Devotional') : (lang === 'ar' ? 'نشر تأمل جديد' : 'Publish Devotional')}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowEditor(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="stack">
              <div className="field">
                <label>{lang === 'ar' ? 'العنوان' : 'Title'}</label>
                <input className="input" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'الشاهد الكتابي / الآية' : 'Bible Verse'}</label>
                <input className="input" value={form.verse} onChange={(e) => setForm((p) => ({ ...p, verse: e.target.value }))} />
              </div>
              <div className="field">
                <label>{lang === 'ar' ? 'نص التأمل (يدعم @all و @الأسماء و #هاشتاج)' : 'Body'}</label>
                <MentionInput rows={6} value={form.body} onChange={(val) => setForm((p) => ({ ...p, body: val }))} />
              </div>
              <button type="submit" className="btn btn-primary">
                {editing ? (lang === 'ar' ? 'حفظ التعديل' : 'Save Changes') : (lang === 'ar' ? 'نشر التأمل' : 'Publish')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share Modal (iOS & WhatsApp / Facebook safe) */}
      {shareItem && (
        <div className="modal-backdrop" onClick={() => setShareItem(null)}>
          <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title"><Share2 size={18} /> {lang === 'ar' ? 'مشاركة التأمل' : 'Share Devotional'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShareItem(null)}><X size={18} /></button>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <div className="fw-bold text-sm">{shareItem.title}</div>
              <a
                className="btn btn-success"
                target="_blank"
                rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(`📖 ${shareItem.title}\n${getShareUrl(shareItem)}`)}`}
              >
                <MessageCircle size={16} />
                {lang === 'ar' ? 'واتساب — رابط مباشر' : 'WhatsApp — Direct Link'}
              </a>
              <a
                className="btn btn-outline"
                target="_blank"
                rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(getFullText(shareItem))}`}
              >
                📝 {lang === 'ar' ? 'واتساب — نص كامل' : 'WhatsApp — Full Text'}
              </a>
              <a
                className="btn btn-cyan"
                target="_blank"
                rel="noreferrer"
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getShareUrl(shareItem))}`}
              >
                Facebook Share
              </a>
              <div className="grid grid-2" style={{ gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => doCopy(getShareUrl(shareItem))}>
                  <Link2 size={14} /> {lang === 'ar' ? 'نسخ الرابط' : 'Copy Link'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => doCopy(getFullText(shareItem))}>
                  <Copy size={14} /> {lang === 'ar' ? 'نسخ النص الكامل' : 'Copy Full Text'}
                </button>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => nativeShare(shareItem, 'full')}>
                <Share2 size={15} /> {lang === 'ar' ? 'مشاركة الهاتف (iPhone/Android)' : 'Native Phone Share'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
