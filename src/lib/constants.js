export const APP_NAME = 'IMPACT';
export const APP_SUBTITLE_AR = 'مدرسة الشباب الرياضية — الخدمة بالرياضة بمصر';
export const APP_SUBTITLE_EN = 'Youth Sports School — Egypt Sports Coalition';
export const APP_PHONE = '01011362528';
export const APP_START_DATE = '2026-09-05';
export const LOGO_URL = '/impact-logo.jpg';
export const ICON_192 = '/icons/icon-192.png';

export const TEAMS = [
  { id: 'tota', nameAr: 'مجموعة توتا', nameEn: 'Tota Group', shortAr: 'توتا', shortEn: 'Tota', color: '#EC4899', bg: 'rgba(236,72,153,0.14)', emoji: '🌸' },
  { id: 'meshmesh', nameAr: 'مجموعة مشمش', nameEn: 'Meshmesh Group', shortAr: 'مشمش', shortEn: 'Meshmesh', color: '#F97316', bg: 'rgba(249,115,22,0.14)', emoji: '🍑' },
  { id: 'regala', nameAr: 'مجموعة الرجاله', nameEn: 'El-Regala Group', shortAr: 'الرجاله', shortEn: 'El-Regala', color: '#0EA5E9', bg: 'rgba(14,165,233,0.14)', emoji: '💪' }
];

export const getTeamById = (id) => TEAMS.find((t) => t.id === id) || TEAMS[0];
export const getTeamName = (id, lang = 'ar') => {
  const t = getTeamById(id);
  return lang === 'ar' ? t.nameAr : t.nameEn;
};

export const ATTENDANCE_POINTS = 5;
export const MAX_FILE_BYTES = 650 * 1024; // 650 KB safe for Firestore

export const PRAYER_CATEGORIES = [
  { id: 'health', labelAr: 'شفاء وصحة', labelEn: 'Health & Healing', emoji: '❤️‍🩹' },
  { id: 'study', labelAr: 'دراسة وعمل', labelEn: 'Study & Work', emoji: '📚' },
  { id: 'family', labelAr: 'أسرة وعلاقات', labelEn: 'Family', emoji: '🏠' },
  { id: 'spiritual', labelAr: 'حياة روحية', labelEn: 'Spiritual Growth', emoji: '🕊️' },
  { id: 'ministry', labelAr: 'الخدمة والفريق', labelEn: 'Ministry & Team', emoji: '⚽' },
  { id: 'thanks', labelAr: 'شكر وتسبيح', labelEn: 'Thanksgiving', emoji: '🙌' }
];

export const DRILL_CATEGORIES = [
  { id: 'icebreaker', labelAr: 'كسر جليد', labelEn: 'Icebreaker', emoji: '🧊' },
  { id: 'warmup', labelAr: 'إحماء', labelEn: 'Warm-up', emoji: '🔥' },
  { id: 'team', labelAr: 'ألعاب جماعية', labelEn: 'Team Games', emoji: '🤝' },
  { id: 'football', labelAr: 'كرة قدم', labelEn: 'Football', emoji: '⚽' },
  { id: 'volleyball', labelAr: 'كرة طائرة', labelEn: 'Volleyball', emoji: '🏐' },
  { id: 'spiritual', labelAr: 'لعبة + درس روحي', labelEn: 'Game + Devotion', emoji: '📖' }
];

export const TASK_PRESETS = [
  { id: 'ball', labelAr: 'كورة ومعدات', labelEn: 'Balls & Gear', emoji: '⚽' },
  { id: 'hospitality', labelAr: 'ضيافة ومياه', labelEn: 'Hospitality', emoji: '🧃' },
  { id: 'photo', labelAr: 'تصوير وتغطية', labelEn: 'Photography', emoji: '📸' },
  { id: 'referee', labelAr: 'تحكيم', labelEn: 'Referee', emoji: '🟨' },
  { id: 'organize', labelAr: 'تنظيم واستقبال', labelEn: 'Organization', emoji: '📋' },
  { id: 'prayer', labelAr: 'صلاة وافتتاح', labelEn: 'Opening Prayer', emoji: '🙏' }
];

export const REACTION_EMOJIS = ['❤️', '🙏', '🔥', '👏', '😂', '💪'];

export const ADMIN_ROLE_DEFS = [
  { key: 'isAdmin', labelAr: 'أدمن عام', labelEn: 'General Admin', icon: 'ShieldCheck', perTeam: false },
  { key: 'teamAdminTeams', labelAr: 'أدمن فريق', labelEn: 'Team Admin', icon: 'Users', perTeam: true },
  { key: 'isSchoolAdmin', labelAr: 'أدمن مدرسة', labelEn: 'School Admin', icon: 'GraduationCap', perTeam: false },
  { key: 'pledgeAdminTeams', labelAr: 'مسؤول تعهد', labelEn: 'Pledge Officer', icon: 'Handshake', perTeam: true },
  { key: 'excuseAdminTeams', labelAr: 'أدمن اعتذارات', labelEn: 'Excuses Admin', icon: 'MailCheck', perTeam: true },
  { key: 'isStoreAdmin', labelAr: 'أدمن مخزن', labelEn: 'Equipment Admin', icon: 'Package', perTeam: false },
  { key: 'isDevotionalAdmin', labelAr: 'أدمن تأمل', labelEn: 'Devotional Admin', icon: 'BookOpen', perTeam: false },
  { key: 'isReportsAdmin', labelAr: 'أدمن تقارير', labelEn: 'Reports Admin', icon: 'FileText', perTeam: false }
];

export const getDynamicYears = (extraYears = []) => {
  const current = new Date().getFullYear();
  const start = 2025;
  const end = Math.max(current + 1, 2027);
  const set = new Set(extraYears.map(Number).filter(Boolean));
  for (let y = start; y <= end; y++) set.add(y);
  return Array.from(set).sort((a, b) => b - a);
};

export const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];
export const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const calculateAge = (dob) => {
  if (!dob) return '';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 120 ? age : '';
};

export const generateShortCode = (name = '') => {
  const num = Math.floor(1000 + Math.random() * 9000);
  const clean = name.trim().replace(/\s+/g, '').slice(0, 2).toUpperCase().replace(/[^A-Z]/g, '');
  return `IMP-${clean || 'EG'}${num}`;
};

export const getDefaultAdminRoles = () => ({
  teamAdminTeams: [],
  pledgeAdminTeams: [],
  excuseAdminTeams: [],
  isSchoolAdmin: false,
  isStoreAdmin: false,
  isDevotionalAdmin: false,
  isReportsAdmin: false
});
