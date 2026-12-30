import { doc, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { store } from './store';

const buildPublicMember = (u) => ({
  id: u.id,
  name: u.name || '',
  photo: u.photo || '',
  team: u.team || 'tota',
  shortCode: u.shortCode || '',
  isSuperAdmin: !!u.isSuperAdmin,
  isAdmin: !!u.isAdmin
});

const buildPublicBirthday = (u) => {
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

export async function updateUserAndSync(user, patch) {
  const updated = { ...user, ...patch };
  // Update local reactive store immediately
  store.update((s) => ({
    ...s,
    users: (s.users || []).map((u) => (u.id === user.id ? updated : u))
  }));

  // Persist to Firebase Firestore when connected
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
