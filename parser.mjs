// Smart local voice-order parser — GENERATED from the Muse artifact's
// server/src/voiceParser.ts (bun build, types stripped) so the live
// Render site and the Muse artifact understand orders identically.
// Do not hand-edit: edit voiceParser.ts and regenerate.
// Egyptian aliases for all 102 items/sections, fuzzy ASR matching with
// a confidence threshold, quantities/modifiers anywhere, split notes,
// corrections/negation, duplicates, hot/iced transforms, and tappable
// clarification choices for generic/low-confidence mentions.

// server/src/voiceParser.ts
var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function normalize(s) {
  return String(s ?? "").replace(/[ً-ٰٟـ]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}
var stripAl = (w) => w.startsWith("ال") && w.length > 3 ? w.slice(2) : w;
var canon = (w) => stripAl(w);
var fold = (s) => s.replace(/\s+/g, "").replace(/ث/g, "س").replace(/ذ/g, "ز").replace(/ظ/g, "ز").replace(/ض/g, "د").replace(/ط/g, "ت").replace(/ص/g, "س").replace(/ق/g, "ك").replace(/ح/g, "ه").replace(/ع/g, "ا").replace(/(.)\1+/g, "$1");
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m)
    return n;
  if (!n)
    return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1;i <= m; i++) {
    const cur = [i];
    for (let j = 1;j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}
var similarity = (a, b) => {
  const fa = fold(a), fb = fold(b);
  if (!fa || !fb)
    return 0;
  if (fa === fb)
    return 1;
  return 1 - levenshtein(fa, fb) / Math.max(fa.length, fb.length);
};
var ALIASES = {
  "أمريكانو": ["امريكانو", "امريكان", "قهوه امريكاني", "امريكانو سخن"],
  "كورتادو": ["كورتادوا", "كورتادو اسبريسو"],
  "فلات وايت": ["فلات وايت كوفي", "فلاتويت"],
  "كابتشينو": ["كابوتشينو", "كابتشينوا", "كابتشينو سخن", "كابتشينو ايطالي", "كابتشينو برغوه"],
  "لاتيه": ["كافيه لاتيه", "لاتي", "لاتيه سخن", "لاتيه باللبن", "كافيه لاتي"],
  "سبانيش لاتيه": ["سبانش لاتيه", "سبانيش لاتي", "لاتيه اسباني"],
  "لاتيه الكراميل المملح": ["سولتد كراميل لاتيه", "لاتيه سولتد كراميل", "لاتيه كراميل مملح", "سولتد كراميل"],
  "كراميل ماكياتو": ["ماكياتو كراميل", "ماكياتو"],
  "لاتيه توفي بالمكسرات": ["توفي نت لاتيه", "لاتيه توفي نت", "لاتيه توفي"],
  "لاتيه الفستق": ["بستاشيو لاتيه", "لاتيه بستاشيو", "لاتيه فستق"],
  "لاتيه اللوتس": ["لوتس لاتيه", "لاتيه لوتس"],
  "موكا": ["كافيه موكا", "موكا سخن", "موكا بالشوكولاته"],
  "وايت موكا": ["موكا بيضا", "وايت موكا سخن"],
  "قهوة فرنسي": ["قهوه فرنساوي", "فرنش كوفي", "قهوه فرنسيه"],
  "أمريكانو مثلج": ["ايس امريكانو", "امريكانو ايس", "امريكانو ساقع", "ايسد امريكانو"],
  "لاتيه مثلج": ["ايس لاتيه", "لاتيه ايس", "لاتيه ساقع", "ايسد لاتيه", "لاتيه متلج"],
  "آيس سبانش لاتيه": ["ايس سبانيش لاتيه", "سبانش لاتيه مثلج", "سبانيش لاتيه ساقع", "ايس سبانش"],
  "لاتيه كراميل مملح مثلج": ["ايس سولتد كراميل لاتيه", "سولتد كراميل ايس", "لاتيه سولتد كراميل ساقع"],
  "كراميل ماكياتو مثلج": ["ايس كراميل ماكياتو", "ماكياتو ايس", "كراميل ماكياتو ساقع"],
  "لاتيه الفستق المثلج": ["ايس بستاشيو لاتيه", "لاتيه فستق ساقع", "بستاشيو ايس"],
  "موكا مثلجة": ["ايس موكا", "موكا ساقعه", "موكا ايس"],
  "وايت موكا مثلجة": ["ايس وايت موكا", "وايت موكا ساقعه"],
  "ماتشا ساخنة": ["ماتشا سخنه", "ماتشا", "ماتشا لاتيه", "هوت ماتشا"],
  "ماتشا مثلجة": ["ايس ماتشا", "ماتشا ايس", "ماتشا ساقعه"],
  "ماتشا كلاود فراولة": ["ماتشا فراوله", "ماتشا كلاود بالفراوله", "ستراوبري ماتشا"],
  "ماتشا كلاود بلو بيري": ["ماتشا بلو بيري", "ماتشا توت ازرق", "بلوبيري ماتشا"],
  "ماتشا فرابيه": ["فرابيه ماتشا", "ماتشا فرابتشينو"],
  "قهوة فرابيه": ["فرابتشينو", "فرابيه قهوه", "كوفي فرابيه", "فرابيه كوفي"],
  "كراميل فرابيه": ["فرابيه كراميل", "كراميل فرابتشينو"],
  "سبانش لاتيه فرابيه": ["فرابيه سبانش لاتيه", "سبانيش فرابيه"],
  "فرابيه كراميل مملح": ["سولتد كراميل فرابيه", "فرابيه سولتد كراميل"],
  "موكا فرابيه": ["فرابيه موكا"],
  "وايت موكا فرابيه": ["فرابيه وايت موكا"],
  "فانيليا كراميل فرابيه": ["فرابيه فانيليا كراميل", "فانيليا فرابيه"],
  "فرابيه الفستق": ["بستاشيو فرابيه", "فرابيه بستاشيو", "فرابيه فستق"],
  "فرابيه توفي بالمكسرات": ["توفي نت فرابيه", "فرابيه توفي"],
  "لوتس فرابيه": ["فرابيه لوتس"],
  "كلاسيك موهيتو": ["موهيتو كلاسيك", "موهيتو", "موهيتو ليمون ونعناع", "موهيتو عادي"],
  "موهيتو أزرق": ["بلو موهيتو", "موهيتو ازرق"],
  "موهيتو التفاح": ["موهيتو تفاح", "ابل موهيتو"],
  "موهيتو التوت الأزرق": ["موهيتو بلو بيري", "بلوبيري موهيتو", "موهيتو توت"],
  "باشون موهيتو": ["موهيتو باشون", "موهيتو باشن فروت", "باشن موهيتو"],
  "موهيتو الفراولة": ["موهيتو فراوله", "ستراوبري موهيتو"],
  "موهيتو الخوخ": ["موهيتو خوخ", "بيتش موهيتو"],
  "سموثي التوت الأزرق": ["سموذي بلو بيري", "بلوبيري سموثي", "سموثي توت ازرق"],
  "سموثي الفراولة": ["سموذي فراوله", "ستراوبري سموثي"],
  "سموثي خوخ": ["سموذي خوخ", "بيتش سموثي"],
  "سموثي باشن وخوخ": ["سموذي باشن وخوخ", "باشن بيتش سموثي"],
  "سموثي التفاح الأخضر": ["سموذي تفاح اخضر", "جرين ابل سموثي"],
  "هوت شوكلت": ["هوت شوكليت", "شوكولاته سخنه", "كاكاو", "هوت شوكولاته", "شوكولاته باللبن"],
  "شوكولاتة مثلجة": ["ايس شوكليت", "ايس شوكلت", "شوكولاته ساقعه", "ايس شوكولاته"],
  "دونات اللوتس": ["دونتس لوتس", "دونات لوتس"],
  "دونات بالشوكولاتة البيضاء": ["دونات شوكولاته بيضا", "دونتس وايت شوكليت"],
  "كيكة إنجليزية بالفانيليا": ["انجلش كيك فانيليا", "كيكه فانيليا انجليزي", "كيك فانيليا"],
  "كيك إنجليزي رخامي": ["ماربل كيك", "انجلش كيك ماربل", "كيكه رخاميه"],
  "دونات الشوكولاتة بوسطن": ["بوسطن دونات", "دونات بوسطن", "دونات شوكولاته"],
  "تشيز كيك التوت الأزرق": ["تشيز كيك توت", "تشيزكيك التوت", "بلوبيري تشيز كيك", "تشيز كيك بلو بيري"],
  "كيك ماتيلدا": ["ماتيلدا", "كيكه ماتيلدا", "ماتيلدا كيك"],
  "كيكة الجزر": ["كيك جزر", "كاروت كيك", "كيكه جزر"],
  "كيكة فولكانو النوتيلا": ["فولكانو نوتيلا", "كيك نوتيلا", "نوتيلا فولكانو"],
  "براوني الشوكولاتة": ["براوني شوكولاته", "براونيز", "براوني"],
  "براوني جيرمان": ["جيرمان براوني", "براوني الماني"],
  "تشيز كيك اللوتس": ["تشيزكيك لوتس", "لوتس تشيز كيك"],
  "تيراميسو": ["تراميسو", "تيراميسوا"],
  "كيكة العسل": ["كيك عسل", "هاني كيك", "كيكه عسل"],
  "تريس ليشيس": ["تريس ليتشيس", "تريسليشيس", "كيكه الحليب", "تريس ليشيز"],
  "تارت التفاح": ["ابل تارت", "تارت تفاح"],
  "تارت الليمون والتوت": ["ليمون تارت", "تارت ليمون", "تارت ليمون وتوت"],
  "ميلفه بالسكر": ["ميلفيه سكر", "ميلفه سكر", "ميلفيه"],
  "تارت الشوكولاتة والبندق": ["تارت شوكولاته وبندق", "تارت بندق"],
  "ميلفه التوت": ["ميلفيه توت", "ميلفه توت"],
  "ريد فيلفت": ["ريد فيلفت كيك", "كيكه ريد فيلفت"],
  "كرات كيك الشوكولاتة": ["كيك بولز", "كرات كيك", "شوكولاته كيك بولز"],
  "كلوب تشيف ساندويتش": ["كلوب ساندويتش", "كلوب تشيف", "ساندويتش كلوب", "club sandwich"],
  "ساندويتش تونة": ["تونه ساندويتش", "سندويتش تونه"],
  "باجيت دجاج مدخن": ["باجيت فراخ مدخنه", "ساندويتش فراخ مدخنه", "باجيت فراخ", "سموكد تشيكن باجيت"],
  "فوكاشيا حلومي": ["فوكاشيا حلوم", "ساندويتش حلومي", "حلومي ساندويتش"],
  "بيجل سلمون مدخن": ["بيجل سلمون", "باجل سلمون", "ساندويتش سلمون"],
  "ساندويتش دجاج سويت شيلي": ["ساندويتش فراخ سويت شيلي", "سويت شيلي تشيكن", "فراخ سويت شيلي"],
  "ساندويتش دجاج تندوري": ["ساندويتش فراخ تندوري", "تندوري تشيكن", "فراخ تندوري"],
  "ساندويتش دجاج مكسيكي": ["ساندويتش فراخ مكسيكي", "مكسيكان تشيكن", "فراخ مكسيكي"],
  "راب كيساديا دجاج": ["كيساديا فراخ", "راب فراخ", "تشيكن كيساديا", "كساديا دجاج"],
  "راب كيساديا دجاج حار": ["كيساديا فراخ حاره", "كيساديا سبايسي", "راب فراخ سبايسي"],
  "سلطة سيزر بالدجاج": ["سيزر سالاد", "سلطه سيزر", "سيزر بالفراخ", "سلطه سيزر فراخ", "caesar salad", "chicken caesar"],
  "سلطة تونة": ["تونه سالاد", "سلطه تونه"],
  "كوكيز كيت كات": ["كيت كات كوكيز", "كوكي كيت كات"],
  "كوكيز الشوفان": ["اوتميل كوكيز", "كوكيز شوفان"],
  "سنيكرز كوكيز": ["كوكيز سنيكرز"],
  "كوكيز اللوتس": ["لوتس كوكيز", "كوكيز لوتس"],
  "كوكيز برقائق الشوكولاتة": ["تشوكليت تشيب كوكيز", "كوكيز تشوكليت تشيب", "كوكيز شوكولاته تشيبس"],
  "كوكيز الشوكولاتة لافا": ["لافا كوكيز", "كوكيز لافا"],
  "شاي إفطار إنجليزي": ["شاي", "شاي انجليزي", "انجلش بريكفاست تي", "شاي عادي"],
  "شاي إيرل جراي": ["ايرل جراي", "شاي ايرل جراي"],
  "شاي أخضر بالنعناع": ["شاي اخضر", "جرين تي", "شاي نعناع", "شاي اخضر نعناع"],
  "عصير برتقال": ["برتقال فريش", "اورانج جوس", "عصير برتقان"],
  "عصير مانجو": ["مانجو فريش", "مانجو جوس", "عصير مانجه"],
  "عصير فراولة": ["فراوله فريش", "ستراوبري جوس"],
  "ريد بول كلاسيك": ["ريد بول", "ريدبول"],
  "ريد بول خالي من السكر": ["ريد بول شوجر فري", "ريد بول دايت", "ريد بول من غير سكر"],
  "ريد بول وايت إديشن": ["ريد بول وايت", "وايت اديشن"],
  "مياه معدنية": ["ميه", "مياه", "ازازه ميه", "زجاجه مياه", "ميه معدنيه"],
  "شيبس ملح البحر": ["شيبس", "شيبسي", "راو شيبس", "شيبس ملح"]
};
var TEMP_PAIRS = [
  ["لاتيه", "لاتيه مثلج"],
  ["أمريكانو", "أمريكانو مثلج"],
  ["سبانيش لاتيه", "آيس سبانش لاتيه"],
  ["لاتيه الكراميل المملح", "لاتيه كراميل مملح مثلج"],
  ["كراميل ماكياتو", "كراميل ماكياتو مثلج"],
  ["لاتيه الفستق", "لاتيه الفستق المثلج"],
  ["موكا", "موكا مثلجة"],
  ["وايت موكا", "وايت موكا مثلجة"],
  ["ماتشا ساخنة", "ماتشا مثلجة"],
  ["هوت شوكلت", "شوكولاتة مثلجة"]
];
var GENERICS = [
  {
    phrases: ["ساندويتش فراخ", "سندويتش فراخ", "ساندويتش دجاج", "سندويتش دجاج", "فراخ ساندويتش"],
    question: "تقصد أنهي ساندويتش فراخ؟",
    categories: ["ساندويتشات"],
    nameHas: ["دجاج", "كيساديا"]
  },
  {
    phrases: ["ايس كوفي", "قهوه ساقعه", "قهوه متلجه", "كوفي ساقع"],
    question: "تقصد أنهي قهوة مثلجة؟",
    categories: ["قهوة مثلجة"]
  },
  {
    phrases: ["قهوه", "كوفي", "اسبرسو", "اسبريسو", "قهوه سخنه", "حاجه سخنه", "مشروب سخن", "كافيه"],
    question: "تقصد أنهي قهوة؟",
    categories: ["قهوة ساخنة"]
  },
  {
    phrases: ["حاجه حلوه", "حلو", "حلويات", "ديزيرت", "تحليه"],
    question: "تقصد أنهي حاجة حلوة؟",
    categories: ["حلويات", "معجنات"]
  },
  {
    phrases: ["كيك", "كيكه"],
    question: "تقصد أنهي كيك؟",
    categories: ["حلويات", "معجنات"],
    nameHas: ["كيك"]
  },
  {
    phrases: ["ساندويتش", "سندويتش", "سندوتش"],
    question: "تقصد أنهي ساندويتش؟",
    categories: ["ساندويتشات"]
  },
  {
    phrases: ["سلطه", "سالاد"],
    question: "تقصد أنهي سلطة؟",
    categories: ["سلطات"]
  },
  {
    phrases: ["معجنات", "مخبوزات", "مخبوز", "دونات", "دونتس"],
    question: "تقصد أنهي معجنات؟",
    categories: ["معجنات"]
  },
  {
    phrases: ["كوكيز", "كوكي"],
    question: "تقصد أنهي كوكيز؟",
    categories: ["كوكيز"]
  },
  {
    phrases: ["عصير", "جوس", "عصير فريش", "فريش"],
    question: "تقصد أنهي عصير؟",
    categories: ["شاي وعصير"],
    nameHas: ["عصير"]
  },
  {
    phrases: ["مشروب غازي", "صودا", "حاجه ساقعه", "مشروب ساقع"],
    question: "تقصد أنهي مشروب؟",
    categories: ["مشروبات غازية"]
  },
  {
    phrases: ["فرابيه", "فرابتشينو"],
    question: "تقصد أنهي فرابيه؟",
    categories: ["فرابيه", "ماتشا"]
  },
  {
    phrases: ["سموثي", "سموذي"],
    question: "تقصد أنهي سموثي؟",
    categories: ["سموذي"]
  },
  {
    phrases: ["مشروب", "حاجه اشربها"],
    question: "تقصد أنهي مشروب؟",
    categories: ["قهوة ساخنة", "قهوة مثلجة", "موهيتو", "سموذي"]
  }
];
var ABSENT = [
  { words: ["كرواسون", "باتيه", "فطير", "بوريك", "كرواسونات"], categories: ["معجنات"] },
  { words: ["بيبسي", "كولا", "كوكاكولا", "سفن", "سبرايت", "فانتا"], categories: ["مشروبات غازية"] },
  { words: ["برجر", "بيتزا", "شاورما", "كريب"], categories: ["ساندويتشات"] },
  { words: ["ايس كريم", "جيلاتي"], categories: ["حلويات"] }
];
var QTY_WORDS = {
  "واحد": 1,
  "واحده": 1,
  "واحدة": 1,
  "اتنين": 2,
  "اثنين": 2,
  "تنين": 2,
  "اتنان": 2,
  "زوج": 2,
  "جوز": 2,
  "تلاته": 3,
  "ثلاثه": 3,
  "اربعه": 4,
  "خمسه": 5,
  "سته": 6,
  "سبعه": 7,
  "تمانيه": 8,
  "ثمانيه": 8,
  "تسعه": 9,
  "عشره": 10,
  "حداشر": 11,
  "اتناشر": 12,
  "عشرين": 20,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  dozen: 12,
  pair: 2
};
var QTY_PHRASES = [
  ["نص دسته", 6],
  ["نصف دسته", 6],
  ["ربع دسته", 3],
  ["تلت دسته", 4],
  ["دسته", 12],
  ["دستة", 12],
  ["half dozen", 6]
];
var NOTE_DEFS = [
  [["سكر علي الريحه", "عالريحه", "على الريحه", "سكر عالريحه"], "سكر على الريحة"],
  [["سكر ساده", "ساده", "من غير سكر خالص"], "من غير سكر"],
  [["سكر مظبوط", "مظبوط"], "سكر مظبوط"],
  [["سكر مانو", "مانو"], "سكر مانو"],
  [["سكر قليل", "سكر خفيف", "حلو قليل", "مش حلو اوي", "سكر اقل"], "سكر قليل"],
  [["سكر زياده", "حلو زياده", "سكر اكتر"], "سكر زيادة"],
  [["سكر دايت", "سكر ستيفيا", "ستيفيا"], "سكر دايت"],
  [["تلج قليل", "ثلج قليل", "تلج خفيف"], "ثلج قليل"],
  [["تلج زياده", "ثلج زياده", "تلج كتير"], "ثلج زيادة"],
  [["دبل شوت", "شوت دبل", "دوبل شوت"], "دبل شوت"],
  [["تريبل شوت", "شوت تريبل"], "تريبل شوت"],
  [["شوت زياده", "اكسترا شوت", "شوت اكسترا"], "شوت زيادة"],
  [["شوت اقل", "شوت خفيف"], "شوت أقل"],
  [["قهوه خفيفه", "خفيف", "خفيفه"], "خفيف"],
  [["قهوه تقيله", "تقيل", "تقيله", "تقيل شويه"], "تقيل"],
  [["لبن شوفان", "حليب شوفان", "اوتميلك"], "لبن شوفان"],
  [["لبن لوز", "حليب لوز"], "لبن لوز"],
  [["لبن جوز هند", "حليب جوز هند"], "لبن جوز هند"],
  [["لبن خالي الدسم", "لبن خالي", "سكيمد ميلك"], "لبن خالي الدسم"],
  [["لبن زياده", "حليب زياده"], "لبن زيادة"],
  [["كريمه زياده", "اكسترا كريمه", "ويبد كريم"], "كريمة زيادة"],
  [["كراميل زياده", "صوص كراميل زياده"], "كراميل زيادة"],
  [["صوص زياده", "اكسترا صوص"], "صوص زيادة"],
  [["صوص علي جنب", "الصوص علي جنب", "صوص بره"], "صوص على جنب"],
  [["دريسنج علي جنب", "الدريسنج علي جنب"], "دريسنج على جنب"],
  [["دريسنج زياده"], "دريسنج زيادة"],
  [["جبنه زياده", "اكسترا جبنه", "جبن زياده"], "جبنة زيادة"],
  [["فراخ زياده", "دجاج زياده"], "فراخ زيادة"],
  [["تونه زياده"], "تونة زيادة"],
  [["شوكولاته زياده", "شوكلت زياده"], "شوكولاتة زيادة"],
  [["مكسرات زياده"], "مكسرات زيادة"],
  [["نعناع زياده"], "نعناع زيادة"],
  [["ليمون زياده", "ليمون"], "ليمون"],
  [["زيت زيتون"], "زيت زيتون"],
  [["ملح قليل"], "ملح قليل"],
  [["من غير جلوتين", "خالي جلوتين", "جلوتين فري"], "من غير جلوتين"],
  [["يتقطع نصين", "متقطع نصين", "قطعه نصين", "يتقسم نصين"], "يتقطع نصين"],
  [["يتقطع", "متقطع", "قطعهولي"], "يتقطع"],
  [["سخنهولي", "يتسخن", "متسخن", "سخنها", "تسخين", "يدفي", "دفيه"], "متسخّن"],
  [["توستد", "محمص", "متحمص", "تحميص"], "محمّص"],
  [["سبايسي", "حار", "شطه", "حراق"], "سبايسي"],
  [["مش حار", "مش سبايسي", "من غير شطه"], "مش حار"],
  [["قرفه زياده", "قرفه"], "قرفة"],
  [["فانيليا زياده"], "فانيليا زيادة"],
  [["حجم صغير", "صغير", "سمول"], "حجم صغير"],
  [["حجم وسط", "وسط", "ميديم"], "حجم وسط"],
  [["حجم كبير", "كبير", "لارج"], "حجم كبير"],
  [["دافي", "دافيه"], "دافي"],
  [["سخن اوي", "سخن قوي"], "سخن أوي"],
  [["no sugar", "sugar free"], "من غير سكر"],
  [["less sugar"], "سكر قليل"],
  [["extra sugar"], "سكر زيادة"],
  [["no ice"], "من غير ثلج"],
  [["less ice"], "ثلج قليل"],
  [["extra shot", "double shot"], "شوت زيادة"],
  [["oat milk"], "لبن شوفان"],
  [["almond milk"], "لبن لوز"],
  [["extra cream"], "كريمة زيادة"],
  [["no cream"], "من غير كريمة"],
  [["extra cheese"], "جبنة زيادة"],
  [["no onion"], "من غير بصل"],
  [["toasted"], "محمّص"],
  [["spicy"], "سبايسي"],
  [["not spicy"], "مش حار"],
  [["large"], "حجم كبير"],
  [["medium"], "حجم وسط"],
  [["small"], "حجم صغير"]
];
var NEG_NOUNS = {
  "سكر": "سكر",
  "تلج": "ثلج",
  "ثلج": "ثلج",
  "كريمه": "كريمة",
  "لبن": "لبن",
  "حليب": "لبن",
  "نعناع": "نعناع",
  "بصل": "بصل",
  "طماطم": "طماطم",
  "خس": "خس",
  "جبنه": "جبنة",
  "جبن": "جبنة",
  "صوص": "صوص",
  "مايونيز": "مايونيز",
  "مخلل": "مخلل",
  "بيض": "بيض",
  "لحمه": "لحمة",
  "شوكولاته": "شوكولاتة",
  "مكسرات": "مكسرات",
  "ليمون": "ليمون",
  "قرفه": "قرفة",
  "كراميل": "كراميل",
  "دريسنج": "دريسنج",
  "جلوتين": "جلوتين",
  "ملح": "ملح",
  "زيت": "زيت",
  "شطه": "شطة",
  "فلفل": "فلفل",
  "خيار": "خيار",
  "زيتون": "زيتون"
};
var EXTRA_NOUNS = {
  "جبنه": "جبنة",
  "صوص": "صوص",
  "فراخ": "فراخ",
  "دجاج": "فراخ",
  "تونه": "تونة",
  "كراميل": "كراميل",
  "شوكولاته": "شوكولاتة",
  "كريمه": "كريمة",
  "سكر": "سكر",
  "تلج": "ثلج",
  "ثلج": "ثلج",
  "نعناع": "نعناع",
  "ليمون": "ليمون",
  "مكسرات": "مكسرات",
  "دريسنج": "دريسنج",
  "لبن": "لبن",
  "خس": "خس",
  "طماطم": "طماطم",
  "بصل": "بصل",
  "مخلل": "مخلل"
};
var HOT_WORDS = new Set(["سخن", "سخنه", "هوت", "ساخن", "ساخنه"]);
var ICED_WORDS = new Set(["ساقع", "ساقعه", "بارد", "بارده", "مثلج", "مثلجه", "متلج", "ايس", "ايسد"]);
var FILLER = new Set("عايز عاوز عايزه عايزين لو سمحت من فضلك ممكن ياريت هات هاتلي هاتي جيب جيبلي اطلب طلب كمان و او بس شكرا بسرعه دلوقتي حالا يا باشا لو سمحتي انا احنا عنده عندك فيه في علي من ده دي دول كده كدا تمام ماشي اوك please i want order get me and a an the of with for".split(" "));
var NEGATORS = new Set(["مش", "بلاش", "شيل", "شيلي", "بدل", "لا", "غير", "الغي", "الغاء"]);
var DUP_WORDS = new Set(["زيه", "زيها", "نفسه", "نفسها", "نفس", "زايه"]);
function aliasesFor(item) {
  const set = new Map;
  const add = (p) => {
    const toks = normalize(p).split(" ").filter(Boolean).map(canon);
    if (!toks.length)
      return;
    set.set(toks.join(" "), toks);
    if (toks.length === 2)
      set.set([toks[1], toks[0]].join(" "), [toks[1], toks[0]]);
  };
  add(item.nameAr);
  add(item.nameEn);
  for (const a of ALIASES[item.nameAr] ?? [])
    add(a);
  return [...set.values()].sort((a, b) => b.length - a.length);
}
function parseVoiceOrder(text, menuItems) {
  const tokens = normalize(text).split(" ").filter(Boolean);
  const consumed = new Array(tokens.length).fill(false);
  const byName = new Map(menuItems.map((m) => [m.nameAr, m]));
  const aliasIndex = menuItems.map((item) => ({ item, aliases: aliasesFor(item) }));
  const variants = (t) => {
    const out = [canon(t)];
    if (t.startsWith("و") && t.length > 2)
      out.push(canon(t.slice(1)));
    if (t.startsWith("ب") && t.length > 2)
      out.push(canon(t.slice(1)));
    if (t.startsWith("وب") && t.length > 3)
      out.push(canon(t.slice(2)));
    return [...new Set(out)];
  };
  const tokEq = (t, aliasTok) => variants(t).includes(aliasTok);
  const genericAt = (i) => {
    let best = null;
    for (const g of GENERICS) {
      for (const p of g.phrases) {
        const pt = normalize(p).split(" ").map(canon);
        if (i + pt.length > tokens.length)
          continue;
        if (pt.every((w, k) => tokEq(tokens[i + k], w)) && (!best || pt.length > best.len)) {
          best = { g, len: pt.length };
        }
      }
    }
    return best;
  };
  const exactAt = (i) => {
    let best = null;
    for (const { item, aliases } of aliasIndex) {
      for (const alias of aliases) {
        if (i + alias.length > tokens.length)
          continue;
        if (alias.every((w, k) => tokEq(tokens[i + k], w))) {
          if (!best || alias.length > best.len)
            best = { item, len: alias.length, score: 1 };
        }
        const joinedAlias = alias.join("");
        for (let len = 1;len <= 3 && i + len <= tokens.length; len++) {
          if (len === alias.length)
            continue;
          const joinedTok = tokens.slice(i, i + len).map((t) => variants(t)[variants(t).length - 1]).join("");
          if (joinedTok === joinedAlias && joinedAlias.length >= 4) {
            if (!best || len > best.len)
              best = { item, len, score: 0.98 };
          }
        }
      }
    }
    return best;
  };
  const knownWord = (t) => {
    const vs = variants(t);
    return vs.some((v) => FILLER.has(v) || NEGATORS.has(v) || DUP_WORDS.has(v) || HOT_WORDS.has(v) || ICED_WORDS.has(v) || QTY_WORDS[v] !== undefined || ["دسته", "نص", "نصف", "ربع", "تلت"].includes(v) || NEG_NOUNS[v] !== undefined || EXTRA_NOUNS[v] !== undefined || NOTE_DEFS.some(([pats]) => pats.some((p) => normalize(p).split(" ").map(canon).includes(v))));
  };
  const fuzzyAt = (i, minLen = 1) => {
    const scored = [];
    for (let len = minLen;len <= 3 && i + len <= tokens.length; len++) {
      const phrase = tokens.slice(i, i + len).map((t) => variants(t)[variants(t).length - 1]).join(" ");
      if (phrase.replace(/\s/g, "").length < 4)
        continue;
      if (len === 1 && knownWord(tokens[i]))
        continue;
      for (const { item, aliases } of aliasIndex) {
        let best = 0;
        for (const alias of aliases) {
          if (Math.abs(alias.join("").length - phrase.replace(/\s/g, "").length) > 3)
            continue;
          best = Math.max(best, similarity(phrase, alias.join(" ")));
        }
        if (best >= 0.6)
          scored.push({ item, len, score: best });
      }
    }
    scored.sort((a, b) => b.score - a.score || b.len - a.len);
    const top = scored[0];
    if (!top)
      return { hits: [], len: 0 };
    const seen = new Set;
    const hits = [];
    for (const h of scored) {
      if (h.len !== top.len || seen.has(h.item.id))
        continue;
      seen.add(h.item.id);
      hits.push(h);
      if (hits.length >= 3)
        break;
    }
    return { hits, len: top.len };
  };
  const mentions = [];
  const mkMention = (p) => ({
    item: null,
    generic: null,
    dup: false,
    phrase: tokens.slice(p.start, p.end).join(" "),
    confidence: 1,
    negated: false,
    removed: false,
    qty: 1,
    qtySet: false,
    notes: [],
    temp: null,
    split: null,
    clarification: null,
    ...p
  });
  const isNegated = (i) => {
    const prev = tokens.slice(Math.max(0, i - 3), i).map((t) => variants(t)[0]);
    const last = prev[prev.length - 1];
    if (last && ["مش", "بلاش", "شيل", "شيلي", "بدل", "الغي"].includes(last))
      return true;
    if (prev[prev.length - 2] === "مش" && ["عايز", "عاوز"].includes(last ?? ""))
      return true;
    return false;
  };
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (variants(t).some((v) => DUP_WORDS.has(v)) && mentions.some((m) => !m.removed && !m.negated)) {
      mentions.push(mkMention({ start: i, end: i + 1, dup: true, negated: isNegated(i) }));
      i += 1;
      continue;
    }
    const exact = exactAt(i);
    const gen = genericAt(i);
    if (exact && (!gen || exact.len >= gen.len)) {
      if (i + exact.len < tokens.length && !knownWord(tokens[i + exact.len])) {
        const fz = fuzzyAt(i, exact.len + 1);
        const top = fz.hits[0];
        if (top && fz.len > exact.len && top.score >= 0.8 && !(fz.hits[1] && top.score - fz.hits[1].score < 0.04)) {
          mentions.push(mkMention({
            start: i,
            end: i + fz.len,
            item: top.item,
            confidence: Math.round(top.score * 100) / 100,
            negated: isNegated(i)
          }));
          i += fz.len;
          continue;
        }
      }
      mentions.push(mkMention({
        start: i,
        end: i + exact.len,
        item: exact.item,
        confidence: exact.score,
        negated: isNegated(i)
      }));
      i += exact.len;
      continue;
    }
    if (gen) {
      mentions.push(mkMention({ start: i, end: i + gen.len, generic: gen.g, negated: isNegated(i) }));
      i += gen.len;
      continue;
    }
    const absentWord = ABSENT.some((a) => a.words.some((w) => normalize(w).split(" ").every((x, k) => tokens[i + k] !== undefined && tokEq(tokens[i + k], canon(x)))));
    if (!knownWord(t) && t.length >= 4 && !absentWord) {
      const { hits, len } = fuzzyAt(i);
      const top = hits[0];
      if (top) {
        const second = hits[1];
        const phraseLen = tokens.slice(i, i + len).join("").length;
        const accept = top.score >= 0.8 || top.score >= 0.75 && phraseLen >= 5;
        const ambiguous = !!second && top.score - second.score < 0.04 && top.score < 0.97;
        if (accept && !ambiguous) {
          mentions.push(mkMention({
            start: i,
            end: i + len,
            item: top.item,
            confidence: Math.round(top.score * 100) / 100,
            negated: isNegated(i)
          }));
          i += len;
          continue;
        }
        if (top.score >= 0.62) {
          const m = mkMention({ start: i, end: i + len, confidence: top.score, negated: isNegated(i) });
          m.clarification = {
            phrase: m.phrase,
            question: `تقصد «${m.phrase}» دي أنهي واحدة؟`,
            options: hits.map((h) => ({
              menuItemId: h.item.id,
              nameAr: h.item.nameAr,
              price: h.item.price,
              qty: 1,
              note: "",
              confidence: Math.round(h.score * 100) / 100
            }))
          };
          mentions.push(m);
          i += len;
          continue;
        }
      }
    }
    i += 1;
  }
  for (const m of mentions)
    for (let k = m.start;k < m.end; k++)
      consumed[k] = true;
  const qtyAt = (idx) => {
    for (const [p, q] of QTY_PHRASES) {
      const pt = normalize(p).split(" ").map(canon);
      if (pt.every((w, k) => tokens[idx + k] !== undefined && tokEq(tokens[idx + k], w))) {
        return { qty: q, len: pt.length };
      }
    }
    const vs = variants(tokens[idx] ?? "");
    for (const v of vs) {
      if (/^\d+$/.test(v))
        return { qty: Math.min(20, Math.max(1, parseInt(v, 10))), len: 1 };
      if (QTY_WORDS[v] !== undefined)
        return { qty: QTY_WORDS[v], len: 1 };
    }
    return null;
  };
  const analyzeGap = (from, to) => {
    const info = { notes: [], qtyFirst: null, qtyLast: null, temp: null, split: null, eachQty: null, deQty: [] };
    const used = new Set;
    const mark = (a, b) => {
      for (let k = a;k < b; k++) {
        used.add(k);
        consumed[k] = true;
      }
    };
    const segStarts = [];
    for (let k = from;k < to; k++) {
      const vs = variants(tokens[k]);
      if (vs.some((v) => ["واحد", "واحده", "التاني", "التانيه", "تاني"].includes(v)))
        segStarts.push(k);
    }
    if (segStarts.length >= 2) {
      const segs = [];
      segStarts.forEach((s, si) => {
        const segEnd = si + 1 < segStarts.length ? segStarts[si + 1] : to;
        const sub = analyzeNotesOnly(s + 1, segEnd);
        segs.push({ qty: 1, note: sub.notes.join("، ") });
        mark(s, segEnd);
      });
      info.split = segs;
      return info;
    }
    for (let k = from;k + 1 < to; k++) {
      if (variants(tokens[k]).includes("كل") && variants(tokens[k + 1]).some((v) => v === "واحد" || v === "واحده")) {
        const before = k > from ? qtyAt(k - 1) : null;
        const after = k + 2 < to ? qtyAt(k + 2) : null;
        info.eachQty = after?.qty ?? before?.qty ?? null;
        mark(k, k + 2 + (after?.len ?? 0));
        if (before && !after)
          mark(k - 1, k);
      }
    }
    for (let k = from;k < to; k++) {
      const q = qtyAt(k);
      if (q && tokens[k + q.len] !== undefined && variants(tokens[k + q.len]).includes("من") && ["ده", "دي", "دول", "دا"].includes(variants(tokens[k + q.len + 1] ?? "")[0] ?? "")) {
        info.deQty.push(q.qty);
        mark(k, k + q.len + 2);
      }
    }
    const notesInfo = analyzeNotesOnly(from, to, used);
    info.notes = notesInfo.notes;
    info.temp = notesInfo.temp;
    for (let k = from;k < to; k++) {
      if (used.has(k))
        continue;
      const q = qtyAt(k);
      if (q) {
        if (info.qtyFirst === null)
          info.qtyFirst = q.qty;
        info.qtyLast = q.qty;
        mark(k, k + q.len);
        k += q.len - 1;
      }
    }
    return info;
  };
  const analyzeNotesOnly = (from, to, presetUsed) => {
    const notes = [];
    let temp = null;
    const used = presetUsed ?? new Set;
    const mark = (a, b) => {
      for (let k = a;k < b; k++) {
        used.add(k);
        consumed[k] = true;
      }
    };
    const push = (n) => {
      if (!notes.includes(n))
        notes.push(n);
    };
    const defs = NOTE_DEFS.flatMap(([pats, canonNote]) => pats.map((p) => ({ toks: normalize(p).split(" ").map(canon), note: canonNote }))).sort((a, b) => b.toks.length - a.toks.length);
    for (const d of defs) {
      for (let k = from;k + d.toks.length <= to; k++) {
        if ([...Array(d.toks.length).keys()].some((o) => used.has(k + o)))
          continue;
        if (d.toks.every((w, o) => tokEq(tokens[k + o], w))) {
          push(d.note);
          mark(k, k + d.toks.length);
        }
      }
    }
    for (let k = from;k < to; k++) {
      if (used.has(k))
        continue;
      const vs = variants(tokens[k]);
      const isNeg = vs.some((v) => ["شيل", "شيلي", "بلاش", "بدون"].includes(v)) || vs.includes("من") && variants(tokens[k + 1] ?? "").includes("غير");
      if (isNeg) {
        const nounIdx = vs.includes("من") ? k + 2 : k + 1;
        const noun = variants(tokens[nounIdx] ?? "").map((v) => NEG_NOUNS[v]).find(Boolean);
        if (noun) {
          push(`من غير ${noun}`);
          mark(k, nounIdx + 1);
          continue;
        }
      }
      if (vs.some((v) => v === "زياده" || v === "اكسترا")) {
        const noun = variants(tokens[k + 1] ?? "").map((v) => EXTRA_NOUNS[v]).find(Boolean);
        if (noun) {
          push(`${noun} زيادة`);
          mark(k, k + 2);
          continue;
        }
      }
      const extraNoun = vs.map((v) => EXTRA_NOUNS[v]).find(Boolean);
      if (extraNoun && variants(tokens[k + 1] ?? "").some((v) => v === "زياده")) {
        push(`${extraNoun} زيادة`);
        mark(k, k + 2);
        continue;
      }
      if (vs.some((v) => HOT_WORDS.has(v))) {
        temp = "hot";
        mark(k, k + 1);
        continue;
      }
      if (vs.some((v) => ICED_WORDS.has(v))) {
        temp = "iced";
        mark(k, k + 1);
        continue;
      }
    }
    return { notes, temp };
  };
  const applyGap = (m, info, qtyPick) => {
    const q = qtyPick === "first" ? info.qtyFirst : info.qtyLast;
    if (q !== null && !m.qtySet) {
      m.qty = q;
      m.qtySet = true;
    }
    for (const n of info.notes)
      if (!m.notes.includes(n))
        m.notes.push(n);
    if (info.temp)
      m.temp = info.temp;
    if (info.split)
      m.split = info.split;
  };
  const live = mentions;
  if (live.length) {
    applyGap(live[0], analyzeGap(0, live[0].start), "last");
    for (let idx = 0;idx + 1 < live.length; idx++) {
      const a = live[idx], b = live[idx + 1];
      let boundary = -1;
      for (let k = a.end;k < b.start; k++) {
        if (tokens[k] === "و" || variants(tokens[k]).includes("كمان"))
          boundary = k;
      }
      if (boundary >= 0) {
        consumed[boundary] = true;
        applyGap(a, analyzeGap(a.end, boundary), "first");
        applyGap(b, analyzeGap(boundary + 1, b.start), "last");
      } else {
        const info = analyzeGap(a.end, b.start);
        const gapLen = b.start - a.end;
        if (info.qtyFirst !== null && gapLen <= 2 && info.notes.length === 0 && !info.split) {
          applyGap(b, info, "last");
        } else {
          applyGap(a, info, "first");
          if (info.qtyLast !== null && info.qtyLast !== info.qtyFirst) {
            b.qty = info.qtyLast;
            b.qtySet = true;
          }
        }
      }
    }
    const lastM = live[live.length - 1];
    const tail = analyzeGap(lastM.end, tokens.length);
    applyGap(lastM, tail, "first");
    if (tail.eachQty !== null)
      for (const m of live) {
        m.qty = tail.eachQty;
        m.qtySet = true;
      }
    if (tail.deQty.length) {
      tail.deQty.forEach((q, di) => {
        const target = live[Math.min(di, live.length - 1)];
        if (di < live.length) {
          target.qty = q;
          target.qtySet = true;
        } else {
          const copy = { ...target, qty: q, qtySet: true, notes: [...target.notes] };
          live.push(copy);
        }
      });
    }
  }
  const resolved = [];
  for (const m of live) {
    if (m.negated) {
      const key = m.item?.id;
      const earlier = key !== undefined ? [...resolved].reverse().find((r) => r.item?.id === key && !r.removed) : undefined;
      if (earlier)
        earlier.removed = true;
      m.removed = true;
      continue;
    }
    if (m.dup) {
      const prev = [...resolved].reverse().find((r) => !r.removed && r.item);
      if (!prev?.item) {
        m.removed = true;
        continue;
      }
      m.item = prev.item;
      if (!m.qtySet)
        m.qty = 1;
      if (!m.notes.length && !m.temp)
        m.notes = [...prev.notes];
    }
    if (m.item && m.temp) {
      const pair = TEMP_PAIRS.find(([h, c]) => h === m.item.nameAr || c === m.item.nameAr);
      if (pair) {
        const targetName = m.temp === "iced" ? pair[1] : pair[0];
        const target = byName.get(targetName);
        if (target && target.id !== m.item.id)
          m.item = target;
      } else if (!["ساندويتشات", "سلطات", "حلويات", "معجنات", "كوكيز"].includes(m.item.category)) {
        const note = m.temp === "iced" ? "ساقع" : "سخن";
        if (!m.notes.includes(note))
          m.notes.push(note);
      } else if (m.temp === "hot" && !m.notes.includes("متسخّن")) {
        m.notes.push("متسخّن");
      }
    }
    resolved.push(m);
  }
  const items = [];
  const clarifications = [];
  const genericOptions = (m) => {
    const g = m.generic;
    let pool = menuItems.filter((x) => g.categories.includes(x.category));
    if (g.nameHas)
      pool = pool.filter((x) => g.nameHas.some((s) => x.nameAr.includes(s)));
    pool = [...pool].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
    return pool.slice(0, 6).map((x) => ({
      menuItemId: x.id,
      nameAr: x.nameAr,
      price: x.price,
      qty: m.qty,
      note: m.notes.join("، "),
      confidence: 0.5,
      ...m.split ? { split: m.split } : {}
    }));
  };
  for (const m of resolved) {
    if (m.removed)
      continue;
    if (m.generic) {
      clarifications.push({ phrase: m.phrase, question: m.generic.question, options: genericOptions(m) });
      continue;
    }
    if (m.clarification) {
      for (const o of m.clarification.options) {
        o.qty = m.qty;
        o.note = m.notes.join("، ");
        if (m.split)
          o.split = m.split;
      }
      clarifications.push(m.clarification);
      continue;
    }
    if (!m.item)
      continue;
    if (m.split && m.split.length >= 2) {
      const covered = m.split.reduce((s, x) => s + x.qty, 0);
      for (const s of m.split) {
        items.push({
          menuItemId: m.item.id,
          nameAr: m.item.nameAr,
          price: m.item.price,
          qty: s.qty,
          note: s.note,
          confidence: m.confidence
        });
      }
      if (m.qty > covered) {
        items.push({
          menuItemId: m.item.id,
          nameAr: m.item.nameAr,
          price: m.item.price,
          qty: m.qty - covered,
          note: m.notes.join("، "),
          confidence: m.confidence
        });
      }
      continue;
    }
    const note = m.notes.join("، ");
    const ex = items.find((x) => x.menuItemId === m.item.id && x.note === note);
    if (ex)
      ex.qty = Math.min(20, ex.qty + m.qty);
    else
      items.push({
        menuItemId: m.item.id,
        nameAr: m.item.nameAr,
        price: m.item.price,
        qty: m.qty,
        note,
        confidence: m.confidence
      });
  }
  const leftover = [];
  tokens.forEach((t, k) => {
    if (consumed[k])
      return;
    const vs = variants(t);
    if (vs.some((v) => FILLER.has(v) || NEGATORS.has(v) || DUP_WORDS.has(v) || QTY_WORDS[v] !== undefined || /^\d+$/.test(v))) {
      consumed[k] = true;
      return;
    }
    leftover.push(t);
  });
  const unmatched = [...new Set(leftover)].join(" ");
  let suggestions = [];
  if (unmatched) {
    const absent = ABSENT.find((a) => a.words.some((w) => unmatched.includes(normalize(w))));
    if (absent) {
      suggestions = menuItems.filter((x) => absent.categories.includes(x.category)).slice(0, 3).map((x) => ({
        menuItemId: x.id,
        nameAr: x.nameAr,
        price: x.price,
        qty: 1,
        note: "",
        confidence: 0.4
      }));
    } else {
      const scored = aliasIndex.map(({ item, aliases }) => ({
        item,
        score: Math.max(...aliases.map((a) => similarity(unmatched, a.join(" "))))
      })).filter((s) => s.score >= 0.35).sort((a, b) => b.score - a.score).slice(0, 3);
      suggestions = scored.map((s) => ({
        menuItemId: s.item.id,
        nameAr: s.item.nameAr,
        price: s.item.price,
        qty: 1,
        note: "",
        confidence: Math.round(s.score * 100) / 100
      }));
    }
  }
  return { items, unmatched, clarifications, suggestions };
}
export {
  normalize,
  parseVoiceOrder
};
