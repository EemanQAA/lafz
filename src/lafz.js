// lafz: sound-based matching and search for Roman Urdu. No dependencies.

// Longest spelling first; the scanner takes the first one that fits.
const SPELLINGS = [
  ["chh", "C"], ["sch", "S"], ["tch", "C"],
  ["sh", "S"], ["ch", "C"], ["kh", "K"], ["gh", "G"], ["ph", "f"], ["th", "T"],
  ["dh", "D"], ["bh", "B"], ["jh", "J"], ["zh", "z"], ["rh", "r"], ["ck", "k"],
  ["aa", "A"], ["ee", "I"], ["ii", "I"], ["oo", "U"], ["uu", "U"],
  ["ai", "e"], ["ay", "e"], ["ae", "e"], ["ei", "e"], ["ey", "e"],
  ["au", "o"], ["ao", "o"], ["ou", "o"], ["ow", "o"],
  ["q", "q"], ["c", "k"], ["w", "v"], ["x", "ks"],
];
const VOWELS = new Set("aAeiIoOuU");

// Cost of confusing two sounds, from "same thing, spelled differently" (0.05)
// up to "easily mixed" (0.55). Any other vowel pair costs 0.6, and any other
// pair costs 1.
const CONFUSIONS = {
  "a A": 0.08, "i I": 0.06, "u U": 0.06, "u o": 0.12, "U o": 0.15,
  "e i": 0.2, "e I": 0.25, "a e": 0.3, "a u": 0.3, "a i": 0.55, "a o": 0.45,
  "k q": 0.05, "k K": 0.35, "K q": 0.35, "K h": 0.5, "g G": 0.2, "t T": 0.12,
  "d D": 0.2, "b B": 0.25, "j J": 0.2, "j z": 0.35, "z s": 0.5, "S s": 0.45,
  "C S": 0.5, "y i": 0.1, "y I": 0.1, "y e": 0.2, "v u": 0.3, "v o": 0.3, "p f": 0.35,
  "r d": 0.45, "d t": 0.5, // larka and ladka are both used for the same letter
};
const COST = new Map();
for (const [pair, cost] of Object.entries(CONFUSIONS)) {
  const [a, b] = pair.split(" ");
  COST.set(a + b, cost);
  COST.set(b + a, cost);
}

const substitute = (a, b) =>
  a === b ? 0 : COST.get(a + b) ?? (VOWELS.has(a) && VOWELS.has(b) ? 0.6 : 1);

/** How much a sound counts, which is also what it costs to leave it out. */
function weight(sounds, i) {
  const sound = sounds[i];
  if (sound === "a" || sound === "i" || sound === "u") return i === 0 ? 0.6 : 0.25;
  if (VOWELS.has(sound)) return 0.5;
  if (sound === "h") return i === 0 ? 0.8 : 0.35;
  if (sound === "y") return 0.4;
  // A final n after a vowel is usually nasal, and often not written at all.
  if (sound === "n" && i === sounds.length - 1 && VOWELS.has(sounds[i - 1])) return 0.35;
  return 1;
}

/** Lowercase, drop accents and punctuation, split into words. */
export function words(text) {
  return (
    String(text)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f'’`]/g, "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

/** One word as a string of sounds: "shukriya" and "shukria" both give "Sukrya". */
export function sounds(word) {
  let text = words(word).join("");
  text = text
    .replace(/(.)\1{2,}/g, "$1$1") // bohaaaat -> bohaat
    .replace(/([^aeiou0-9])\1+/g, "$1") // accha -> acha
    .replace(/chch/g, "ch")
    .replace(/(?<=[^aeiou])(?:iy|i|ee?y)a/g, "ya") // kia, kiya -> kya
    .replace(/(?<=[aeiou])h$/, "") // wajah -> waja
    .replace(/(?<=[^aeiou])y$/, "i"); // zindagy -> zindagi
  let out = "";
  for (let i = 0; i < text.length; ) {
    const hit = SPELLINGS.find(([spelling]) => text.startsWith(spelling, i));
    // "ay" before a vowel is a + y (aya), not the single sound in "hay".
    const glide = hit && hit[0][1] === "y" && /[aeiou]/.test(text[i + 2] ?? "");
    if (hit && !glide) {
      out += hit[1];
      i += hit[0].length;
    } else {
      out += text[i++];
    }
  }
  return out.replace(/([^0-9])\1+/g, "$1");
}

const SKELETON = { K: "k", q: "k", G: "g", T: "t", D: "d", B: "b", J: "j", z: "j", f: "p", S: "s" };

/**
 * A short consonant key for grouping or a database column. Coarser than
 * similarity(): use it to fetch candidates, then rank them.
 */
export function key(word) {
  const s = sounds(word);
  const consonants = [...s]
    .filter((c, i) => !VOWELS.has(c) && c !== "y" && (c !== "h" || i === 0))
    .map((c) => SKELETON[c] ?? c)
    .join("");
  return (VOWELS.has(s[0]) ? "a" : "") + (consonants.replace(/(?<=.)n$/, "") || "");
}

function compare(a, b, prefix) {
  if (!a || !b) return 0;
  if (/\d/.test(a + b)) return a === b || (prefix && b.startsWith(a)) ? 1 : 0;
  let previous = [0];
  for (let j = 0; j < b.length; j++) previous.push(previous[j] + weight(b, j));
  const totalB = previous[b.length];
  let totalA = 0;
  for (let i = 0; i < a.length; i++) {
    const drop = weight(a, i);
    totalA += drop;
    const row = [previous[0] + drop];
    for (let j = 0; j < b.length; j++) {
      row.push(
        Math.min(
          previous[j] + substitute(a[i], b[j]),
          previous[j + 1] + drop,
          row[j] + weight(b, j),
        ),
      );
    }
    previous = row;
  }
  const full = 1 - previous[b.length] / Math.max(totalA, totalB);
  if (!prefix || a.length < 2) return Math.max(0, full);
  // The typed word may be unfinished: let the rest of b go for a small fee.
  const partial = 1 - Math.min(...previous.slice(1)) / totalA - 0.06;
  return Math.max(0, full, partial);
}

/** 0 to 1: how likely two spellings are the same word. */
export const similarity = (a, b) => compare(sounds(a), sounds(b), false);

/** Tuned on the development half of bench/groups.js. */
export const THRESHOLD = 0.72;

/** True when two spellings are probably the same word. */
export const same = (a, b) => similarity(a, b) >= THRESHOLD;

/** An in-memory search index over any list of items. */
export class Lafz {
  /**
   * @param {any[]} items
   * @param {{ text?: (item: any) => string, threshold?: number }} [options]
   */
  constructor(items, { text = String, threshold = THRESHOLD } = {}) {
    this.threshold = threshold;
    this.vocabulary = new Map(); // sounds -> Map(entry -> Set(word))
    this.entries = items.map((item) => ({ item, size: 0 }));
    for (const entry of this.entries) {
      const list = words(text(entry.item));
      entry.size = list.length;
      for (const word of list) {
        const sound = sounds(word);
        if (!this.vocabulary.has(sound)) this.vocabulary.set(sound, new Map());
        const postings = this.vocabulary.get(sound);
        if (!postings.has(entry)) postings.set(entry, new Set());
        postings.get(entry).add(word);
      }
    }
  }

  /**
   * Items where every query word matches something, best first.
   * With `prefix` (the default) the last word may be half typed.
   * @returns {{ item: any, score: number, matched: string[] }[]}
   */
  search(query, { limit = 10, prefix = true } = {}) {
    const terms = words(query);
    if (!terms.length) return [];
    let results = null;
    terms.forEach((term, position) => {
      const typed = sounds(term);
      const open = prefix && position === terms.length - 1;
      const found = new Map();
      for (const [sound, postings] of this.vocabulary) {
        const score = compare(typed, sound, open);
        if (score < this.threshold) continue;
        for (const [entry, spellings] of postings) {
          // A tiny bonus keeps the exact spelling above its sound-alikes.
          const value = spellings.has(term) ? 1.01 : score;
          if (value > (found.get(entry)?.score ?? 0)) {
            found.set(entry, { score: value, matched: [...spellings] });
          }
        }
      }
      const next = new Map();
      for (const [entry, hit] of found) {
        const before = results?.get(entry);
        if (results && !before) continue;
        next.set(entry, {
          score: (before?.score ?? 0) + hit.score,
          matched: [...new Set([...(before?.matched ?? []), ...hit.matched])],
        });
      }
      results = next;
    });
    return [...results]
      .map(([entry, { score, matched }]) => ({
        item: entry.item,
        score: Math.min(1, score / terms.length),
        rank: score / terms.length - entry.size * 0.001,
        matched,
      }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, limit)
      .map(({ rank, ...result }) => result);
  }
}
