/**
 * Intent matching for the guided assistant. No language model: free text is
 * normalised (case, punctuation, repeated letters, common Hinglish spellings)
 * and scored against English, Hinglish and a few Hindi keyword lists, with a
 * small edit-distance allowance for typos ("trak my ordr"). When nothing
 * matches we never guess an answer: the assistant searches the shop for the
 * words and, if that finds nothing, shows what it can help with.
 */
export type Intent = "find_book" | "request_book" | "track_order" | "print" | "sell_donate" | "return_refund" | "human" | "delivery" | "greeting" | "thanks";

type Word = string | RegExp;

/** Phrases (with a space) score 2, single words 1, typo matches 0.8. */
const RULES: { intent: Intent; weight?: number; words: Word[] }[] = [
  {
    intent: "return_refund",
    weight: 2,
    words: [
      "return", "returns", "refund", "refunds", "replace", "replacement", "exchange", "damaged", "damage", "defective", "wrong book", "wrong item", "wrong product", "torn", "missing pages", "pages missing",
      "paisa wapas", "paise wapas", "paisa kab", "paise kab", "wapas", "vapas", "wapis", "vapis", "cancel", "cancellation", "galat", "kharab", "phata", "fata", "toota", "tuta", "वापस", "रिफंड",
    ],
  },
  {
    intent: "track_order",
    words: [
      "track", "tracking", "trak", "where is my order", "order status", "status of my order", "my order", "my orders", "order kahan", "order kaha", "order kidhar", "kab aayega", "kab ayega", "kab aega", "kab milega", "kab tak",
      "parcel", "shipment", "dispatch", "dispatched", "shipped", "delivered", "awb", "courier", "order ka status", "order update", "ऑर्डर", "आर्डर",
      /order\s+(kahan|kaha|kidhar|kab)/, /(mera|meri|mere)\s+order/, /order\s+(nahi|nhi|nai)\s+(aaya|aya|mila)/, /\b(not|never)\s+(received|arrived|delivered)\b/, /\bwhere\b.*\b(order|parcel|package|books?)\b/,
    ],
  },
  {
    intent: "print",
    words: ["print", "prints", "printing", "printout", "print out", "xerox", "photocopy", "photo copy", "spiral", "binding", "pdf", "docx", "print karna", "print karwana", "print chahiye", "print nikalna", "प्रिंट", "printer"],
  },
  {
    intent: "sell_donate",
    words: ["sell", "selling", "donate", "donation", "old books", "used books", "purani kitab", "purani kitabe", "purani kitaben", "purani book", "purani books", "bechna", "bechni", "bechna hai", "bechu", "bechenge", "reseller", "pickup", "dan karna", "daan", "बेचना", "दान"],
  },
  {
    intent: "request_book",
    words: ["request", "not available", "unavailable", "out of stock", "nahi mil", "nahi mila", "nahi milti", "nhi mil", "not found", "cant find", "can't find", "cannot find", "couldn't find", "source", "mangwa", "mangwana", "mangwa do", "arrange", "pre order", "preorder"],
  },
  {
    intent: "delivery",
    words: [
      // slop-ok[copy-us-spelling]: words customers type, not copy we show
      "pincode", "pin code", "pin", "deliver", "delivery", "deliveries", "do you deliver", "delivery area", "same day", "same-day", "kya aap deliver", "delivery hogi", "delivery milegi", "delivery hoti", "serviceable", "shipping", "shipping charge", "delivery charge",
      "kitne din", "how many days", "how long", "cod", "cash on delivery", "डिलीवरी",
    ],
  },
  {
    intent: "human",
    words: [
      "human", "person", "agent", "talk to", "speak to", "call me", "callback", "customer care", "customer service", "support", "helpline", "complaint", "complain", "baat karni", "baat karna", "baat karao", "kisi se baat", "insaan",
      "contact", "whatsapp", "phone number", "email", "ticket",
    ],
  },
  {
    intent: "find_book",
    weight: 0.6,
    words: [
      "book", "books", "kitab", "kitaab", "kitabe", "kitaben", "find", "search", "looking for", "want", "need", "buy", "chahiye", "milega", "mil jayega", "price of", "price", "ncert", "guide", "novel", "class", "stationery", "notebook", "pen",
      "किताब", "पुस्तक",
    ],
  },
  { intent: "thanks", words: ["thanks", "thank you", "thank u", "thanku", "thx", "ty", "dhanyavad", "dhanyawad", "shukriya", "ok thanks", "धन्यवाद"] },
  // slop-ok[kitsch]: greeting words the assistant understands, not a visual motif
  { intent: "greeting", words: [/^(hi|hello|helo|hey|hii+|namaste|namaskar|good (morning|evening|afternoon)|नमस्ते)\b/, "help", "madad", "menu", "start", "options"] },
];

/** Common Hinglish and SMS spellings mapped to one form before matching. */
const SPELLING: Record<string, string> = {
  chaiye: "chahiye", chahie: "chahiye", chaheye: "chahiye", chiye: "chahiye", chahiya: "chahiye",
  kitaab: "kitab", kitabein: "kitaben", buk: "book", bk: "book", boks: "books",
  ordr: "order", odrer: "order", oder: "order", orde: "order",
  kaha: "kahan", kha: "kahan", kahaan: "kahan", kidhr: "kidhar",
  nhi: "nahi", nai: "nahi", nahin: "nahi",
  h: "hai",
  pls: "please", plz: "please", plzz: "please",
  u: "you", ur: "your", r: "are",
  pincod: "pincode", pinkode: "pincode", pinode: "pincode",
  delivry: "delivery", dilivery: "delivery", delevery: "delivery", delivary: "delivery",
  xrox: "xerox", zerox: "xerox", prnt: "print",
  refnd: "refund", retrn: "return",
};

export function normalise(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[’'`]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}' -]+/gu, " ")
    .replace(/([a-z])\1{2,}/g, "$1$1") // "pleeease" -> "pleease", "hiiii" -> "hii"
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => SPELLING[w] ?? w)
    .join(" ");
}

/** Edit distance (Levenshtein plus swapped letters) with an early exit once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Swapped neighbours ("refnud") count as one edit.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** A typed word that is close enough to a keyword: 1 edit for 4 to 6 letters, 2 from 7. */
function fuzzyHit(tokens: string[], w: string): boolean {
  if (w.length < 4 || /[^a-z]/.test(w)) return false;
  const max = w.length >= 7 ? 2 : 1;
  return tokens.some((t) => t.length >= 4 && t[0] === w[0] && distance(t, w, max) <= max);
}

/** Every single-word keyword: a typed word that is one of these is never treated as a typo of another. */
const KNOWN = new Set(RULES.flatMap((r) => r.words.filter((w): w is string => typeof w === "string" && !w.includes(" "))));

export function scoreIntents(raw: string): { intent: Intent; score: number }[] {
  const t = normalise(raw);
  if (!t) return [];
  const padded = ` ${t} `;
  const tokens = t.split(" ").filter((w) => !KNOWN.has(w));
  const out: { intent: Intent; score: number }[] = [];
  for (const r of RULES) {
    let score = 0;
    for (const w of r.words) {
      if (typeof w !== "string") {
        if (w.test(t)) score += 1.5;
      } else if (padded.includes(` ${w} `)) {
        score += w.includes(" ") ? 2 : 1;
      } else if (!w.includes(" ") && fuzzyHit(tokens, w)) {
        score += 0.8;
      }
    }
    score *= r.weight ?? 1;
    if (score > 0) out.push({ intent: r.intent, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

export function matchIntent(raw: string): Intent | null {
  const t = normalise(raw);
  if (!t) return null;
  // A pincode anywhere ("delivery in 842001") is a delivery check.
  if (extractPincode(t)) return "delivery";
  return scoreIntents(t)[0]?.intent ?? null;
}

const FILLER = new Set(
  (
    "i im i'm am me my mujhe mujhko muje hume humko hum we want wanted need needed looking for find search show buy get give send order purchase chahiye milega mil jayega jayega jaega kya hai hain ka ki ke ko se do de dijiye dena " +
    "karo kar please a an the of for book books kitab kitabe kitaben wala wali wale koi some any have has do you your is are there can could would price cost rate in on to with "
  )
    .trim()
    .split(/\s+/),
);

/** The search words left after dropping request phrasing ("ncert class 10 ki kitab chahiye" to "ncert class 10"). */
export function extractQuery(raw: string): string {
  const words = normalise(raw).split(" ").filter(Boolean);
  const kept = words.filter((w) => !FILLER.has(w));
  return kept.join(" ").slice(0, 120).trim();
}

export function extractPincode(raw: string): string | null {
  const m = raw.match(/(?:^|\D)([1-9]\d{5})(?:\D|$)/);
  return m ? m[1] : null;
}

const REQUEST_WORDS = new Set("request requesting arrange mangwa mangwana mangwado source not available unavailable out stock nahi nhi mil mila milti rahi raha rahe ye yeh this wo woh it cant can't cannot couldn't find found pre preorder".split(" "));

/** Book name for the request form: the query words minus the asking ("request rd sharma, not available" to "rd sharma"). */
export function extractRequestTitle(raw: string): string {
  return extractQuery(raw)
    .split(" ")
    .filter((w) => w && !REQUEST_WORDS.has(w))
    .join(" ");
}
