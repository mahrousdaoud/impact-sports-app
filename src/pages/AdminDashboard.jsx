import React from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck, UserCheck, CalendarCheck, BellRing, MailCheck,
  ClipboardCheck, Users, GraduationCap, HardDriveDownload, Crown, BookOpen
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeLang } from '../context/ThemeLangContext';
import { AdminAccess } from './admin/AdminAccess';
import { AdminRoles } from './admin/AdminRoles';
import { TodayKhalwaPanel } from '../components/TodayKhalwaPanel';
import { AdminAttendance } from './admin/AdminAttendance';
import { AdminFollowUpRadar } from './admin/AdminFollowUpRadar';
import { AdminExcuses } from './admin/AdminExcuses';
import { AdminAvailability } from './admin/AdminAvailability';
import { AdminStudents } from './admin/AdminStudents';
import { AdminSchools } from './admin/AdminSchools';
import { AdminBackupSummary } from './admin/AdminBackupSummary';

export function AdminDashboard() {
  const { perms, db } = useAuth();
  const { lang } = useThemeLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'attendance';
  const initialQuery = searchParams.get('q') || '';

  const pendingCount = (db.users || []).filter((u) => u.status === 'pending').length;

  const tabs = [
    perms.isGeneralAdmin && { id: 'access', label: lang === 'ar' ? `بوابة الدخول (${pendingCount})` : `Access (${pendingCount})`, icon: UserCheck },
    perms.isSuperAdmin && { id: 'roles', label: lang === 'ar' ? 'الأدمنز والصلاحيات' : 'Admins & Roles', icon: Crown },
    (perms.isGeneralAdmin || perms.teamAdminTeams.length > 0) && { id: 'khalwa', label: lang === 'ar' ? 'خلوة اليوم' : 'Today Khulwa', icon: BookOpen },
    (perms.isGeneralAdmin || perms.teamAdminTeams.length > 0) && { id: 'attendance', label: lang === 'ar' ? 'الحضور والنقاط' : 'Attendance', icon: CalendarCheck },
    (perms.isGeneralAdmin || perms.teamAdminTeams.length > 0) && { id: 'radar', label: lang === 'ar' ? 'رادار الافتقاد' : 'Radar', icon: BellRing },
    (perms.isGeneralAdmin || perms.excuseAdminTeams.length > 0 || perms.teamAdminTeams.length > 0) && { id: 'excuses', label: lang === 'ar' ? 'الاعتذارات' : 'Excuses', icon: MailCheck },
    (perms.isGeneralAdmin || perms.teamAdminTeams.length > 0) && { id: 'availability', label: lang === 'ar' ? 'جدول RSVP' : 'RSVP Table', icon: ClipboardCheck },
    (perms.isGeneralAdmin || perms.teamAdminTeams.length > 0) && { id: 'students', label: lang === 'ar' ? 'الأعضاء' : 'Members', icon: Users },
    perms.isSchoolAdmin && { id: 'schools', label: lang === 'ar' ? 'المدارس' : 'Schools', icon: GraduationCap },
    perms.isGeneralAdmin && { id: 'backup', label: lang === 'ar' ? 'ملخص & Backup' : 'Summary & Backup', icon: HardDriveDownload }
  ].filter(Boolean);

  if (!perms.hasAnyAdminAccess) {
    return (
      <div className="card empty-state">
        <ShieldCheck size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
        <div>{lang === 'ar' ? 'هذه الصفحة مخصصة لقادة وإدارة IMPACT فقط' : 'Admins only'}</div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
            <ShieldCheck size={22} color="var(--brand-primary-soft)" />
            {lang === 'ar' ? 'لوحة الإدارة — IMPACT' : 'Admin Dashboard — IMPACT'}
          </h2>
          <span className="badge badge-primary">
            {perms.isSuperAdmin
              ? (lang === 'ar' ? 'سوبر أدمن' : 'Super Admin')
              : perms.isGeneralAdmin
                ? (lang === 'ar' ? 'أدمن عام' : 'General Admin')
                : (lang === 'ar' ? 'أدمن مخصص' : 'Role Admin')}
          </span>
        </div>

        <div className="chip-bar">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSearchParams({ tab: t.id })}
                className={`chip ${activeTab === t.id ? 'active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'access' && <AdminAccess />}
      {activeTab === 'roles' && <AdminRoles />}
      {activeTab === 'khalwa' && <TodayKhalwaPanel />}
      {activeTab === 'attendance' && <AdminAttendance />}
      {activeTab === 'radar' && <AdminFollowUpRadar />}
      {activeTab === 'excuses' && <AdminExcuses />}
      {activeTab === 'availability' && <AdminAvailability />}
      {activeTab === 'students' && <AdminStudents initialQuery={initialQuery} />}
      {activeTab === 'schools' && <AdminSchools />}
      {activeTab === 'backup' && <AdminBackupSummary />}
    </div>
  );
}
