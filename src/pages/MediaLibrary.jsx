import React, { useState } from 'react';
import { Music, BookMarked, Plus, Copy, ExternalLink, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { copyTextSafe, getYouTubeEmbedUrl } from '../lib/media';

export function MediaLibrary() {
  const { db, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [tab, setTab] = useState('hymn');
  const [showAdd, setShowAdd] = useState(false);
  const [reading, setReading] = useState(null);
  const [form, setForm] = useState({ type: 'hymn', title: '', category: '', lyrics: '', url: '' });

  const items = (db.mediaLibrary || []).filter((m) => m.type === tab);

  const addItem = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    store.update((s) => ({
      ...s,
      mediaLibrary: [{ id: store.uid('ml'), ...form, createdAt: new Date().toISOString() }, ...(s.mediaLibrary || [])]
    }));
    setForm({ type: tab, title: '', category: '', lyrics: '', url: '' });
    setShowAdd(false);
    toast(lang === 'ar' ? 'تمت الإضافة للمكتبة' : 'Added to library!', 'success');
  };

  const copyLyrics = async (text) => {
    const ok = await copyTextSafe(text);
    toast(ok ? (lang === 'ar' ? 'تم نسخ الكلمات!' : 'Lyrics copied!') : 'Copy failed', ok ? 'success' : 'error');
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div className="chip-bar">
            <button className={`chip ${tab === 'hymn' ? 'active' : ''}`} onClick={() => setTab('hymn')}>
              <Music size={14} style={{ display: 'inline' }} /> {lang === 'ar' ? 'مكتبة الترانيم' : 'Hymns'}
            </button>
            <button className={`chip ${tab === 'course' ? 'active' : ''}`} onClick={() => setTab('course')}>
              <BookMarked size={14} style={{ display: 'inline' }} /> {lang === 'ar' ? 'الكورسات والتلمذة' : 'Courses & Discipleship'}
            </button>
          </div>
          {perms.hasAnyAdminAccess && (
            <button className="btn btn-primary btn-sm" onClick={() => { setForm({ type: tab, title: '', category: '', lyrics: '', url: '' }); setShowAdd(true); }}>
              <Plus size={15} /> {lang === 'ar' ? 'إضافة جديد' : 'Add New'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-2">
        {items.map((item) => {
          const yt = item.url ? getYouTubeEmbedUrl(item.url) : null;
          return (
            <div key={item.id} className="card stack" style={{ gap: 10 }}>
              <div className="row-between">
                <span className="badge badge-primary">{item.category || (tab === 'hymn' ? 'ترنيمة' : 'كورس')}</span>
                {perms.isGeneralAdmin && (
                  <button
                    className="btn btn-ghost btn-icon"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => store.update((s) => ({ ...s, mediaLibrary: s.mediaLibrary.filter((x) => x.id !== item.id) }))}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <h3 style={{ margin: 0, fontWeight: 900 }}>{item.title}</h3>
              {yt && (
                <div style={{ borderRadius: 12, overflow: 'hidden' }}>
                  <iframe src={yt} title={item.title} style={{ width: '100%', height: 210, border: 0 }} allowFullScreen />
                </div>
              )}
              {item.lyrics && (
                <p className="text-sm muted" style={{ whiteSpace: 'pre-wrap', margin: 0, maxHeight: 150, overflow: 'hidden' }}>
                  {item.lyrics}
                </p>
              )}
              <div className="row" style={{ gap: 8 }}>
                {item.lyrics && (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={() => setReading(item)}>
                      {lang === 'ar' ? 'قراءة كاملة' : 'Full View'}
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={() => copyLyrics(item.lyrics)}>
                      <Copy size={13} /> {lang === 'ar' ? 'نسخ' : 'Copy'}
                    </button>
                  </>
                )}
                {item.url && !yt && (
                  <a href={item.url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                    <ExternalLink size={13} /> {lang === 'ar' ? 'فتح الرابط' : 'Open Link'}
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {reading && (
        <div className="modal-backdrop" onClick={() => setReading(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{reading.title}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setReading(null)}><X size={18} /></button>
            </div>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 2, fontSize: '1.05rem', fontWeight: 600 }}>
              {reading.lyrics}
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}>
              <button className="btn btn-primary btn-sm" onClick={() => copyLyrics(reading.lyrics)}>
                <Copy size={14} /> {lang === 'ar' ? 'نسخ الكلمات' : 'Copy Lyrics'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إضافة إلى المكتبة' : 'Add Item'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={addItem} className="stack">
              <input className="input" required placeholder={lang === 'ar' ? 'العنوان' : 'Title'} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              <input className="input" placeholder={lang === 'ar' ? 'التصنيف' : 'Category'} value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
              <textarea className="textarea" rows={5} placeholder={lang === 'ar' ? 'كلمات الترنيمة أو وصف الكورس' : 'Lyrics or description'} value={form.lyrics} onChange={(e) => setForm((p) => ({ ...p, lyrics: e.target.value }))} />
              <input className="input" placeholder="YouTube / PDF URL (optional)" value={form.url} onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))} />
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'حفظ' : 'Save'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
