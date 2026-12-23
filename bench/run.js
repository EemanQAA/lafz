// Compare lafz with general-purpose string matching.
// Thresholds are picked on even rows and every number is measured on odd rows.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { groups } from "./groups.js";
import { similarity } from "../src/lafz.js";

function levenshtein(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])));
    }
    row = next;
  }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}

export function soundex(word) {
  const codes = { b: 1, f: 1, p: 1, v: 1, c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2, d: 3, t: 3, l: 4, m: 5, n: 5, r: 6 };
  let out = word[0].toUpperCase();
  let last = codes[word[0]];
  for (const letter of word.slice(1)) {
    const code = codes[letter];
    if (code && code !== last) out += code;
    if (letter !== "h" && letter !== "w") last = code;
  }
  return out.padEnd(4, "0").slice(0, 4);
}

function jaroWinkler(a, b) {
  if (a === b) return 1;
  const reach = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const used = new Set();
  const left = [];
  [...a].forEach((letter, i) => {
    for (let j = Math.max(0, i - reach); j < Math.min(b.length, i + reach + 1); j++) {
      if (!used.has(j) && b[j] === letter) {
        used.add(j);
        left.push(letter);
        return;
      }
    }
  });
  if (!left.length) return 0;
  const right = [...used].sort((x, y) => x - y).map((j) => b[j]);
  const swaps = left.filter((letter, i) => letter !== right[i]).length / 2;
  const m = left.length;
  const jaro = (m / a.length + m / b.length + (m - swaps) / m) / 3;
  let common = 0;
  while (common < 4 && a[common] && a[common] === b[common]) common++;
  return jaro + common * 0.1 * (1 - jaro);
}

const METHODS = {
  lafz: similarity,
  "Jaro-Winkler": jaroWinkler,
  Levenshtein: levenshtein,
  Soundex: (a, b) => Number(soundex(a) === soundex(b)),
};

function pairs(rows) {
  const all = rows.flatMap((row, id) => row.map((word) => ({ word, id })));
  const out = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      out.push([all[i].word, all[j].word, all[i].id === all[j].id]);
  return out;
}

function measure(scored, threshold) {
  let hit = 0, wrong = 0, missed = 0;
  for (const [score, truth] of scored) {
    if (score >= threshold) truth ? hit++ : wrong++;
    else if (truth) missed++;
  }
  const precision = hit / (hit + wrong || 1);
  const recall = hit / (hit + missed || 1);
  return { precision, recall, f1: (2 * precision * recall) / (precision + recall || 1) };
}

export function benchmark() {
  const dev = pairs(groups.filter((_, i) => i % 2 === 0));
  const test = pairs(groups.filter((_, i) => i % 2 === 1));
  return Object.entries(METHODS).map(([name, method]) => {
    const score = (set) => set.map(([a, b, truth]) => [method(a, b), truth]);
    const devScores = score(dev);
    let best = { f1: -1 };
    for (let t = 50; t <= 100; t++) {
      const result = measure(devScores, t / 100);
      if (result.f1 > best.f1) best = { f1: result.f1, threshold: t / 100 };
    }
    return { name, threshold: best.threshold, dev: best.f1, ...measure(score(test), best.threshold) };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = benchmark();
  const pct = (n) => (n * 100).toFixed(1).padStart(6);
  console.log("method         threshold  precision  recall     F1");
  for (const r of rows)
    console.log(`${r.name.padEnd(14)} ${r.threshold.toFixed(2).padStart(9)}  ${pct(r.precision)}    ${pct(r.recall)}  ${pct(r.f1)}`);
  writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(rows, null, 2) + "\n");
}
