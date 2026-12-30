import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { store } from './store';
import { getTeamName } from './constants';

export async function sendNotificationsRemote(recipientIds = [], payload = {}) {
  const unique = Array.from(new Set((recipientIds || []).filter(Boolean)));
  if (unique.length === 0) return [];
  const now = new Date().toISOString();
  const notifs = unique.map((recipientId) => ({
    id: store.uid('nt'),
    recipientId,
    type: payload.type || 'info',
    title: payload.title || 'IMPACT',
    body: payload.body || '',
    link: payload.link || '/',
    read: false,
    createdAt: now
  }));

  // Update local reactive store
  store.update((s) => ({
    ...s,
    notifications: [...notifs, ...(s.notifications || [])]
  }));

  // Persist each notification to Firebase Firestore so recipients see it LIVE!
  if (isFirebaseConfigured && firestoreDb) {
    await Promise.all(
      notifs.map((n) =>
        setDoc(doc(firestoreDb, 'notifications', n.id), n).catch((err) => {
          console.error('Failed to write notification:', err);
        })
      )
    );
  }

  // Trigger free OneSignal Web Push if configured
  store.trySendWebPush({
    title: payload.title,
    message: payload.body,
    url: payload.link || '/',
    targetUserIds: unique
  });

  return notifs;
}

export async function logKhalwaAndNotifyRemote({ currentUser, publicMembers = [], devotionalId = '', dateStr }) {
  const date = dateStr || new Date().toISOString().slice(0, 10);
  const entry = {
    id: store.uid('kl'),
    userId: currentUser.id,
    userName: currentUser.name,
    team: currentUser.team,
    date,
    createdAt: new Date().toISOString(),
    devotionalId
  };

  // Update local state immediately
  store.update((s) => ({
    ...s,
    khalwaLogs: [entry, ...(s.khalwaLogs || []).filter((l) => l.id !== entry.id)]
  }));

  // Persist directly to Firebase Firestore so Team Leaders / General Admin / Super Admin see it LIVE!
  if (isFirebaseConfigured && firestoreDb) {
    await setDoc(doc(firestoreDb, 'khalwaLogs', entry.id), entry);
  }

  // Collect ALL real recipients: Team Leaders of this team + General Admins + Super Admins
  const pool = [...(publicMembers || []), ...(store.getState().users || [])];
  const recipientSet = new Set();
  pool.forEach((m) => {
    if (!m?.id || m.id === currentUser.id) return;
    const isTeamLeader =
      (Array.isArray(m.teamAdminTeams) && m.teamAdminTeams.includes(currentUser.team)) ||
      (Array.isArray(m.adminRoles?.teamAdminTeams) && m.adminRoles.teamAdminTeams.includes(currentUser.team));
    if (m.isSuperAdmin || m.isAdmin || isTeamLeader) {
      recipientSet.add(m.id);
    }
  });

  const recipients = Array.from(recipientSet);
  if (recipients.length > 0) {
    await sendNotificationsRemote(recipients, {
      type: 'khalwa',
      title: `📖 خلوة اليوم — ${getTeamName(currentUser.team, 'ar')}`,
      body: `${currentUser.name} أخد خلوته اليوم! 🔥`,
      link: '/admin?tab=khalwa'
    });
  }

  return { entry, notifiedCount: recipients.length };
}

export async function markNotifReadRemote(notifId) {
  store.update((s) => ({
    ...s,
    notifications: (s.notifications || []).map((x) => (x.id === notifId ? { ...x, read: true } : x))
  }));
  if (isFirebaseConfigured && firestoreDb) {
    await updateDoc(doc(firestoreDb, 'notifications', notifId), { read: true }).catch(() => {});
  }
}

export async function markAllNotifsReadRemote(notifs = []) {
  const unread = (notifs || []).filter((n) => !n.read);
  const unreadIds = new Set(unread.map((n) => n.id));
  store.update((s) => ({
    ...s,
    notifications: (s.notifications || []).map((x) => (unreadIds.has(x.id) ? { ...x, read: true } : x))
  }));
  if (isFirebaseConfigured && firestoreDb) {
    await Promise.all(
      unread.map((n) => updateDoc(doc(firestoreDb, 'notifications', n.id), { read: true }).catch(() => {}))
    );
  }
}
