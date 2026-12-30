import React, { useMemo, useState } from 'react';
import { Camera, Plus, Trash2, Video, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { store } from '../lib/store';
import { compressImageSafe, getYouTubeEmbedUrl, getGoogleDrivePreviewUrl } from '../lib/media';
import { ReactionBar } from '../components/ReactionBar';

export function Memories() {
  const { db, currentUser, perms, toast } = useAuth();
  const { lang } = useThemeLang();
  const [yearFilter, setYearFilter] = useState('all');
  const [lightbox, setLightbox] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', eventName: '', year: String(new Date().getFullYear()), caption: '', videoUrl: '' });
  const [uploadedImages, setUploadedImages] = useState([]);

  const years = useMemo(() => {
    const s = new Set((db.memories || []).map((m) => String(m.year || '2026')));
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [db.memories]);

  const list = (db.memories || []).filter((m) => yearFilter === 'all' || String(m.year) === yearFilter);

  const handleMultiImages = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;
    try {
      const urls = [];
      for (const f of files) {
        urls.push(await compressImageSafe(f, { maxWidth: 1024, maxHeight: 1024, quality: 0.72 }));
      }
      setUploadedImages((p) => [...p, ...urls]);
      toast(lang === 'ar' ? `تم تجهيز ${urls.length} صورة بنجاح` : `${urls.length} images ready`, 'success');
    } catch {
      toast(lang === 'ar' ? 'تعذر ضغط إحدى الصور' : 'Image compression failed', 'error');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const items = [];
    if (form.videoUrl.trim()) {
      items.push({
        id: store.uid('mem'),
        title: form.title || 'فيديو من الذكريات',
        eventName: form.eventName || 'ألبوم عام',
        year: form.year,
        type: 'video',
        url: form.videoUrl.trim(),
        caption: form.caption,
        authorId: currentUser.id,
        reactions: {},
        createdAt: new Date().toISOString()
      });
    }
    uploadedImages.forEach((url, idx) => {
      items.push({
        id: store.uid('mem'),
        title: form.title ? `${form.title}${uploadedImages.length > 1 ? ` (${idx + 1})` : ''}` : 'صورة ذكرى',
        eventName: form.eventName || 'ألبوم عام',
        year: form.year,
        type: 'image',
        url,
        caption: form.caption,
        authorId: currentUser.id,
        reactions: {},
        createdAt: new Date().toISOString()
      });
    });
    if (!items.length) {
      toast(lang === 'ar' ? 'ارفع صورة أو أضف رابط فيديو YouTube / Drive' : 'Upload images or add a video link', 'error');
      return;
    }
    store.update((s) => ({ ...s, memories: [...items, ...(s.memories || [])] }));
    setForm({ title: '', eventName: '', year: String(new Date().getFullYear()), caption: '', videoUrl: '' });
    setUploadedImages([]);
    setShowAdd(false);
    toast(lang === 'ar' ? 'تمت الإضافة لألبوم الذكريات!' : 'Added to Memories!', 'success');
  };

  const toggleReaction = (id, emoji) => {
    store.update((s) => ({
      ...s,
      memories: s.memories.map((m) => {
        if (m.id !== id) return m;
        const next = { ...(m.reactions || {}) };
        const arr = new Set(next[emoji] || []);
        if (arr.has(currentUser.id)) arr.delete(currentUser.id);
        else arr.add(currentUser.id);
        next[emoji] = Array.from(arr);
        return { ...m, reactions: next };
      })
    }));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
              <Camera size={22} color="var(--brand-orange)" />
              {lang === 'ar' ? 'ألبوم الذكريات' : 'Memories Gallery'}
            </h2>
            <p className="muted text-sm" style={{ margin: '4px 0 0' }}>
              {lang === 'ar' ? 'صور متعددة + تشغيل مباشر لروابط YouTube و Google Drive' : 'Multi-photo upload + YouTube & Google Drive embeds'}
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <select className="select" style={{ width: 'auto' }} value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="all">{lang === 'ar' ? 'كل السنوات' : 'All Years'}</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <Plus size={16} /> {lang === 'ar' ? 'رفع ذكرى' : 'Upload Memory'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-3">
        {list.map((m) => {
          const yt = m.type === 'video' ? getYouTubeEmbedUrl(m.url) : null;
          const gd = m.type === 'video' ? getGoogleDrivePreviewUrl(m.url) : null;
          const embed = yt || gd;
          return (
            <div key={m.id} className="card" style={{ padding: 12 }}>
              <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 10, background: '#000' }}>
                {m.type === 'video' ? (
                  embed ? (
                    <iframe src={embed} title={m.title} style={{ width: '100%', height: 210, border: 0 }} allowFullScreen />
                  ) : (
                    <a href={m.url} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ width: '100%', height: 180 }}>
                      <Video size={20} /> {lang === 'ar' ? 'فتح الفيديو' : 'Open Video'}
                    </a>
                  )
                ) : (
                  <img
                    src={m.url}
                    alt={m.title}
                    onClick={() => setLightbox(m)}
                    style={{ width: '100%', height: 210, objectFit: 'cover', cursor: 'zoom-in' }}
                  />
                )}
              </div>
              <div className="row-between" style={{ marginBottom: 4 }}>
                <span className="badge badge-info">{m.eventName} • {m.year}</span>
                {(perms.isGeneralAdmin || m.authorId === currentUser.id) && (
                  <button
                    className="btn btn-ghost btn-icon"
                    style={{ width: 28, height: 28, color: 'var(--danger)' }}
                    onClick={() => store.update((s) => ({ ...s, memories: s.memories.filter((x) => x.id !== m.id) }))}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="fw-bold text-sm">{m.title}</div>
              {m.caption && <div className="text-xs muted" style={{ margin: '4px 0 8px' }}>{m.caption}</div>}
              <ReactionBar compact reactions={m.reactions} onToggle={(emoji) => toggleReaction(m.id, emoji)} />
            </div>
          );
        })}
      </div>

      {lightbox && (
        <div className="modal-backdrop" onClick={() => setLightbox(null)}>
          <div style={{ maxWidth: '92vw', maxHeight: '90vh', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <button className="btn btn-danger btn-icon" onClick={() => setLightbox(null)} style={{ position: 'absolute', top: 10, insetInlineEnd: 10 }}>
              <X size={18} />
            </button>
            <img src={lightbox.url} alt={lightbox.title} style={{ maxHeight: '82vh', maxWidth: '90vw', borderRadius: 16 }} />
          </div>
        </div>
      )}

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h3 className="card-title">{lang === 'ar' ? 'إضافة صور أو فيديو' : 'Add Photos or Video'}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="stack">
              <div className="grid grid-2">
                <input className="input" placeholder={lang === 'ar' ? 'اسم الحدث / الألبوم' : 'Event Name'} value={form.eventName} onChange={(e) => setForm((p) => ({ ...p, eventName: e.target.value }))} />
                <input className="input" placeholder={lang === 'ar' ? 'السنة' : 'Year'} value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} />
              </div>
              <input className="input" placeholder={lang === 'ar' ? 'عنوان الصورة / الفيديو' : 'Title'} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              <textarea className="textarea" placeholder={lang === 'ar' ? 'وصف قصير' : 'Caption'} value={form.caption} onChange={(e) => setForm((p) => ({ ...p, caption: e.target.value }))} />
              <input className="input" placeholder={lang === 'ar' ? 'رابط YouTube أو Google Drive (اختياري)' : 'YouTube or Google Drive URL'} value={form.videoUrl} onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))} />
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                <Camera size={16} />
                {uploadedImages.length > 0
                  ? (lang === 'ar' ? `تم تجهيز ${uploadedImages.length} صورة` : `${uploadedImages.length} photos ready`)
                  : (lang === 'ar' ? 'اختيار صور متعددة (تُضغط تلقائياً للآيفون)' : 'Select multiple photos')}
                <input type="file" accept="image/*" multiple hidden onChange={handleMultiImages} />
              </label>
              <button type="submit" className="btn btn-primary">{lang === 'ar' ? 'نشر في الألبوم' : 'Publish'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
