import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { store } from './store';

export const buildPublicMember = (u) => ({
  id: u.id,
  name: u.name || '',
  photo: u.photo || '',
  team: u.team || 'tota',
  shortCode: u.shortCode || '',
  isSuperAdmin: !!u.isSuperAdmin,
  isAdmin: !!u.isAdmin,
  teamAdminTeams: Array.isArray(u.adminRoles?.teamAdminTeams) ? u.adminRoles.teamAdminTeams : []
});

export const buildPublicBirthday = (u) => {
  if (!u.dob) return null;
  const d = new Date(u.dob);
  if (Number.isNaN(d.getTime())) return null;
  return {
    id: u.id,
    name: u.name || '',
    photo: u.photo || '',
    team: u.team || 'tota',
    month: d.getMonth() + 1,
    day: d.getDate()
  };
};

export function normalizeWaPhone(phone = '') {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return `2${digits}`;
  return digits;
}

export function buildWhatsAppUrl({ phone = '', text = '' }) {
  const waNum = normalizeWaPhone(phone);
  const encoded = encodeURIComponent(text || '');
  return waNum ? `https://wa.me/${waNum}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export async function updateUserAndSync(user, patch) {
  const updated = { ...user, ...patch };
  store.update((s) => ({
    ...s,
    users: (s.users || []).map((u) => (u.id === user.id ? updated : u))
  }));

  if (isFirebaseConfigured && firestoreDb) {
    await setDoc(doc(firestoreDb, 'users', user.id), patch, { merge: true });
    if (updated.status === 'approved' && !updated.isBlocked) {
      await setDoc(doc(firestoreDb, 'publicMembers', user.id), buildPublicMember(updated), { merge: true });
      const bday = buildPublicBirthday(updated);
      if (bday) {
        await setDoc(doc(firestoreDb, 'publicBirthdays', user.id), bday, { merge: true });
      }
    }
  }
  return updated;
}

export async function deleteUserAndSync(userId) {
  store.update((s) => ({
    ...s,
    users: (s.users || []).filter((u) => u.id !== userId),
    attendance: (s.attendance || []).filter((a) => a.userId !== userId),
    rsvps: (s.rsvps || []).filter((r) => r.userId !== userId),
    excuses: (s.excuses || []).filter((e) => e.userId !== userId),
    khalwaLogs: (s.khalwaLogs || []).filter((k) => k.userId !== userId),
    followUpNotes: (s.followUpNotes || []).filter((n) => n.userId !== userId),
    notifications: (s.notifications || []).filter((n) => n.recipientId !== userId)
  }));

  if (isFirebaseConfigured && firestoreDb) {
    await deleteDoc(doc(firestoreDb, 'users', userId));
    await deleteDoc(doc(firestoreDb, 'publicMembers', userId)).catch(() => {});
    await deleteDoc(doc(firestoreDb, 'publicBirthdays', userId)).catch(() => {});
  }
}
