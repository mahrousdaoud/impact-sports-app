export const DAILY_VERSES = [
  {
    textAr: 'أستطيع كل شيء في المسيح الذي يقويني.',
    textEn: 'I can do all things through Christ who strengthens me.',
    refAr: 'فيلبي ٤: ١٣',
    refEn: 'Philippians 4:13'
  },
  {
    textAr: 'الرب قوتي وترسي؛ عليه اتكل قلبي فانتصرت.',
    textEn: 'The Lord is my strength and my shield; my heart trusts in him, and he helps me.',
    refAr: 'مزمور ٢٨: ٧',
    refEn: 'Psalm 28:7'
  },
  {
    textAr: 'لا يستهن أحد بحداثتك، بل كن قدوة للمؤمنين في الكلام والتصرف والمحبة.',
    textEn: 'Don’t let anyone look down on you because you are young, but set an example for the believers.',
    refAr: '١ تيموثاوس ٤: ١٢',
    refEn: '1 Timothy 4:12'
  },
  {
    textAr: 'اركضوا لكي تنالوا.',
    textEn: 'Run in such a way as to get the prize.',
    refAr: '١ كورنثوس ٩: ٢٤',
    refEn: '1 Corinthians 9:24'
  },
  {
    textAr: 'كل ما فعلتم فاعملوا من القلب كما للرب ليس للناس.',
    textEn: 'Whatever you do, work at it with all your heart, as working for the Lord.',
    refAr: 'كولوسي ٣: ٢٣',
    refEn: 'Colossians 3:23'
  },
  {
    textAr: 'انظروا كم هو حسن وجميل أن يسكن الإخوة معاً في وحدة.',
    textEn: 'How good and pleasant it is when God’s people live together in unity!',
    refAr: 'مزمور ١٣٣: ١',
    refEn: 'Psalm 133:1'
  },
  {
    textAr: 'تشدد وتشجع! لا ترهب ولا ترتعب لأن الرب إلهك معك حيثما تذهب.',
    textEn: 'Be strong and courageous. Do not be afraid; the Lord your God will be with you wherever you go.',
    refAr: 'يشوع ١: ٩',
    refEn: 'Joshua 1:9'
  },
  {
    textAr: 'الحديد بالحديد يُحدَّد، والإنسان يحدِّد وجه صاحبه.',
    textEn: 'As iron sharpens iron, so one person sharpens another.',
    refAr: 'أمثال ٢٧: ١٧',
    refEn: 'Proverbs 27:17'
  },
  {
    textAr: 'كونوا لطفاء بعضكم نحو بعض، شفوقين، متسامحين.',
    textEn: 'Be kind and compassionate to one another, forgiving each other.',
    refAr: 'أفسس ٤: ٣٢',
    refEn: 'Ephesians 4:32'
  },
  {
    textAr: 'فرحين في الرجاء، صابرين في الضيق، مواظبين على الصلاة.',
    textEn: 'Be joyful in hope, patient in affliction, faithful in prayer.',
    refAr: 'رومية ١٢: ١٢',
    refEn: 'Romans 12:12'
  },
  {
    textAr: 'أنا هو نور العالم. من يتبعني فلا يمشي في الظلمة.',
    textEn: 'I am the light of the world. Whoever follows me will never walk in darkness.',
    refAr: 'يوحنا ٨: ١٢',
    refEn: 'John 8:12'
  },
  {
    textAr: 'سراج لرجلي كلامك ونور لسبيلي.',
    textEn: 'Your word is a lamp for my feet, a light on my path.',
    refAr: 'مزمور ١١٩: ١٠٥',
    refEn: 'Psalm 119:105'
  },
  {
    textAr: 'لأن الله لم يعطنا روح الفشل بل روح القوة والمحبة والنصح.',
    textEn: 'For God gave us a spirit not of fear but of power and love and self-control.',
    refAr: '٢ تيموثاوس ١: ٧',
    refEn: '2 Timothy 1:7'
  },
  {
    textAr: 'ألقِ على الرب همك فهو يعولك.',
    textEn: 'Cast your cares on the Lord and he will sustain you.',
    refAr: 'مزمور ٥٥: ٢٢',
    refEn: 'Psalm 55:22'
  }
];

export function getTodayVerse() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
}
