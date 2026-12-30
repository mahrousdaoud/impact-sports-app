// Unified Clean Production Store for IMPACT Youth Sports School
// ZERO fake/dummy users, ZERO fake meetings, ZERO fake attendance!
import { generateShortCode, getDefaultAdminRoles, ATTENDANCE_POINTS } from './constants';

const LEGACY_KEYS = ['impact_youth_sports_db_v1'];
const STORAGE_KEY = 'impact_youth_sports_db_v2_clean';

export const makeEmptyData = () => ({
  users: [],
  meetings: [],
  attendance: [],
  devotionals: [],
  khalwaLogs: [],
  prayers: [],
  communityPosts: [],
  polls: [],
  meetingTasks: [],
  rsvps: [],
  excuses: [],
  tournaments: [],
  drills: [],
  memories: [],
  quizzes: [],
  mediaLibrary: [],
  reports: [],
  leaders: [],
  schools: [],
  birthdayWishes: [],
  followUpNotes: [],
  notifications: []
});

class ImpactStore {
  constructor() {
    this.listeners = new Set();
    this.purgeLegacyKeys();
    this.state = this.load();
  }

  purgeLegacyKeys() {
    try {
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { ...makeEmptyData(), ...parsed };
        }
      }
    } catch {
      // ignore corrupted storage
    }
    const empty = makeEmptyData();
    this.saveRaw(empty);
    return empty;
  }

  saveRaw(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Storage quota warning:', e);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.saveRaw(this.state);
    this.listeners.forEach((fn) => fn(this.state));
  }

  update(mutator) {
    const next = mutator({ ...this.state });
    if (next) this.state = next;
    this.emit();
    return this.state;
  }

  uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  // Public Safe Projections (mirrors firestore.rules strict privacy)
  getPublicMembers() {
    return (this.state.users || [])
      .filter((u) => u.status === 'approved' && !u.isBlocked)
      .map((u) => ({
        id: u.id,
        name: u.name,
        photo: u.photo || '',
        team: u.team,
        shortCode: u.shortCode || '',
        isSuperAdmin: !!u.isSuperAdmin,
        isAdmin: !!u.isAdmin
      }));
  }

  getPublicMember(id) {
    return this.getPublicMembers().find((m) => m.id === id) || null;
  }

  getPublicBirthdays() {
    return (this.state.users || [])
      .filter((u) => u.status === 'approved' && !u.isBlocked && u.dob)
      .map((u) => {
        const d = new Date(u.dob);
        if (Number.isNaN(d.getTime())) return null;
        return {
          id: u.id,
          name: u.name,
          photo: u.photo || '',
          team: u.team,
          month: d.getMonth() + 1,
          day: d.getDate()
        };
      })
      .filter(Boolean);
  }

  addNotification({ recipientId, type = 'info', title, body, link = '/' }) {
    if (!recipientId) return;
    const notif = {
      id: this.uid('nt'),
      recipientId,
      type,
      title,
      body,
      link,
      read: false,
      createdAt: new Date().toISOString()
    };
    this.update((s) => ({
      ...s,
      notifications: [notif, ...(s.notifications || [])]
    }));
    this.trySendWebPush({ title, message: body, url: link, targetUserIds: [recipientId] });
  }

  notifyMany(recipientIds, payload) {
    const unique = Array.from(new Set(recipientIds.filter(Boolean)));
    if (unique.length === 0) return;
    const now = new Date().toISOString();
    const newNotifs = unique.map((recipientId) => ({
      id: this.uid('nt'),
      recipientId,
      type: payload.type || 'info',
      title: payload.title,
      body: payload.body,
      link: payload.link || '/',
      read: false,
      createdAt: now
    }));
    this.update((s) => ({
      ...s,
      notifications: [...newNotifs, ...(s.notifications || [])]
    }));
    this.trySendWebPush({
      title: payload.title,
      message: payload.body,
      url: payload.link || '/',
      targetUserIds: unique
    });
  }

  async trySendWebPush({ title, message, url, targetUserIds = [], sendToAll = false }) {
    if (!import.meta.env.VITE_ONESIGNAL_APP_ID) return;
    try {
      await fetch('/api/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, message, url, targetUserIds, sendToAll })
      });
    } catch {
      // silent fallback
    }
  }

  getTeamLeaderIds(teamId) {
    return (this.state.users || [])
      .filter(
        (u) =>
          u.status === 'approved' &&
          !u.isBlocked &&
          (u.isSuperAdmin ||
            u.isAdmin ||
            (u.adminRoles?.teamAdminTeams || []).includes(teamId))
      )
      .map((u) => u.id);
  }

  getSuperAndGeneralAdminIds() {
    return (this.state.users || [])
      .filter((u) => u.status === 'approved' && !u.isBlocked && (u.isSuperAdmin || u.isAdmin))
      .map((u) => u.id);
  }

  registerMember(payload) {
    const existing = this.state.users.find(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (existing) {
      throw new Error('EMAIL_EXISTS');
    }
    const newUser = {
      id: this.uid('u'),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      whatsapp: payload.sameAsPhone ? payload.phone.trim() : (payload.whatsapp || payload.phone).trim(),
      sameAsPhone: !!payload.sameAsPhone,
      dob: payload.dob,
      area: payload.area.trim(),
      gender: payload.gender,
      team: payload.team,
      school: payload.school || 'مدرسة IMPACT الرئيسية',
      photo: payload.photo || '',
      shortCode: generateShortCode(payload.name),
      profileComplete: true,
      status: 'pending',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: getDefaultAdminRoles(),
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: new Date().toISOString()
    };
    this.update((s) => ({ ...s, users: [newUser, ...s.users] }));
    this.notifyMany(this.getSuperAndGeneralAdminIds(), {
      type: 'access',
      title: 'طلب انضمام جديد',
      body: `${newUser.name} طلب الانضمام وينتظر موافقتك.`,
      link: '/admin?tab=access'
    });
    return newUser;
  }

  getMemberPoints(userId) {
    return (this.state.attendance || [])
      .filter((a) => a.userId === userId && a.status === 'present')
      .reduce((sum, a) => sum + (Number(a.points) || ATTENDANCE_POINTS), 0);
  }

  getKhalwaStreak(userId) {
    const logs = (this.state.khalwaLogs || [])
      .filter((l) => l.userId === userId)
      .map((l) => l.date);
    const uniqueDates = new Set(logs);
    if (uniqueDates.size === 0) return 0;
    let streak = 0;
    const cursor = new Date();
    const todayStr = cursor.toISOString().slice(0, 10);
    if (!uniqueDates.has(todayStr)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (uniqueDates.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  resetDemoData() {
    const empty = makeEmptyData();
    this.state = empty;
    this.emit();
    return empty;
  }
}

export const store = new ImpactStore();
