// Local Arabic voice-order parser — no model, no external service.
// Matches a spoken/typed Egyptian-Arabic (or English) cafe order against
// the real menu: item names + common spoken aliases, quantities in words
// or digits, and per-item notes (سكر قليل، من غير ثلج، شوت زيادة…).
// Anything it cannot match is reported back in `unmatched`, never invented.

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function normalize(s) {
  return String(s ?? "")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const stripAl = (w) => (w.startsWith("ال") && w.length > 3 ? w.slice(2) : w);
const deAl = (phrase) => phrase.split(" ").map(stripAl).join(" ");

// Spoken aliases customers actually say, keyed by exact menu nameAr.
const ALIASES = {
  "كابتشينو": ["كابوتشينو", "كابتشينو سخن"],
  "لاتيه": ["كافيه لاتيه", "لاتي"],
  "لاتيه مثلج": ["ايس لاتيه", "لاتيه ايس", "ايس كوفي لاتيه"],
  "آيس سبانش لاتيه": ["ايس سبانيش لاتيه", "سبانش لاتيه مثلج", "سبانيش لاتيه"],
  "سبانيش لاتيه": ["سبانش لاتيه"],
  "أمريكانو مثلج": ["ايس امريكانو", "امريكانو ايس"],
  "قهوة فرابيه": ["فرابتشينو", "فرابيه قهوه", "كوفي فرابيه"],
  "كراميل فرابيه": ["فرابيه كراميل"],
  "ماتشا مثلجة": ["ايس ماتشا", "ماتشا ايس"],
  "ماتشا ساخنة": ["ماتشا سخنه", "ماتشا"],
  "هوت شوكلت": ["هوت شوكليت", "شوكولاته سخنه", "كاكاو"],
  "شوكولاتة مثلجة": ["ايس شوكليت", "ايس شوكلت"],
  "تشيز كيك التوت الأزرق": ["تشيز كيك توت", "تشيزكيك التوت"],
  "تشيز كيك اللوتس": ["تشيزكيك لوتس"],
  "كيك ماتيلدا": ["ماتيلدا", "كيكه ماتيلدا"],
  "تريس ليشيس": ["تريس ليتشيس", "تريسليشيس", "كيكه الحليب"],
  "كلاسيك موهيتو": ["موهيتو كلاسيك", "موهيتو"],
  "مياه معدنية": ["ميه", "مياه", "ازازه ميه", "زجاجه مياه"],
  "عصير برتقال": ["برتقال فريش"],
  "شاي إفطار إنجليزي": ["شاي", "شاي انجليزي"],
  "قهوة فرنسي": ["قهوه فرنساوي"],
  "موكا": ["كافيه موكا"],
  "موكا مثلجة": ["ايس موكا"],
  "ريد بول كلاسيك": ["ريد بول"],
};

const QTY_WORDS = {
  "واحد": 1, "واحده": 1, "اتنين": 2, "اثنين": 2, "تنين": 2, "جوز": 2,
  "تلاته": 3, "ثلاثه": 3, "اربعه": 4, "خمسه": 5, "سته": 6, "سبعه": 7,
  "تمانيه": 8, "ثمانيه": 8, "تسعه": 9, "عشره": 10,
  "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
  "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
};

const NOTE_PHRASES = [
  "من غير سكر", "سكر قليل", "سكر زياده", "سكر دايت", "حلو زياده", "مش حلو",
  "من غير تلج", "من غير ثلج", "تلج قليل", "ثلج قليل", "تلج زياده", "ثلج زياده",
  "شوت زياده", "دبل شوت", "شوت اقل", "قهوه خفيفه", "قهوه تقيله", "تقيل شويه",
  "لبن شوفان", "حليب شوفان", "لبن لوز", "حليب لوز", "لبن جوز هند", "من غير لبن",
  "كريمه زياده", "من غير كريمه", "كراميل زياده", "صوص زياده", "قرفه",
  "سخن اوي", "سخن قوي", "دافي", "من غير نعناع", "نعناع زياده", "ليمون زياده",
  "من غير شوكولاته", "شوكولاته زياده", "مكسرات زياده", "من غير مكسرات",
  "no sugar", "less sugar", "extra sugar", "no ice", "less ice", "extra shot",
  "oat milk", "almond milk", "extra cream", "no cream",
];

const FILLER = new Set(("عايز عاوز عايزه لو سمحت من فضلك ممكن ياريت هات هاتلي اطلب طلب كمان و او بس شكرا بسرعه دلوقتي حالا please i want order get me and a an the of").split(" "));

function aliasesFor(item) {
  const set = new Set();
  const add = (p) => { const n = normalize(p); if (n) { set.add(n); set.add(deAl(n)); } };
  add(item.nameAr); add(item.nameEn);
  for (const a of ALIASES[item.nameAr] ?? []) add(a);
  return [...set].sort((a, b) => b.length - a.length);
}

export function parseVoiceOrder(text, menuItems) {
  const norm = " " + normalize(text) + " ";
  const taken = new Array(norm.length).fill(false);
  const claim = (start, end) => { for (let i = start; i < end; i++) taken[i] = true; };
  const free = (start, end) => { for (let i = start; i < end; i++) if (taken[i]) return false; return true; };

  // 1) Find item mentions, longest alias first so «لاتيه مثلج» beats «لاتيه».
  const candidates = [];
  for (const item of menuItems) {
    for (const alias of aliasesFor(item)) {
      let idx = 0;
      while (true) {
        const at = norm.indexOf(" " + alias + " ", idx);
        const atW = norm.indexOf(" و" + alias + " ", idx);
        const found = at !== -1 && (atW === -1 || at <= atW)
          ? { start: at + 1, end: at + 1 + alias.length }
          : atW !== -1 ? { start: atW + 2, end: atW + 2 + alias.length } : null;
        if (!found) break;
        candidates.push({ item, ...found, len: alias.length });
        idx = found.end;
      }
    }
  }
  candidates.sort((a, b) => b.len - a.len || a.start - b.start);
  const mentions = [];
  for (const c of candidates) {
    if (!free(c.start, c.end)) continue;
    claim(c.start, c.end);
    mentions.push(c);
  }
  mentions.sort((a, b) => a.start - b.start);

  // 2) Quantities: word/digit right before the item (or right after it).
  const qtyNear = (m) => {
    const before = norm.slice(Math.max(0, m.start - 14), m.start).trim().split(" ").filter(Boolean);
    const after = norm.slice(m.end, m.end + 12).trim().split(" ").filter(Boolean);
    for (const tok of [before[before.length - 1], after[0]]) {
      if (!tok) continue;
      const t = stripAl(tok.replace(/^و/, ""));
      if (/^\d+$/.test(t)) return Math.min(20, Math.max(1, parseInt(t, 10)));
      if (QTY_WORDS[t]) return QTY_WORDS[t];
    }
    return 1;
  };

  // 3) Notes attach to the nearest item mentioned before them.
  const notes = mentions.map(() => []);
  for (const phrase of NOTE_PHRASES) {
    const p = normalize(phrase);
    let idx = 0;
    while (true) {
      const at = norm.indexOf(" " + p + " ", idx);
      if (at === -1) break;
      const start = at + 1, end = start + p.length;
      if (free(start, end) && mentions.length) {
        claim(start, end);
        let best = 0;
        mentions.forEach((m, i) => { if (m.end <= start) best = i; });
        notes[best].push(phrase);
      }
      idx = end;
    }
  }

  // 4) Merge duplicates (same item + same note).
  const items = [];
  mentions.forEach((m, i) => {
    const note = [...new Set(notes[i])].join("، ");
    const qty = qtyNear(m);
    const ex = items.find((x) => x.menuItemId === m.item.id && x.note === note);
    if (ex) ex.qty = Math.min(20, ex.qty + qty);
    else items.push({ menuItemId: m.item.id, nameAr: m.item.nameAr, price: m.item.price, qty, note });
  });

  // 5) Whatever meaningful words remain are reported, not invented.
  const rest = norm.split("").map((ch, i) => (taken[i] ? " " : ch)).join("");
  const leftover = rest.split(/\s+/).filter((w) => {
    const t = stripAl(w.replace(/^و/, ""));
    return t && !FILLER.has(t) && !QTY_WORDS[t] && !/^\d+$/.test(t);
  });
  return { items, unmatched: [...new Set(leftover)].join(" ") };
}
