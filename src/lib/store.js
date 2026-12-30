// Unified Reactive Store for IMPACT Youth Sports School
// Works seamlessly out-of-the-box with localStorage (Demo Mode) AND syncs cleanly with Firebase Firestore when configured.
import { generateShortCode, getDefaultAdminRoles, ATTENDANCE_POINTS } from './constants';
import { PRESET_DRILLS } from '../data/presetDrills';

const STORAGE_KEY = 'impact_youth_sports_db_v1';

const today = new Date();
const isoDate = (offsetDays = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};
const isoTs = (offsetHours = 0) => new Date(Date.now() + offsetHours * 3600 * 1000).toISOString();

const makeSeedData = () => {
  const todayMD = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const users = [
    {
      id: 'u-super',
      email: 'admin@impact-egypt.org',
      password: 'impact2026',
      name: 'بيتر ماهر',
      phone: '01011362528',
      whatsapp: '01011362528',
      sameAsPhone: true,
      dob: '1994-05-12',
      area: 'مصر الجديدة',
      gender: 'male',
      team: 'regala',
      school: 'مدرسة IMPACT الرئيسية',
      photo: '',
      shortCode: 'IMP-PM1001',
      status: 'approved',
      isSuperAdmin: true,
      isAdmin: true,
      isBlocked: false,
      adminRoles: {
        teamAdminTeams: ['tota', 'meshmesh', 'regala'],
        pledgeAdminTeams: ['tota', 'meshmesh', 'regala'],
        excuseAdminTeams: ['tota', 'meshmesh', 'regala'],
        isSchoolAdmin: true,
        isStoreAdmin: true,
        isDevotionalAdmin: true,
        isReportsAdmin: true
      },
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-720)
    },
    {
      id: 'u-tota-admin',
      email: 'marina@impact-egypt.org',
      password: 'impact2026',
      name: 'مارينا سامي',
      phone: '01223344556',
      whatsapp: '01223344556',
      sameAsPhone: true,
      dob: '1998-08-21',
      area: 'مدينة نصر',
      gender: 'female',
      team: 'tota',
      school: 'مدرسة IMPACT الرئيسية',
      photo: '',
      shortCode: 'IMP-MS2002',
      status: 'approved',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: {
        ...getDefaultAdminRoles(),
        teamAdminTeams: ['tota'],
        excuseAdminTeams: ['tota'],
        isDevotionalAdmin: true
      },
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-600)
    },
    {
      id: 'u-mesh-admin',
      email: 'mina@impact-egypt.org',
      password: 'impact2026',
      name: 'مينا جرجس',
      phone: '01155667788',
      whatsapp: '01155667788',
      sameAsPhone: true,
      dob: '1997-11-03',
      area: 'شبرا',
      gender: 'male',
      team: 'meshmesh',
      school: 'فرع شبرا الرياضي',
      photo: '',
      shortCode: 'IMP-MG3003',
      status: 'approved',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: {
        ...getDefaultAdminRoles(),
        teamAdminTeams: ['meshmesh'],
        excuseAdminTeams: ['meshmesh'],
        pledgeAdminTeams: ['meshmesh']
      },
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-580)
    },
    {
      id: 'u-mem-1',
      email: 'youssef@impact-egypt.org',
      password: 'impact2026',
      name: 'يوسف أشرف',
      phone: '01099887766',
      whatsapp: '01099887766',
      sameAsPhone: true,
      dob: `2008-${todayMD}`,
      area: 'المعادي',
      gender: 'male',
      team: 'regala',
      school: 'مدرسة IMPACT الرئيسية',
      photo: '',
      shortCode: 'IMP-YA4004',
      status: 'approved',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: getDefaultAdminRoles(),
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-450)
    },
    {
      id: 'u-mem-2',
      email: 'veronia@impact-egypt.org',
      password: 'impact2026',
      name: 'فيرونيا عماد',
      phone: '01277665544',
      whatsapp: '01277665544',
      sameAsPhone: true,
      dob: '2009-03-14',
      area: 'مصر الجديدة',
      gender: 'female',
      team: 'tota',
      school: 'مدرسة IMPACT الرئيسية',
      photo: '',
      shortCode: 'IMP-VE5005',
      status: 'approved',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: getDefaultAdminRoles(),
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-400)
    },
    {
      id: 'u-mem-3',
      email: 'kerolos@impact-egypt.org',
      password: 'impact2026',
      name: 'كيرلس هاني',
      phone: '01122334499',
      whatsapp: '01122334499',
      sameAsPhone: true,
      dob: '2007-07-19',
      area: 'شبرا',
      gender: 'male',
      team: 'meshmesh',
      school: 'فرع شبرا الرياضي',
      photo: '',
      shortCode: 'IMP-KH6006',
      status: 'approved',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: getDefaultAdminRoles(),
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-390)
    },
    {
      id: 'u-pending-1',
      email: 'sara.new@impact-egypt.org',
      password: 'impact2026',
      name: 'سارة مجدي',
      phone: '01044556677',
      whatsapp: '01044556677',
      sameAsPhone: true,
      dob: '2010-01-25',
      area: 'مدينة نصر',
      gender: 'female',
      team: 'tota',
      school: 'مدرسة IMPACT الرئيسية',
      photo: '',
      shortCode: 'IMP-SM7007',
      status: 'pending',
      isSuperAdmin: false,
      isAdmin: false,
      isBlocked: false,
      adminRoles: getDefaultAdminRoles(),
      notifPrefs: { devotionals: true, khalwa: true, prayers: true, meetings: true, community: true, mentions: true, birthdays: true },
      createdAt: isoTs(-6)
    }
  ];

  const meetings = [
    {
      id: 'm-1',
      title: 'تمرين السبت الافتتاحي + وقت روحي',
      date: isoDate(-14),
      time: '16:00',
      team: 'all',
      locationName: 'ملعب نادي هليوبوليس الرياضي',
      mapsUrl: 'https://maps.google.com/?q=Heliopolis+Sporting+Club+Cairo',
      notes: 'يرجى الحضور قبل الموعد بربع ساعة بملابس IMPACT الرياضية @all #تمرين_السبت',
      createdBy: 'u-super',
      createdAt: isoTs(-360)
    },
    {
      id: 'm-2',
      title: 'منافسات كرة القدم والطائرة الودية',
      date: isoDate(-7),
      time: '17:00',
      team: 'all',
      locationName: 'ملاعب مصر الجديدة',
      mapsUrl: 'https://maps.google.com/?q=Masr+El+Gedida+Cairo',
      notes: 'مباريات بين مجموعة توتا ومشمش والرجاله مع تكريم أفضل روح رياضية #بطولة',
      createdBy: 'u-super',
      createdAt: isoTs(-200)
    },
    {
      id: 'm-3',
      title: 'اللقاء الأسبوعي — التلمذة واللياقة',
      date: isoDate(3),
      time: '16:30',
      team: 'all',
      locationName: 'مركز IMPACT الشبابي',
      mapsUrl: 'https://maps.google.com/?q=Cairo+Egypt',
      notes: 'خلوة قصيرة + إحماء + تقسيمة جماعية @all #خلوة #رياضة',
      createdBy: 'u-super',
      createdAt: isoTs(-24)
    }
  ];

  const attendance = [
    { id: 'att-1', meetingId: 'm-1', userId: 'u-mem-1', team: 'regala', status: 'present', points: ATTENDANCE_POINTS, date: isoDate(-14), markedBy: 'u-super' },
    { id: 'att-2', meetingId: 'm-1', userId: 'u-mem-2', team: 'tota', status: 'present', points: ATTENDANCE_POINTS, date: isoDate(-14), markedBy: 'u-tota-admin' },
    { id: 'att-3', meetingId: 'm-1', userId: 'u-mem-3', team: 'meshmesh', status: 'absent', points: 0, date: isoDate(-14), markedBy: 'u-mesh-admin' },
    { id: 'att-4', meetingId: 'm-2', userId: 'u-mem-1', team: 'regala', status: 'present', points: ATTENDANCE_POINTS, date: isoDate(-7), markedBy: 'u-super' },
    { id: 'att-5', meetingId: 'm-2', userId: 'u-mem-2', team: 'tota', status: 'present', points: ATTENDANCE_POINTS, date: isoDate(-7), markedBy: 'u-tota-admin' },
    { id: 'att-6', meetingId: 'm-2', userId: 'u-mem-3', team: 'meshmesh', status: 'absent', points: 0, date: isoDate(-7), markedBy: 'u-mesh-admin' }
  ];

  const devotionals = [
    {
      id: 'dev-1',
      title: 'الروح الرياضية الحقيقية في الملعب والحياة',
      verse: '«اركضوا لكي تنالوا» (١ كورنثوس ٩: ٢٤)',
      body: 'في الرياضة كما في الحياة الروحية، الفوز الحقيقي لا يُقاس فقط بعدد الأهداف، بل بطريقة لعبنا ومحبتنا واحترامنا لزملائنا ومنافسينا.\n\nاليوم وأنت بتاخد خلوتك اسأل نفسك: إزاي أكون قدوة حقيقية في فريقي؟ إزاي كلامي يشجع اللي جنبي بدل ما يحبطه؟\n\nتذكر أن كل تدريب بتبذله وكل تمريرة جماعية هي تدريب على الأمانة والتواضع. @all #خلوة #IMPACT',
      authorId: 'u-super',
      authorName: 'بيتر ماهر',
      createdAt: isoTs(-18),
      updatedAt: null,
      edited: false,
      reactions: { '❤️': ['u-mem-1', 'u-mem-2'], '🙏': ['u-tota-admin'] },
      comments: [
        {
          id: 'dc-1',
          authorId: 'u-mem-2',
          text: 'تأمل جميل جداً ربنا يبارك خدمتكم 🙏 #IMPACT',
          createdAt: isoTs(-12),
          reactions: { '❤️': ['u-super'] },
          replies: [
            { id: 'dr-1', authorId: 'u-super', text: 'شكراً ليكي يا فيرونيا! مبسوطين بمشاركتك', createdAt: isoTs(-10) }
          ]
        }
      ]
    },
    {
      id: 'dev-2',
      title: 'قوة الوحدة داخل الفريق',
      verse: '«الحديد بالحديد يُحدَّد، والإنسان يحدِّد وجه صاحبه» (أمثال ٢٧: ١٧)',
      body: 'مفيش لاعب لوحده بيكسب بطولة! كل واحد فينا عنده موهبة ودور بيكمّل التاني.\n\nصلّي النهارده من أجل أصحابك في مجموعتك واكتب لهم كلمة تشجيع في المجتمع. #وحدة #تلمذة',
      authorId: 'u-tota-admin',
      authorName: 'مارينا سامي',
      createdAt: isoTs(-72),
      updatedAt: null,
      edited: false,
      reactions: { '🔥': ['u-mem-1'], '🙏': ['u-mem-3'] },
      comments: []
    }
  ];

  const khalwaLogs = [
    { id: 'kl-1', userId: 'u-mem-1', userName: 'يوسف أشرف', team: 'regala', date: isoDate(-2), createdAt: isoTs(-48), devotionalId: 'dev-2' },
    { id: 'kl-2', userId: 'u-mem-1', userName: 'يوسف أشرف', team: 'regala', date: isoDate(-1), createdAt: isoTs(-24), devotionalId: 'dev-1' },
    { id: 'kl-3', userId: 'u-mem-2', userName: 'فيرونيا عماد', team: 'tota', date: isoDate(0), createdAt: isoTs(-2), devotionalId: 'dev-1' }
  ];

  const prayers = [
    {
      id: 'pr-1',
      title: 'صلاة من أجل نجاح امتحانات هذا الشهر',
      body: 'محتاجين صلاة من أجل الهدوء والتركيز والتوفيق لكل شباب المدرسة في الامتحانات.',
      category: 'study',
      isAnonymous: false,
      authorId: 'u-mem-2',
      answered: false,
      writtenPrayers: [
        {
          id: 'wp-1',
          authorId: 'u-tota-admin',
          text: 'يارب امنح أولادك سلام وحكمة وتركيز في مذاكرتهم وبارك تعبهم.',
          createdAt: isoTs(-8)
        }
      ],
      reactions: { '🙏': ['u-super', 'u-mem-1'] },
      createdAt: isoTs(-15)
    },
    {
      id: 'pr-2',
      title: 'شفاء أحد أفراد الأسرة',
      body: 'أرجو الصلاة بشدة من أجل شفاء عاجل وسلام لأسرتنا.',
      category: 'health',
      isAnonymous: true,
      authorId: 'u-mem-3',
      answered: true,
      writtenPrayers: [
        {
          id: 'wp-2',
          authorId: 'u-super',
          text: 'نصلي يا رب بيدك الشافية وسلامك الذي يفوق كل عقل أن تشمل هذه الأسرة.',
          createdAt: isoTs(-26)
        }
      ],
      reactions: { '🙏': ['u-mem-1', 'u-mem-2', 'u-super'] },
      createdAt: isoTs(-30)
    }
  ];

  const communityPosts = [
    {
      id: 'cp-1',
      targetTeam: 'all',
      authorId: 'u-super',
      text: 'أهلاً بكل أبطال IMPACT في المنصة الجديدة! 🎉 سواء كنت في مجموعة توتا أو مشمش أو الرجاله شاركنا حماسك للقاء الجاي @all #IMPACT',
      attachments: [],
      reactions: { '🔥': ['u-mem-1', 'u-mem-2', 'u-tota-admin'], '❤️': ['u-mesh-admin'] },
      comments: [
        {
          id: 'cpc-1',
          authorId: 'u-mem-1',
          text: 'متحمسين جداً للقاء يوم السبت! 💪',
          createdAt: isoTs(-5),
          reactions: { '👏': ['u-super'] },
          replies: [
            { id: 'cpr-1', authorId: 'u-mesh-admin', text: 'مستعدين في مجموعة مشمش للمنافسة!', createdAt: isoTs(-3) }
          ]
        }
      ],
      createdAt: isoTs(-20)
    }
  ];

  const polls = [
    {
      id: 'poll-1',
      targetTeam: 'all',
      question: 'تحبوا اللعبة الرئيسية في لقاء السبت الجاي تكون إيه؟',
      options: [
        { id: 'o1', text: 'دوري كرة قدم خماسي ⚽', votes: ['u-mem-1', 'u-mem-3', 'u-super'] },
        { id: 'o2', text: 'كرة طائرة مختلطة 🏐', votes: ['u-mem-2', 'u-tota-admin'] },
        { id: 'o3', text: 'ألعاب جماعية وتحديات تيمات 🤝', votes: ['u-mesh-admin'] }
      ],
      closed: false,
      authorId: 'u-super',
      createdAt: isoTs(-14)
    }
  ];

  const meetingTasks = [
    { id: 'mt-1', meetingId: 'm-3', type: 'ball', label: 'كورة ومعدات', note: 'إحضار 3 كور قدم وكورة طائرة', claimedBy: 'u-mem-1' },
    { id: 'mt-2', meetingId: 'm-3', type: 'hospitality', label: 'ضيافة ومياه', note: 'مياه وعصير للفريق', claimedBy: '' },
    { id: 'mt-3', meetingId: 'm-3', type: 'photo', label: 'تصوير وتغطية', note: 'صور للذكريات وفيديو قصير', claimedBy: 'u-mem-2' },
    { id: 'mt-4', meetingId: 'm-3', type: 'prayer', label: 'صلاة وافتتاح', note: 'كلمة قصيرة وصلاة البداية', claimedBy: '' }
  ];

  const rsvps = [
    { id: 'r-1', meetingId: 'm-3', userId: 'u-mem-1', team: 'regala', status: 'going', updatedAt: isoTs(-10) },
    { id: 'r-2', meetingId: 'm-3', userId: 'u-mem-2', team: 'tota', status: 'going', updatedAt: isoTs(-9) }
  ];

  const excuses = [
    {
      id: 'ex-1',
      meetingId: 'm-2',
      userId: 'u-mem-3',
      team: 'meshmesh',
      reason: 'ظرف عائلي طارئ يوم السبت الماضي',
      status: 'pending',
      reviewedBy: '',
      reviewerPhone: '',
      createdAt: isoTs(-180)
    }
  ];

  const tournaments = [
    {
      id: 'tr-1',
      name: 'كأس IMPACT الافتتاحي 2026',
      sport: 'كرة قدم خماسي',
      season: '2026',
      sportsmanshipWinner: 'مجموعة توتا',
      teams: ['مجموعة توتا', 'مجموعة مشمش', 'مجموعة الرجاله'],
      matches: [
        { id: 'match-1', teamA: 'مجموعة الرجاله', teamB: 'مجموعة مشمش', scoreA: 3, scoreB: 2, status: 'finished', date: isoDate(-7) },
        { id: 'match-2', teamA: 'مجموعة توتا', teamB: 'مجموعة مشمش', scoreA: 2, scoreB: 2, status: 'finished', date: isoDate(-5) },
        { id: 'match-3', teamA: 'مجموعة الرجاله', teamB: 'مجموعة توتا', scoreA: null, scoreB: null, status: 'upcoming', date: isoDate(3) }
      ]
    }
  ];

  const drills = [PRESET_DRILLS[0], PRESET_DRILLS[5]];

  const memories = [
    {
      id: 'mem-1',
      title: 'افتتاح موسم IMPACT 2026',
      eventName: 'يوم الافتتاح',
      year: '2026',
      type: 'image',
      url: '/impact-logo.jpg',
      caption: 'بداية رحلة جديدة ومميزة في مدرسة IMPACT للرياضة والتلمذة 💜⚡',
      authorId: 'u-super',
      reactions: { '❤️': ['u-mem-1', 'u-mem-2'], '🔥': ['u-tota-admin'] },
      createdAt: isoTs(-100)
    }
  ];

  const quizzes = [
    {
      id: 'q-1',
      weekTitle: 'مسابقة الأسبوع الأول — الروحيات والرياضة',
      active: true,
      questions: [
        {
          id: 'qq-1',
          question: 'من قال عبارة: «اركضوا لكي تنالوا»؟',
          options: ['الرسول بطرس', 'الرسول بولس', 'يعقوب', 'يوحنا'],
          correctIndex: 1,
          explanation: 'وردت في رسالة بولس الرسول الأولى إلى أهل كورنثوس ٩: ٢٤.'
        },
        {
          id: 'qq-2',
          question: 'كم عدد اللاعبين الأساسيين في فريق كرة الطائرة داخل الملعب؟',
          options: ['5 لاعبين', '6 لاعبين', '7 لاعبين', '11 لاعب'],
          correctIndex: 1,
          explanation: 'يتكون كل فريق كرة طائرة داخل الملعب من 6 لاعبين.'
        },
        {
          id: 'qq-3',
          question: 'أكمل الآية: «أستطيع كل شيء في المسيح الذي ...»',
          options: ['يقودني', 'يقويني', 'يحبني', 'يرعاني'],
          correctIndex: 1,
          explanation: 'فيلبي ٤: ١٣ — «أستطيع كل شيء في المسيح الذي يقويني».'
        }
      ],
      submissions: [
        { userId: 'u-mem-1', userName: 'يوسف أشرف', team: 'regala', score: 3, total: 3, submittedAt: isoTs(-12) },
        { userId: 'u-mem-2', userName: 'فيرونيا عماد', team: 'tota', score: 2, total: 3, submittedAt: isoTs(-10) }
      ]
    }
  ];

  const mediaLibrary = [
    {
      id: 'ml-1',
      type: 'hymn',
      title: 'أعظم حب في الوجود',
      category: 'ترانيم تسبيح',
      lyrics: 'يا من فديتني بحبك العظيم\nورفعتني من وسط الظلام\nلك كل المجد والتسبيح\nأنت قوتي وفرحي وسلامي\n\nالقرار:\nأعظم حب في الوجود\nهو حبك يا يسوع الموجود\nفيك الأمل وفيك الحياة\nلك نغني اليوم للأبد',
      url: '',
      createdAt: isoTs(-90)
    },
    {
      id: 'ml-2',
      type: 'course',
      title: 'أساسيات القيادة الرياضية الخادمة',
      category: 'كورسات وتلمذة',
      lyrics: 'دورة تمهيدية لقادة الفرق الرياضية حول كيفية دمج المهارات البدنية بالتلمذة المسيحية وبناء الروح الرياضية.',
      url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      createdAt: isoTs(-50)
    }
  ];

  const reports = [
    {
      id: 'rep-1',
      title: 'تقرير الافتتاح الشهري — سبتمبر 2026',
      summary: 'ملخص الحضور والأنشطة الرياضية والروحية للمجموعات الثلاث (توتا، مشمش، الرجاله).',
      type: 'text',
      url: '',
      fileData: '',
      fileName: '',
      authorId: 'u-super',
      createdAt: isoTs(-40)
    }
  ];

  const leaders = [
    {
      id: 'ld-1',
      name: 'بيتر ماهر',
      role: 'القائد العام ومنسق IMPACT',
      team: 'regala',
      phone: '01011362528',
      bio: 'شغوف بخدمة الشباب عبر الرياضة والتلمذة العملية.',
      photo: ''
    },
    {
      id: 'ld-2',
      name: 'مارينا سامي',
      role: 'قائدة مجموعة توتا وأدمن التأمل',
      team: 'tota',
      phone: '01223344556',
      bio: 'تتابع الجانب الروحي والافتقاد اليومي لمجموعة توتا.',
      photo: ''
    },
    {
      id: 'ld-3',
      name: 'مينا جرجس',
      role: 'قائد مجموعة مشمش',
      team: 'meshmesh',
      phone: '01155667788',
      bio: 'مدرب ألعاب جماعية وتطوير روح الفريق.',
      photo: ''
    }
  ];

  const schools = [
    { id: 'sch-1', name: 'مدرسة IMPACT الرئيسية', area: 'مصر الجديدة', startDate: '2026-09-05', contact: '01011362528' },
    { id: 'sch-2', name: 'فرع شبرا الرياضي', area: 'شبرا', startDate: '2026-09-12', contact: '01155667788' }
  ];

  const birthdayWishes = [
    {
      id: 'bw-1',
      toUserId: 'u-mem-1',
      fromUserId: 'u-super',
      message: 'كل سنة وإنت طيب يا يوسف! عقبال سنين كتير مليانة نجاح وبركة وفرح 🎉💜',
      createdAt: isoTs(-4)
    }
  ];

  const followUpNotes = [
    {
      id: 'fn-1',
      userId: 'u-mem-3',
      team: 'meshmesh',
      authorId: 'u-mesh-admin',
      text: 'تواصلنا تليفونياً، عنده امتحانات الأسبوع القادم ووعد يحضر السبت اللي بعده.',
      createdAt: isoTs(-36)
    }
  ];

  const notifications = [
    {
      id: 'nt-1',
      recipientId: 'u-super',
      type: 'khalwa',
      title: '📖 إشعار خلوة',
      body: 'فيرونيا عماد (مجموعة توتا) أخدت خلوتها اليوم!',
      link: '/devotionals?id=dev-1',
      read: false,
      createdAt: isoTs(-2)
    },
    {
      id: 'nt-2',
      recipientId: 'u-super',
      type: 'access',
      title: 'طلب انضمام جديد',
      body: 'سارة مجدي طلبت الانضمام لمجموعة توتا وتنتظر موافقتك.',
      link: '/admin?tab=access',
      read: false,
      createdAt: isoTs(-6)
    },
    {
      id: 'nt-3',
      recipientId: 'u-mem-1',
      type: 'birthday',
      title: '🎉 عيد ميلاد سعيد يا يوسف!',
      body: 'وصلتك تهنئة خاصة في صندوق التهاني السري.',
      link: '/?section=birthdays',
      read: false,
      createdAt: isoTs(-4)
    }
  ];

  return {
    users,
    meetings,
    attendance,
    devotionals,
    khalwaLogs,
    prayers,
    communityPosts,
    polls,
    meetingTasks,
    rsvps,
    excuses,
    tournaments,
    drills,
    memories,
    quizzes,
    mediaLibrary,
    reports,
    leaders,
    schools,
    birthdayWishes,
    followUpNotes,
    notifications
  };
};

class ImpactStore {
  constructor() {
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
          return { ...makeSeedData(), ...parsed };
        }
      }
    } catch {
      // ignore corrupted storage
    }
    const seed = makeSeedData();
    this.saveRaw(seed);
    return seed;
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
        return {
          id: u.id,
          name: u.name,
          photo: u.photo || '',
          team: u.team,
          month: d.getMonth() + 1,
          day: d.getDate()
        };
      });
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
    // Best-effort OneSignal push trigger (safe no-op if unconfigured)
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
      status: 'pending', // Gate approval required!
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
    // Allow today or yesterday as start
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
    const seed = makeSeedData();
    this.state = seed;
    this.emit();
    return seed;
  }
}

export const store = new ImpactStore();
