// Coptic / Christian Feasts & New Year Calendar (Fixed + Dynamic Orthodox Easter Calculation)

function getOrthodoxEaster(year) {
  // Meeus Julian algorithm converted to Gregorian calendar (accurate for 1900–2099)
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31); // 3=March, 4=April (Julian)
  const day = ((d + e + 114) % 31) + 1;
  const julianDate = new Date(Date.UTC(year, month - 1, day));
  // Add 13 days for 1900–2099 to convert Julian -> Gregorian
  julianDate.setUTCDate(julianDate.getUTCDate() + 13);
  return julianDate;
}

function addDaysUtc(baseDate, days) {
  const d = new Date(baseDate.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function mdKey(month, day) {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dateMdKey(d) {
  return mdKey(d.getUTCMonth() + 1, d.getUTCDate());
}

const FIXED_OCCASIONS = {
  '12-31': {
    id: 'new-years-eve',
    emoji: '🎆',
    titleAr: 'ليلة رأس السنة المباركة',
    titleEn: "Happy New Year's Eve",
    messageAr: 'كل سنة وإنتو طيبين وسنة جديدة مليانة سلام وبركة وفرح في الرب! 🌟❤️',
    messageEn: 'Wishing you a blessed New Year full of peace, joy, and grace! 🌟❤️',
    verseAr: '«تكلّل السنة بجودك وآثارك تقطر دسماً» (مزمور ٦٥: ١١)',
    gradient: 'linear-gradient(135deg, #3B1578 0%, #9333EA 50%, #F97316 100%)'
  },
  '01-01': {
    id: 'new-year',
    emoji: '🎉',
    titleAr: 'كل سنة وإنتو طيبين — رأس السنة الجديدة',
    titleEn: 'Happy New Year!',
    messageAr: 'عائلة IMPACT بتهنئكم بالعام الجديد! ربنا يجعلها سنة نجاح ونمو روحي ورياضي ليكم ولكل بيوتكم 🎆💜',
    messageEn: 'IMPACT family wishes you a joyful, blessed, and fruitful New Year! 🎆💜',
    verseAr: '«الرب يباركك ويحرسك» (العدد ٦: ٢٤)',
    gradient: 'linear-gradient(135deg, #2E1065 0%, #0EA5E9 100%)'
  },
  '01-07': {
    id: 'christmas',
    emoji: '🎄',
    titleAr: 'عيد الميلاد المجيد',
    titleEn: 'Blessed Coptic Christmas',
    messageAr: 'المجد لله في الأعالي وعلى الأرض السلام! كل سنة وإنتو طيبين بمناسبة عيد الميلاد المجيد، ربنا يملأ قلوبكم بالفرح والسلام ✨',
    messageEn: 'Glory to God in the highest! Wishing you a blessed Christmas filled with peace and joy ✨',
    verseAr: '«لأنه وُلد لنا ولد ونُعطي ابناً» (إشعياء ٩: ٦)',
    gradient: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 55%, #D97706 100%)'
  },
  '01-19': {
    id: 'epiphany',
    emoji: '🕊️',
    titleAr: 'عيد الغطاس المجيد',
    titleEn: 'Feast of Epiphany',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد الغطاس المجيد — نور المسيح ينور حياتكم وخطواتكم دايماً 💧🕊️',
    messageEn: 'Blessed Feast of Epiphany — may the light of Christ guide every step 💧🕊️',
    verseAr: '«هذا هو ابني الحبيب الذي به سُررت» (متى ٣: ١٧)',
    gradient: 'linear-gradient(135deg, #0369A1 0%, #0EA5E9 100%)'
  },
  '01-21': {
    id: 'cana',
    emoji: '🍇',
    titleAr: 'عيد عرس قانا الجليل',
    titleEn: 'Wedding at Cana',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد عرس قانا الجليل — ربنا يبارك كل أيامكم ويحول تعبكم لفرح!',
    messageEn: 'Blessed Feast of the Wedding at Cana!',
    verseAr: '«مهما قال لكم فافعلوه» (يوحنا ٢: ٥)',
    gradient: 'linear-gradient(135deg, #5B21B6 0%, #EC4899 100%)'
  },
  '02-15': {
    id: 'presentation',
    emoji: '🕯️',
    titleAr: 'عيد دخول السيد المسيح الهيكل',
    titleEn: 'Presentation of Christ in the Temple',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد دخول السيد المسيح الهيكل — سلام وبركة ليكم جميعاً 🕯️',
    messageEn: 'Blessed Feast of the Presentation of Christ!',
    verseAr: '«لأن عينيَّ قد أبصرتا خلاصك» (لوقا ٢: ٣٠)',
    gradient: 'linear-gradient(135deg, #4C1D95 0%, #F59E0B 100%)'
  },
  '03-19': {
    id: 'cross-march',
    emoji: '✝️',
    titleAr: 'عيد الصليب المجيد',
    titleEn: 'Feast of the Holy Cross',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد الصليب المجيد — قوة الصليب تحفظكم وتقويكم دايماً ✝️',
    messageEn: 'Blessed Feast of the Holy Cross! ✝️',
    verseAr: '«لأن كلمة الصليب... قوة الله» (١ كورنثوس ١: ١٨)',
    gradient: 'linear-gradient(135deg, #5C1121 0%, #9F1239 100%)'
  },
  '04-07': {
    id: 'annunciation',
    emoji: '🌸',
    titleAr: 'عيد البشارة المجيد',
    titleEn: 'Feast of the Annunciation',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد البشارة المجيد — بشارة فرح وسلام لكل قلوبكم 🌸',
    messageEn: 'Blessed Feast of the Annunciation! 🌸',
    verseAr: '«السلام لكِ أيتها المنعم عليها، الرب معكِ» (لوقا ١: ٢٨)',
    gradient: 'linear-gradient(135deg, #6D28D9 0%, #0EA5E9 100%)'
  },
  '06-01': {
    id: 'holy-family',
    emoji: '🇪🇬',
    titleAr: 'عيد دخول العائلة المقدسة أرض مصر',
    titleEn: 'Entry of the Holy Family into Egypt',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد دخول السيد المسيح أرض مصر — «مبارك شعبي مصر» 🇪🇬❤️',
    messageEn: 'Blessed Feast of the Holy Family in Egypt — "Blessed be Egypt My people" 🇪🇬❤️',
    verseAr: '«مبارك شعبي مصر» (إشعياء ١٩: ٢٥)',
    gradient: 'linear-gradient(135deg, #7F1D1D 0%, #D97706 100%)'
  },
  '07-12': {
    id: 'apostles',
    emoji: '🔥',
    titleAr: 'عيد الرسل المجيد',
    titleEn: 'Feast of the Apostles',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد الرسل — ربنا يستخدمكم كسفراء محبة وشهادة في كل مكان 🔥',
    messageEn: 'Blessed Feast of the Apostles! 🔥',
    verseAr: '«تكونون لي شهوداً» (أعمال ١: ٨)',
    gradient: 'linear-gradient(135deg, #9A3412 0%, #F97316 100%)'
  },
  '08-19': {
    id: 'transfiguration',
    emoji: '✨',
    titleAr: 'عيد التجلي المجيد',
    titleEn: 'Feast of the Transfiguration',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد التجلي — مجد الرب ونوره يملأ حياتكم ✨',
    messageEn: 'Blessed Feast of the Transfiguration! ✨',
    verseAr: '«أضاء وجهه كالشمس» (متى ١٧: ٢)',
    gradient: 'linear-gradient(135deg, #3B1578 0%, #00D4FF 100%)'
  },
  '08-22': {
    id: 'assumption',
    emoji: '💙',
    titleAr: 'عيد صعود جسد السيدة العذراء',
    titleEn: 'Feast of the Assumption of St. Mary',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد السيدة العذراء — شفاعتها وصلواتها تكون معكم دايماً 💙',
    messageEn: 'Blessed Feast of St. Mary! 💙',
    verseAr: '«تعظّم نفسي الرب» (لوقا ١: ٤٦)',
    gradient: 'linear-gradient(135deg, #1E3A8A 0%, #38BDF8 100%)'
  },
  '09-11': {
    id: 'nayrouz',
    emoji: '🌴',
    titleAr: 'عيد النيروز — رأس السنة القبطية',
    titleEn: 'Feast of Nayrouz (Coptic New Year)',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد النيروز ورأس السنة القبطية الجديدة — سنة كلها بركة ونصرة 🙏',
    messageEn: 'Blessed Coptic New Year (Nayrouz)! 🙏',
    verseAr: '«كونوا أمناء إلى الموت» (رؤيا ٢: ١٠)',
    gradient: 'linear-gradient(135deg, #7F1D1D 0%, #DC2626 100%)'
  },
  '09-27': {
    id: 'cross-sep',
    emoji: '✝️',
    titleAr: 'عيد الصليب المجيد',
    titleEn: 'Feast of the Holy Cross',
    messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد الصليب المجيد — بركة وقوة الصليب تحميكم دايماً ✝️',
    messageEn: 'Blessed Feast of the Holy Cross! ✝️',
    verseAr: '«حاشا لي أن أفتخر إلا بصليب ربنا يسوع المسيح» (غلاطية ٦: ١٤)',
    gradient: 'linear-gradient(135deg, #5C1121 0%, #9F1239 100%)'
  }
};

export function getOccasionsForDate(dateInput = new Date()) {
  const year = dateInput.getFullYear();
  const key = mdKey(dateInput.getMonth() + 1, dateInput.getDate());
  const found = [];

  if (FIXED_OCCASIONS[key]) found.push(FIXED_OCCASIONS[key]);

  const easter = getOrthodoxEaster(year);
  const movable = [
    {
      offset: -55,
      id: 'great-lent',
      emoji: '🙏',
      titleAr: 'بداية الصوم الكبير المقدس',
      titleEn: 'Beginning of Great Lent',
      messageAr: 'صوم مبارك ومقبول — ربنا يبارك جهادكم الروحي ويملأ قلوبكم سلام وقوة 🙏',
      messageEn: 'Blessed Great Lent to you and your family 🙏',
      verseAr: '«اغتسلوا، تنقّوا» (إشعياء ١: ١٦)',
      gradient: 'linear-gradient(135deg, #3B1578 0%, #5B21B6 100%)'
    },
    {
      offset: -7,
      id: 'palm-sunday',
      emoji: '🌿',
      titleAr: 'أحد الشعانين المبارك',
      titleEn: 'Blessed Palm Sunday',
      messageAr: 'أوصنا في الأعالي! كل سنة وإنتو طيبين بمناسبة أحد الشعانين المبارك 🌿👑',
      messageEn: 'Hosanna in the highest! Blessed Palm Sunday 🌿👑',
      verseAr: '«مبارك الآتي باسم الرب» (يوحنا ١٢: ١٣)',
      gradient: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)'
    },
    {
      offset: -3,
      id: 'covenant-thursday',
      emoji: '🍞',
      titleAr: 'خميس العهد',
      titleEn: 'Covenant Thursday',
      messageAr: 'كل سنة وإنتو طيبين بمناسبة خميس العهد — ربنا يثبّتنا في محبته واتضاعه 🍞❤️',
      messageEn: 'Blessed Covenant Thursday 🍞❤️',
      verseAr: '«وصية جديدة أنا أعطيكم: أن تحبوا بعضكم بعضاً» (يوحنا ١٣: ٣٤)',
      gradient: 'linear-gradient(135deg, #5C1121 0%, #7F1D1D 100%)'
    },
    {
      offset: -2,
      id: 'good-friday',
      emoji: '✝️',
      titleAr: 'الجمعة العظيمة',
      titleEn: 'Good Friday',
      messageAr: 'لك القوة والمجد والبركة والعزة إلى الأبد — بركة الجمعة العظيمة تشملكم جميعاً ✝️',
      messageEn: 'Blessed Good Friday — Thine is the power and the glory ✝️',
      verseAr: '«هكذا أحب الله العالم حتى بذل ابنه الوحيد» (يوحنا ٣: ١٦)',
      gradient: 'linear-gradient(135deg, #1F1228 0%, #5C1121 100%)'
    },
    {
      offset: 0,
      id: 'easter',
      emoji: '🌅',
      titleAr: 'عيد القيامة المجيد — المسيح قام!',
      titleEn: 'Christ is Risen! Happy Easter',
      messageAr: 'المسيح قام! بالحقيقة قام! 🎉 كل سنة وإنتو طيبين بمناسبة عيد القيامة المجيد — فرح القيامة يملأ بيوتكم وقلوبكم دايماً 🌅✨',
      messageEn: 'Christ is Risen! Truly He is Risen! Happy Blessed Easter! 🌅✨',
      verseAr: '«ليس هو ههنا، لكنه قام كما قال» (متى ٢٨: ٦)',
      gradient: 'linear-gradient(135deg, #D97706 0%, #F97316 50%, #5B21B6 100%)'
    },
    {
      offset: 1,
      id: 'sham-el-nessim',
      emoji: '🌼',
      titleAr: 'شم النسيم',
      titleEn: 'Happy Sham El-Nessim',
      messageAr: 'كل سنة وإنتو طيبين بمناسبة شم النسيم — يوم مليان فرح ولمّة حلوة مع عائلتكم وأصحابكم 🌼',
      messageEn: 'Happy Sham El-Nessim! 🌼',
      verseAr: '«هذا هو اليوم الذي صنعه الرب، نبتهج ونفرح فيه» (مزمور ١١٨: ٢٤)',
      gradient: 'linear-gradient(135deg, #059669 0%, #F59E0B 100%)'
    },
    {
      offset: 39,
      id: 'ascension',
      emoji: '☁️',
      titleAr: 'عيد الصعود المجيد',
      titleEn: 'Feast of the Ascension',
      messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد الصعود المجيد — قلوبنا مرفوعة للسماء دايماً ☁️✨',
      messageEn: 'Blessed Feast of the Ascension! ☁️✨',
      verseAr: '«ها أنا معكم كل الأيام إلى انقضاء الدهر» (متى ٢٨: ٢٠)',
      gradient: 'linear-gradient(135deg, #0284C7 0%, #4C1D95 100%)'
    },
    {
      offset: 49,
      id: 'pentecost',
      emoji: '🕊️',
      titleAr: 'عيد العنصرة (حلول الروح القدس)',
      titleEn: 'Feast of Pentecost',
      messageAr: 'كل سنة وإنتو طيبين بمناسبة عيد العنصرة — الروح القدس يملأكم قوة وحكمة ومحبة 🕊️🔥',
      messageEn: 'Blessed Feast of Pentecost! 🕊️🔥',
      verseAr: '«ستنالون قوة متى حلّ الروح القدس عليكم» (أعمال ١: ٨)',
      gradient: 'linear-gradient(135deg, #EA580C 0%, #DC2626 100%)'
    }
  ];

  movable.forEach((m) => {
    if (dateMdKey(addDaysUtc(easter, m.offset)) === key) {
      found.push(m);
    }
  });

  return found;
}
