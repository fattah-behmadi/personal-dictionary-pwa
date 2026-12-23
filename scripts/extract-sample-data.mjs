import { readFile, writeFile, mkdir } from "node:fs/promises";

// Extract the supplied lesson, rather than bundling a Markdown parser into the app.
const source = await readFile(new URL("../data.txt", import.meta.url), "utf8");
const lines = source.split(/\r?\n/);
const entries = new Map();
const pendingExamples = [];
const clean = (text) => text.replace(/\*\*|`/g, "").trim();
const canonical = new Map(
  Object.entries({
    "having a party": "have a party",
    "taking an exam": "take an exam",
    "giving a lecture": "give a lecture",
    "making good progress": "make good progress",
    "doing her duty": "do your duty",
    "do their duty": "do your duty",
    "did some work": "do some work",
    "had a rest": "have a rest",
    "took a look at": "take a look at",
    "very / really easy recipes": "very easy recipes",
    "thoroughly enjoyed": "thoroughly enjoy",
    "set up his own business": "set up your own business",
    "make a good impression on my sister": "make a good impression",
  }),
);
const normalize = (term) => canonical.get(clean(term)) || clean(term);
let section = "",
  bullet = "";
function addEntry(term, persian, usage = "", options = {}) {
  term = normalize(term);
  const existing = entries.get(term);
  if (existing) {
    if (usage && !existing.usage.includes(usage))
      existing.usage += "\n" + usage;
    return existing;
  }
  const entry = {
    term,
    kind: term === "lead someone by the nose" ? "idiom" : "collocation",
    pos: term === "lead someone by the nose" ? "idiom" : "collocation",
    persian: clean(persian),
    usage: clean(usage),
    tags: ["sample", "collocations", section],
    ...options,
  };
  entries.set(term, entry);
  return entry;
}
function addExample(raw, translation, terms = []) {
  pendingExamples.push({
    raw,
    text: clean(raw),
    translation: clean(translation),
    terms,
  });
}
function inlineExample(text, term) {
  const [sentence, ...translation] = text.split(" — ");
  if (translation.length) addExample(sentence, translation.join(" — "), [term]);
}

for (let index = 0; index < lines.length; index++) {
  const line = lines[index].trim();
  const exercise = line.match(/^# (2\.[1-4])/);
  if (exercise) {
    section = `exercise-${exercise[1]}`;
    bullet = "";
    continue;
  }
  if (line.startsWith("# Over to you")) {
    section = "over-to-you";
    bullet = "";
    continue;
  }
  const topic = line.match(/^## [^ ]+\. (Desperately|Pain|Wise|Run)/);
  if (topic) {
    section = `over-to-you-${topic[1].toLowerCase()}`;
    bullet = "";
    const term = topic[1].toLowerCase();
    addEntry(term, line.split(" — ").slice(1).join(" — "), "", {
      kind: "word",
      pos: {
        desperately: "adverb",
        pain: "noun",
        wise: "adjective",
        run: "verb",
      }[term],
    });
    continue;
  }
  if (line.startsWith("## جمع‌بندی")) {
    section = "lesson-summary";
    bullet = "";
  }
  if (line.startsWith("|")) {
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((s) => s.trim());
    if (section === "exercise-2.1" && /^\d+$/.test(cells[0]))
      addEntry(cells[1], cells[2], cells[3]);
    else if (section === "exercise-2.2" && /^\d+$/.test(cells[0])) {
      const term = normalize(cells[1].match(/\*\*(.*?)\*\*/)?.[1] || "");
      const meanings = {
        "have a party": "مهمانی برگزار کردن",
        "take an exam": "امتحان دادن",
        "give a lecture": "سخنرانی کردن",
        "make good progress": "پیشرفت خوبی کردن",
        "do your duty": "وظیفه خود را انجام دادن",
      };
      addEntry(term, meanings[term]);
      addExample(cells[1], cells[2], [term]);
    } else if (section === "exercise-2.3" && cells[0]?.startsWith("**")) {
      addEntry(
        cells[1],
        {
          "do some work": "مقداری کار انجام دادن",
          "have a rest": "استراحت کردن",
          "do some shopping": "کمی خرید کردن",
          "make a special effort": "تلاش ویژه‌ای کردن",
          "take a look at": "نگاهی به چیزی انداختن",
          "very easy recipes": "دستورهای آشپزی بسیار آسان",
          "make a good impression": "تأثیر خوبی گذاشتن",
          "thoroughly enjoy": "کاملاً لذت بردن",
        }[normalize(cells[1])],
        `شکل نادرست در تمرین: ${clean(cells[0])}\n${clean(cells[2])}`,
      );
    } else if (
      (section === "exercise-2.4" || section.startsWith("over-to-you-")) &&
      cells[0]?.startsWith("**")
    ) {
      const entry = addEntry(cells[0], cells[1]);
      inlineExample(cells[2], entry.term);
    }
    continue;
  }
  const bulletMatch = line.match(/^- \*\*(.*?)\*\* — (.*)/);
  if (bulletMatch) {
    bullet = normalize(bulletMatch[1]);
    addEntry(bullet, bulletMatch[2]);
    continue;
  }
  if (line.startsWith("> ")) {
    const raw = line.slice(2);
    // A heading/definition written as a quote is not an example sentence.
    if (/[\u0600-\u06ff]/u.test(raw) || !/[.!?]$/.test(clean(raw))) continue;
    let translation = "";
    const next = lines[index + 1]?.trim() || "";
    if (/^(?:> )?[\u0600-\u06ff]/u.test(next)) {
      translation = next.replace(/^> /, "");
      index++;
    }
    addExample(raw, translation, bullet ? [bullet] : []);
  }
}

// Variants and notes explicitly mentioned outside the lesson's tables.
section = "lesson-variants";
for (const [term, persian, usage] of [
  [
    "enroll in a course",
    "در یک دوره ثبت‌نام کردن",
    "شکل رایج آمریکاییِ enrol on a course.",
  ],
  [
    "give someone a call",
    "به کسی زنگ زدن",
    "معادل آمریکاییِ give someone a ring.",
  ],
  [
    "take a course",
    "یک دوره گذراندن",
    "در انگلیسی آمریکایی رایج است؛ در بریتانیایی do a course هم به کار می‌رود.",
  ],
  ["sit an exam", "امتحان دادن", "در انگلیسی بریتانیایی؛ معادل take an exam."],
  ["take a rest", "استراحت کردن", "شکل دیگری از have a rest."],
  ["go shopping", "خرید کردن", "شکل دیگری از do some shopping."],
  ["make an effort", "تلاش کردن", "می‌گوییم make an effort، نه do an effort."],
  [
    "have a look at",
    "نگاهی به چیزی انداختن",
    "در انگلیسی بریتانیایی؛ معادل take a look at.",
  ],
  [
    "really easy recipes",
    "دستورهای آشپزی واقعاً آسان",
    "در متن تمرین، very یا really از totally طبیعی‌تر است.",
  ],
  ["make an impression", "تأثیر گذاشتن", "شکل پایهٔ make a good impression."],
  [
    "utterly exhausted",
    "کاملاً خسته و ازپاافتاده",
    "در متن، نمونه‌ای از کاربرد utterly با صفت است.",
  ],
  [
    "control or manage a situation",
    "یک موقعیت را کنترل یا مدیریت کردن",
    "در متن از این ترکیب به‌جای lead a situation استفاده شده است.",
  ],
])
  addEntry(term, persian, usage);
const lead = addEntry(
  "lead",
  "رهبری یا هدایت کردن",
  "در این معنی، تلفظ حال /liːd/ است و گذشته led /led/ می‌شود.",
  {
    kind: "word",
    pos: "verb",
    ipaUK: "/liːd/",
    ipaUS: "/liːd/",
    forms: [
      { label: "past", value: "led" },
      { label: "past participle", value: "led" },
    ],
  },
);
lead.related = [...entries.keys()].filter(
  (term) => term.startsWith("lead ") && term !== lead.term,
);
for (const term of lead.related) entries.get(term).related = ["lead"];
const wordGroups = {
  desperately: [
    "desperately worried",
    "desperately need something",
    "desperately want to do something",
    "desperately try to do something",
    "desperately search for something",
  ],
  pain: ["severe pain", "chronic pain", "relieve the pain", "be in pain"],
  wise: [
    "a wise choice",
    "a wise decision",
    "a wise move",
    "wise words",
    "be wise to do something",
  ],
  run: [
    "run a business",
    "run a marathon",
    "run out of something",
    "run into trouble",
  ],
};
for (const [word, terms] of Object.entries(wordGroups)) {
  entries.get(word).related = terms;
  for (const term of terms) entries.get(term).related = [word];
}
entries.get("run").meanings = [
  {
    pos: "verb",
    persian: "دویدن",
    usage: "run a marathon",
    terms: ["run a marathon"],
  },
  {
    pos: "verb",
    persian: "اداره کردن",
    usage: "run a business",
    terms: ["run a business"],
  },
  {
    pos: "verb",
    persian: "تمام شدن",
    usage: "run out of something",
    terms: ["run out of something"],
  },
  {
    pos: "verb",
    persian: "دچار شدن؛ به مشکل برخوردن",
    usage: "run into trouble",
    terms: ["run into trouble"],
  },
];
addEntry(
  "Uncountable nouns: work, shopping and progress",
  "work، shopping و progress اغلب غیرقابل‌شمارش‌اند.",
  "می‌گوییم do some work، do some shopping و make good progress. برای progress معمولاً a به کار نمی‌رود.",
  {
    kind: "grammar",
    pos: "grammar",
    related: [
      "do some work",
      "do some shopping",
      "make good progress",
      "make progress",
    ],
  },
);

const examples = new Map();
for (const item of pendingExamples) {
  const highlighted = [...item.raw.matchAll(/\*\*(.*?)\*\*/g)].map((match) =>
    normalize(match[1]),
  );
  const terms = new Set(
    [...item.terms, ...highlighted].filter((term) => entries.has(term)),
  );
  for (const term of entries.keys())
    if (item.text.toLowerCase().includes(term.toLowerCase())) terms.add(term);
  // Connect a phrase's examples to its source headword, even when the verb is inflected.
  for (const entry of entries.values())
    if (entry.kind === "word" && entry.related?.some((term) => terms.has(term)))
      terms.add(entry.term);
  if (!terms.size) throw new Error(`Example has no linked entry: ${item.text}`);
  const previous = examples.get(item.text);
  if (previous) {
    previous.terms = [...new Set([...previous.terms, ...terms])];
    if (!previous.translation) previous.translation = item.translation;
  } else
    examples.set(item.text, {
      text: item.text,
      translation: item.translation,
      terms: [...terms],
    });
}
const pairs = [
  ["enrol on a course", "enroll in a course"],
  ["give someone a ring", "give someone a call"],
  ["do a course", "take a course"],
  ["take an exam", "sit an exam"],
  ["have a rest", "take a rest"],
  ["do some shopping", "go shopping"],
  ["make a special effort", "make an effort"],
  ["take a look at", "have a look at"],
  ["very easy recipes", "really easy recipes"],
  ["make a good impression", "make an impression"],
  ["make progress", "make good progress"],
];
for (const [left, right] of pairs) {
  for (const [from, to] of [
    [left, right],
    [right, left],
  ]) {
    const entry = entries.get(from);
    if (entry && entries.has(to))
      entry.related = [...new Set([...(entry.related || []), to])];
  }
}
const data = {
  version: 1,
  source: "data.txt",
  createdAt: "2026-12-23T00:00:00.000Z",
  entries: [...entries.values()],
  examples: [...examples.values()],
};
const target = new URL(
  "../src/models/library/data/initial-sample-data.json",
  import.meta.url,
);
await mkdir(new URL(".", target), { recursive: true });
await writeFile(target, JSON.stringify(data, null, 2) + "\n");
console.log(
  `Extracted ${data.entries.length} entries and ${data.examples.length} linked examples from data.txt.`,
);
