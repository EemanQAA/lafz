// Inline everything into docs/index.html so it opens from disk or GitHub Pages.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const plain = (source) => source.replace(/^export /gm, "");
const bench = JSON.parse(read("../bench/results.json"));

const page = read("template.html").replace("/* BUNDLE */", () =>
  [plain(read("../src/lafz.js")), plain(read("items.js")), `const bench = ${JSON.stringify(bench)};`].join("\n"),
);
mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });
writeFileSync(new URL("../docs/index.html", import.meta.url), page);
