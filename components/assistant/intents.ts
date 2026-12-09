/**
 * Intent matching for the guided assistant. No language model: free text is
 * normalised and scored against English and Hinglish keyword lists. When
 * nothing matches we never guess an answer; the assistant offers to search the
 * shop for the words and shows what it can help with.
 */
export type Intent = "find_book" | "request_book" | "track_order" | "print" | "sell_donate" | "return_refund" | "human" | "delivery" | "greeting" | "thanks";

const RULES: { intent: Intent; words: (string | RegExp)[] }[] = [
  { intent: "return_refund", words: ["return", "refund", "replace", "replacement", "exchange", "damaged", "damage", "wrong book", "torn", "missing pages", "paisa wapas", "paise wapas", "wapas", "vapas", "cancel", "cancellation", "galat", "kharab", "phata"] },
  { intent: "track_order", words: ["track", "tracking", "where is my order", "order status", "my order", "order kahan", "order kaha", "kab aayega", "kab ayega", "kab milega", "parcel", "shipment", "dispatch", "delivered", "awb", /order\s+(kahan|kaha|kidhar)/, /mera\s+order/, /order\s+nahi\s+(aaya|aya|mila)/] },
  { intent: "print", words: ["print", "printing", "printout", "print out", "xerox", "photocopy", "photo copy", "spiral", "binding", "pdf", "docx", "print karna", "print karwana", "print chahiye"] },
  { intent: "sell_donate", words: ["sell", "selling", "donate", "donation", "old books", "purani kitab", "purani book", "bechna", "bechni", "bechu", "reseller", "pickup", "dan karna", "daan"] },
  { intent: "request_book", words: ["request", "not available", "out of stock", "nahi mil", "nahi hai", "not found", "cant find", "can't find", "cannot find", "source", "mangwa", "mangwana", "arrange"] },
  { intent: "delivery", words: ["pincode", "pin code", "deliver to", "delivery in", "do you deliver", "delivery area", "same day", "same-day", "kya aap deliver", "delivery hogi", "delivery milegi", "serviceable", "shipping charge", "delivery charge"] },
  { intent: "human", words: ["human", "person", "agent", "talk to", "speak to", "call me", "customer care", "customer service", "support", "helpline", "complaint", "baat karni", "baat karna", "kisi se baat", "contact", "whatsapp", "phone number"] },
  { intent: "find_book", words: ["book", "books", "kitab", "kitaab", "find", "search", "looking for", "want", "need", "buy", "chahiye", "chaiye", "milega", "mil jayega", "price of", "ncert", "guide", "novel", "class", "stationery", "notebook", "pen"] },
  { intent: "thanks", words: ["thanks", "thank you", "thank u", "thx", "dhanyavad", "shukriya", "ok thanks"] },
  // slop-ok[kitsch]: greeting words the assistant understands, not a visual motif
  { intent: "greeting", words: [/^(hi|hello|hey|hii+|namaste|namaskar|good (morning|evening|afternoon))\b/, "help", "madad", "menu", "start"] },
];

export function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}' -]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchIntent(raw: string): Intent | null {
  const t = normalise(raw);
  if (!t) return null;
  // A pincode anywhere ("delivery in 842001") is a delivery check.
  if (/(^|\D)[1-9]\d{5}($|\D)/.test(t)) return "delivery";
  let best: { intent: Intent; score: number } | null = null;
  for (const r of RULES) {
    let score = 0;
    for (const w of r.words) {
      if (typeof w === "string" ? (` ${t} `).includes(` ${w} `) || (w.includes(" ") && t.includes(w)) : w.test(t)) score += typeof w === "string" && w.includes(" ") ? 2 : 1;
    }
    // Specific intents beat the generic "find a book" words; return and refund words outrank "my order".
    if (r.intent === "find_book") score *= 0.6;
    if (r.intent === "return_refund") score *= 2;
    if (score > 0 && (!best || score > best.score)) best = { intent: r.intent, score };
  }
  return best?.intent ?? null;
}

const FILLER = new Set(
  "i me my mujhe mujhko hume humko we want need looking for find search show buy get give chahiye chaiye milega mil jayega jayega kya hai ka ki ke ko do please pls plz a an the of for book books kitab kitaab kitabe kitabein wala wali koi some any have do you is there".split(" "),
);

/** The search words left after dropping request phrasing ("ncert class 10 science book chahiye" to "ncert class 10 science"). */
export function extractQuery(raw: string): string {
  const words = normalise(raw).split(" ").filter(Boolean);
  const kept = words.filter((w) => !FILLER.has(w));
  return kept.join(" ").slice(0, 120).trim();
}

export function extractPincode(raw: string): string | null {
  const m = raw.match(/\b([1-9]\d{5})\b/);
  return m ? m[1] : null;
}
