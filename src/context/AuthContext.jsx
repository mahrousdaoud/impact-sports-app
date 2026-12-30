import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { store } from '../lib/store';

const AuthContext = createContext(null);
const SESSION_KEY = 'impact_session_uid_v1';

export function AuthProvider({ children }) {
  const [dbState, setDbState] = useState(() => store.getState());
  const [sessionUid, setSessionUid] = useState(() => localStorage.getItem(SESSION_KEY) || null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => store.subscribe((next) => setDbState({ ...next })), []);

  const currentUser = useMemo(() => {
    if (!sessionUid) return null;
    return (dbState.users || []).find((u) => u.id === sessionUid) || null;
  }, [dbState.users, sessionUid]);

  const toast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3400);
  };

  const login = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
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

  const quickDemoLogin = (userId) => {
    const found = (store.getState().users || []).find((u) => u.id === userId);
    if (!found) return null;
    localStorage.setItem(SESSION_KEY, found.id);
    setSessionUid(found.id);
    return found;
  };

  const register = (payload) => {
    const newUser = store.registerMember(payload);
    localStorage.setItem(SESSION_KEY, newUser.id);
    setSessionUid(newUser.id);
    return newUser;
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setSessionUid(null);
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

  const publicMembers = useMemo(() => store.getPublicMembers(), [dbState.users]);
  const publicBirthdays = useMemo(() => store.getPublicBirthdays(), [dbState.users]);

  return (
    <AuthContext.Provider
      value={{
        db: dbState,
        currentUser,
        perms,
        publicMembers,
        publicBirthdays,
        login,
        quickDemoLogin,
        register,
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
