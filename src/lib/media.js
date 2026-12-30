// Safari / iOS / Lockdown Mode Safe Media & File Helper
// ZERO FileReader usage! Uses createObjectURL + Canvas + arrayBuffer().
import { MAX_FILE_BYTES } from './constants';

function uint8ToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

/**
 * Compress an image file safely without FileReader.
 * Returns a JPEG data URL optimized for Firestore storage (typically 40KB–180KB).
 */
export async function compressImageSafe(file, { maxWidth = 1024, maxHeight = 1024, quality = 0.72 } = {}) {
  if (!file) throw new Error('No file selected');
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    let { width, height } = img;
    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    // If still too large for Firestore, reduce quality & dimensions
    let attempts = 0;
    let q = quality;
    while (dataUrl.length * 0.75 > MAX_FILE_BYTES && attempts < 4) {
      q = Math.max(0.35, q - 0.12);
      dataUrl = canvas.toDataURL('image/jpeg', q);
      attempts++;
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Convert any small file (<= 650KB) to a data URL safely without FileReader.
 */
export async function fileToSafeDataUrl(file) {
  if (!file) throw new Error('No file selected');
  if (file.type && file.type.startsWith('image/')) {
    return compressImageSafe(file);
  }
  if (file.size > MAX_FILE_BYTES) {
    const err = new Error('FILE_TOO_LARGE');
    err.code = 'FILE_TOO_LARGE';
    err.maxBytes = MAX_FILE_BYTES;
    throw err;
  }
  const buffer = await file.arrayBuffer();
  const base64 = uint8ToBase64(new Uint8Array(buffer));
  const mime = file.type || 'application/octet-stream';
  return `data:${mime};base64,${base64}`;
}

/**
 * Guaranteed cross-platform copy to clipboard (iOS Safari fallback).
 */
export async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Extract YouTube embed URL from standard, short, or shorts URLs.
 */
export function getYouTubeEmbedUrl(url = '') {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m && m[1]) return `https://www.youtube.com/embed/${m[1]}`;
  }
  return null;
}

/**
 * Convert Google Drive share URL to embeddable preview URL.
 */
export function getGoogleDrivePreviewUrl(url = '') {
  if (!url || !url.includes('drive.google.com')) return null;
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) return `https://drive.google.com/file/d/${m[1]}/preview`;
  return null;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidExternalUrl(url = '') {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
