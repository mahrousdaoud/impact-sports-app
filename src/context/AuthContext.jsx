import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut
} from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { store } from '../lib/store';
import { buildPublicMember, buildPublicBirthday } from '../lib/firestoreUsers';
import { runAutoChecksForUser } from '../lib/autoReminders';
import {
  auth,
  db as firestoreDb,
  googleProvider,
  isFirebaseConfigured,
  SUPER_ADMIN_EMAILS
} from '../firebase';
import { generateShortCode, getDefaultAdminRoles } from '../lib/constants';

const AuthContext = createContext(null);
const SESSION_KEY = 'impact_session_uid_v1';

const buildSafePublicProfile = (u) => ({
  id: u.id,
  name: u.name || '',
  photo: u.photo || '',
  team: u.team || 'tota',
  shortCode: u.shortCode || '',
  isSuperAdmin: !!u.isSuperAdmin,
  isAdmin: !!u.isAdmin
});

const buildSafeBirthdayProfile = (u) => {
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

export function AuthProvider({ children }) {
  const [dbState, setDbState] = useState(() => store.getState());
  const [sessionUid, setSessionUid] = useState(() => localStorage.getItem(SESSION_KEY) || null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [firebaseProfile, setFirebaseProfile] = useState(null);
  const [livePublicMembers, setLivePublicMembers] = useState(null);
  const [livePublicBirthdays, setLivePublicBirthdays] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [toasts, setToasts] = useState([]);

  useEffect(() => store.subscribe((next) => setDbState({ ...next })), []);

  const toast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3600);
  };

  // Sync Firebase Auth user into Firestore users/{uid} + local reactive store cache
  const hydrateFirebaseUser = async (fbUser) => {
    if (!fbUser || !firestoreDb) {
      setFirebaseUser(null);
      setFirebaseProfile(null);
      return null;
    }
    setFirebaseUser(fbUser);
    const emailLower = (fbUser.email || '').toLowerCase();
    const isSuper = SUPER_ADMIN_EMAILS.includes(emailLower);

    try {
      const ref = doc(firestoreDb, 'users', fbUser.uid);
      const snap = await getDoc(ref);
      let profile;
      if (snap.exists()) {
        profile = { id: fbUser.uid, ...snap.data() };
        if (isSuper && !profile.isSuperAdmin) {
          profile = { ...profile, isSuperAdmin: true, isAdmin: true, status: 'approved', isBlocked: false };
          await setDoc(ref, { isSuperAdmin: true, isAdmin: true, status: 'approved', isBlocked: false }, { merge: true });
        }
      } else {
        // First time Google/Firebase user — create stub awaiting profile completion & approval gate
        profile = {
          id: fbUser.uid,
          email: emailLower,
          name: fbUser.displayName || emailLower.split('@')[0] || 'عضو جديد',
          photo: fbUser.photoURL || '',
          phone: '',
          whatsapp: '',
          sameAsPhone: true,
          dob: '',
          area: '',
          gender: 'male',
          team: 'tota',
          school: 'مدرسة IMPACT الرئيسية',
          shortCode: generateShortCode(fbUser.displayName || 'IM'),
          profileComplete: isSuper,
          status: isSuper ? 'approved' : 'pending',
          isSuperAdmin: isSuper,
          isAdmin: isSuper,
          isBlocked: false,
          authProvider: fbUser.providerData?.[0]?.providerId || 'google.com',
          adminRoles: isSuper
            ? {
                teamAdminTeams: ['tota', 'meshmesh', 'regala'],
                pledgeAdminTeams: ['tota', 'meshmesh', 'regala'],
                excuseAdminTeams: ['tota', 'meshmesh', 'regala'],
                isSchoolAdmin: true,
                isStoreAdmin: true,
                isDevotionalAdmin: true,
                isReportsAdmin: true
              }
            : getDefaultAdminRoles(),
          notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
          createdAt: new Date().toISOString()
        };
        await setDoc(ref, profile);
        if (profile.status === 'approved') {
          await setDoc(doc(firestoreDb, 'publicMembers', fbUser.uid), buildPublicMember(profile), { merge: true });
        }
      }
      if (profile.status === 'approved' && !profile.isBlocked) {
        setDoc(doc(firestoreDb, 'publicMembers', fbUser.uid), buildPublicMember(profile), { merge: true }).catch(() => {});
        const bday = buildPublicBirthday(profile);
        if (bday) setDoc(doc(firestoreDb, 'publicBirthdays', fbUser.uid), bday, { merge: true }).catch(() => {});
      }

      // Mirror into local store so existing pages stay reactive & consistent
      store.update((s) => {
        const rest = (s.users || []).filter((u) => u.id !== profile.id);
        return { ...s, users: [profile, ...rest] };
      });
      setFirebaseProfile(profile);
      localStorage.setItem(SESSION_KEY, profile.id);
      setSessionUid(profile.id);
      return profile;
    } catch (err) {
      console.error('Firestore hydrate error:', err);
      toast('تعذر تحميل بيانات الحساب من Firestore — تأكد من نشر firestore.rules', 'error');
      return null;
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return undefined;
    }
    // Handle Safari / mobile redirect result if used
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) return hydrateFirebaseUser(res.user);
        return null;
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await hydrateFirebaseUser(fbUser);
      } else {
        setFirebaseUser(null);
        setFirebaseProfile(null);
        setSessionUid(null);
        localStorage.removeItem(SESSION_KEY);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Live Firestore sync for real registered users (admins only per firestore.rules)
  useEffect(() => {
    if (!isFirebaseConfigured || !firestoreDb || !firebaseProfile) return undefined;
    const isAdmin =
      firebaseProfile.isSuperAdmin ||
      (firebaseProfile.status === 'approved' && !firebaseProfile.isBlocked && firebaseProfile.isAdmin);
    if (!isAdmin) return undefined;

    const unsub = onSnapshot(
      collection(firestoreDb, 'users'),
      (snap) => {
        const realUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        store.update((s) => ({ ...s, users: realUsers }));
      },
      (err) => {
        console.error('Firestore users sync error:', err);
        toast(
          'تعذر تحميل قائمة الأعضاء من Firebase — تأكد أن isSuperAdmin من نوع Boolean (true) وليس نصاً، وأن firestore.rules منشورة.',
          'error'
        );
      }
    );
    return () => unsub();
  }, [firebaseProfile?.id, firebaseProfile?.isSuperAdmin, firebaseProfile?.isAdmin, firebaseProfile?.status, firebaseProfile?.isBlocked]);

  // Live Firestore sync for publicMembers, publicBirthdays, notifications & khalwaLogs
  useEffect(() => {
    if (!isFirebaseConfigured || !firestoreDb || !firebaseProfile) return undefined;
    if (firebaseProfile.status !== 'approved' || firebaseProfile.isBlocked) return undefined;

    const unsubs = [];

    // 1. Safe public projections
    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'publicMembers'),
        (snap) => setLivePublicMembers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'publicBirthdays'),
        (snap) => setLivePublicBirthdays(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => {}
      )
    );

    // 2. Live notifications for this exact recipient
    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'notifications'), where('recipientId', '==', firebaseProfile.id)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          store.update((s) => ({ ...s, notifications: items }));
        },
        () => {}
      )
    );

    // 3. Live khalwaLogs (all for Super/General Admin, team-scoped for Team Leaders, own for Members)
    const isGeneral = !!firebaseProfile.isSuperAdmin || !!firebaseProfile.isAdmin;
    const teamAdminTeams = firebaseProfile.adminRoles?.teamAdminTeams || [];
    const khalwaQuery = isGeneral
      ? collection(firestoreDb, 'khalwaLogs')
      : teamAdminTeams.length > 0
        ? query(collection(firestoreDb, 'khalwaLogs'), where('team', 'in', teamAdminTeams.slice(0, 10)))
        : query(collection(firestoreDb, 'khalwaLogs'), where('userId', '==', firebaseProfile.id));

    unsubs.push(
      onSnapshot(
        khalwaQuery,
        (snap) => {
          const logs = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          store.update((s) => ({ ...s, khalwaLogs: logs }));
        },
        (err) => console.warn('khalwaLogs listener warning:', err?.message)
      )
    );

    // 4. Live Leaders (with photos) from Firebase Firestore
    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'leaders'),
        (snap) => {
          const leaders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          store.update((s) => ({ ...s, leaders }));
        },
        () => {}
      )
    );

    // 5. Live communityPosts (includes member-published Daily Verses with type === 'daily_verse')
    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'communityPosts'),
        (snap) => {
          const posts = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          store.update((s) => ({ ...s, communityPosts: posts }));
        },
        (err) => {
          console.error('communityPosts listener error:', err);
          toast('تعذر تحميل الآيات والمنشورات من Firebase — تأكد من نشر firestore.rules', 'error');
        }
      )
    );

    return () => unsubs.forEach((u) => u && u());
  }, [
    firebaseProfile?.id,
    firebaseProfile?.status,
    firebaseProfile?.isBlocked,
    firebaseProfile?.isSuperAdmin,
    firebaseProfile?.isAdmin,
    JSON.stringify(firebaseProfile?.adminRoles?.teamAdminTeams || [])
  ]);

  const currentUser = useMemo(() => {
    if (isFirebaseConfigured) {
      if (!firebaseProfile) return null;
      return (dbState.users || []).find((u) => u.id === firebaseProfile.id) || firebaseProfile;
    }
    if (!sessionUid) return null;
    return (dbState.users || []).find((u) => u.id === sessionUid) || null;
  }, [dbState.users, sessionUid, firebaseProfile]);

  const needsProfileCompletion = Boolean(
    currentUser &&
      !currentUser.isSuperAdmin &&
      (currentUser.profileComplete === false || !currentUser.phone || !currentUser.dob)
  );

  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      return hydrateFirebaseUser(cred.user);
    }
    const found = (store.getState().users || []).find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!found) {
      throw new Error('INVALID_CREDENTIALS');
    }
    localStorage.setItem(SESSION_KEY, found.id);
    setSessionUid(found.id);
    return found;
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      const err = new Error('FIREBASE_NOT_CONFIGURED');
      err.code = 'FIREBASE_NOT_CONFIGURED';
      throw err;
    }
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return await hydrateFirebaseUser(result.user);
    } catch (err) {
      // Fallback for iPhone Safari / in-app browsers that block popups
      if (
        err?.code === 'auth/popup-blocked' ||
        err?.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  };

  const quickDemoLogin = (userId) => {
    const found = (store.getState().users || []).find((u) => u.id === userId);
    if (!found) return null;
    localStorage.setItem(SESSION_KEY, found.id);
    setSessionUid(found.id);
    return found;
  };

  const register = async (payload) => {
    if (isFirebaseConfigured && auth && firestoreDb) {
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim().toLowerCase(),
        payload.password
      );
      const isSuper = SUPER_ADMIN_EMAILS.includes(payload.email.trim().toLowerCase());
      const profile = {
        id: cred.user.uid,
        email: payload.email.trim().toLowerCase(),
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
        status: isSuper ? 'approved' : 'pending',
        isSuperAdmin: isSuper,
        isAdmin: isSuper,
        isBlocked: false,
        authProvider: 'password',
        adminRoles: getDefaultAdminRoles(),
        notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(firestoreDb, 'users', cred.user.uid), profile);
      const bday = buildSafeBirthdayProfile(profile);
      if (profile.status === 'approved') {
        await setDoc(doc(firestoreDb, 'publicMembers', cred.user.uid), buildSafePublicProfile(profile));
        if (bday) await setDoc(doc(firestoreDb, 'publicBirthdays', cred.user.uid), bday);
      }
      store.update((s) => ({
        ...s,
        users: [profile, ...(s.users || []).filter((u) => u.id !== profile.id)]
      }));
      setFirebaseProfile(profile);
      localStorage.setItem(SESSION_KEY, profile.id);
      setSessionUid(profile.id);
      return profile;
    }

    const newUser = store.registerMember({ ...payload, profileComplete: true });
    localStorage.setItem(SESSION_KEY, newUser.id);
    setSessionUid(newUser.id);
    return newUser;
  };

  const completeGoogleProfile = async (payload) => {
    if (!currentUser) throw new Error('NO_USER');
    const updated = {
      ...currentUser,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      whatsapp: payload.sameAsPhone ? payload.phone.trim() : (payload.whatsapp || payload.phone).trim(),
      sameAsPhone: !!payload.sameAsPhone,
      dob: payload.dob,
      area: payload.area.trim(),
      gender: payload.gender,
      team: payload.team,
      school: payload.school || 'مدرسة IMPACT الرئيسية',
      photo: payload.photo || currentUser.photo || '',
      profileComplete: true
    };
    if (isFirebaseConfigured && firestoreDb) {
      await setDoc(doc(firestoreDb, 'users', currentUser.id), updated, { merge: true });
      const bday = buildSafeBirthdayProfile(updated);
      if (updated.status === 'approved') {
        await setDoc(doc(firestoreDb, 'publicMembers', currentUser.id), buildSafePublicProfile(updated), { merge: true });
        if (bday) await setDoc(doc(firestoreDb, 'publicBirthdays', currentUser.id), bday, { merge: true });
      }
    }
    store.update((s) => ({
      ...s,
      users: (s.users || []).map((u) => (u.id === updated.id ? updated : u))
    }));
    if (isFirebaseConfigured) setFirebaseProfile(updated);
    return updated;
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await fbSignOut(auth).catch(() => {});
    }
    localStorage.removeItem(SESSION_KEY);
    setSessionUid(null);
    setFirebaseUser(null);
    setFirebaseProfile(null);
  };

  // Permission helpers
  const perms = useMemo(() => {
    const u = currentUser;
    const isApproved = !!u && u.status === 'approved' && !u.isBlocked;
    const isSuperAdmin = isApproved && !!u.isSuperAdmin;
    const isGeneralAdmin = isSuperAdmin || (isApproved && !!u.isAdmin);
    const roles = u?.adminRoles || {};
    const teamAdminTeams = roles.teamAdminTeams || [];
    const excuseAdminTeams = roles.excuseAdminTeams || [];
    const pledgeAdminTeams = roles.pledgeAdminTeams || [];
    const isSchoolAdmin = isGeneralAdmin || (isApproved && !!roles.isSchoolAdmin);
    const isStoreAdmin = isGeneralAdmin || (isApproved && !!roles.isStoreAdmin);
    const isDevotionalAdmin = isGeneralAdmin || (isApproved && !!roles.isDevotionalAdmin);
    const isReportsAdmin = isGeneralAdmin || (isApproved && !!roles.isReportsAdmin);

    const canManageTeam = (teamId) => isGeneralAdmin || (isApproved && teamAdminTeams.includes(teamId));
    const canManageExcuses = (teamId) =>
      isGeneralAdmin || (isApproved && (excuseAdminTeams.includes(teamId) || teamAdminTeams.includes(teamId)));
    const hasAnyAdminAccess =
      isSuperAdmin ||
      isGeneralAdmin ||
      teamAdminTeams.length > 0 ||
      excuseAdminTeams.length > 0 ||
      pledgeAdminTeams.length > 0 ||
      isSchoolAdmin ||
      isStoreAdmin ||
      isDevotionalAdmin ||
      isReportsAdmin;

    return {
      isApproved,
      isSuperAdmin,
      isGeneralAdmin,
      teamAdminTeams,
      excuseAdminTeams,
      pledgeAdminTeams,
      isSchoolAdmin,
      isStoreAdmin,
      isDevotionalAdmin,
      isReportsAdmin,
      canManageTeam,
      canManageExcuses,
      hasAnyAdminAccess
    };
  }, [currentUser]);

  const publicMembers = useMemo(
    () => (isFirebaseConfigured && livePublicMembers ? livePublicMembers : store.getPublicMembers()),
    [livePublicMembers, dbState.users]
  );
  const publicBirthdays = useMemo(
    () => (isFirebaseConfigured && livePublicBirthdays ? livePublicBirthdays : store.getPublicBirthdays()),
    [livePublicBirthdays, dbState.users]
  );

  // Automatic daily notifications: Christian feasts/New Year, Khulwa reminder, Quiz reminder, and Admin summary
  useEffect(() => {
    if (!currentUser || !perms.isApproved) return;
    if (isFirebaseConfigured && livePublicMembers === null) return;
    const timer = setTimeout(() => {
      runAutoChecksForUser({ currentUser, db: store.getState(), publicMembers }).catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [currentUser?.id, perms.isApproved, livePublicMembers]);

  return (
    <AuthContext.Provider
      value={{
        db: dbState,
        currentUser,
        firebaseUser,
        authLoading,
        needsProfileCompletion,
        perms,
        publicMembers,
        publicBirthdays,
        login,
        loginWithGoogle,
        quickDemoLogin,
        register,
        completeGoogleProfile,
        logout,
        toast,
        toasts
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
