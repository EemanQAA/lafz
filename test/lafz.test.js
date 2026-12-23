import assert from "node:assert/strict";
import { test } from "node:test";
import { benchmark } from "../bench/run.js";
import { groups } from "../bench/groups.js";
import { items } from "../demo/items.js";
import { Lafz, THRESHOLD, key, same, similarity, sounds, words } from "../src/lafz.js";

test("spellings of one word share their sounds", () => {
  assert.equal(sounds("shukriya"), sounds("shukria"));
  assert.equal(sounds("kia"), sounds("kiya"));
  assert.equal(sounds("achcha"), sounds("accha"));
  assert.equal(sounds("boooohat"), sounds("boohat"));
});

test("same() accepts variants and refuses different words", () => {
  for (const pair of ["kya kiya", "mein main", "larka ladka", "phir fir", "qeemat keemat", "zindagi zindagy"])
    assert.ok(same(...pair.split(" ")), pair);
  for (const pair of ["chawal cheeni", "kitab qalam", "dost gosht", "aam anar", "subah shaam"])
    assert.ok(!same(...pair.split(" ")), pair);
});

test("similarity is symmetric, bounded, and 1 for the same word", () => {
  const all = groups.flat();
  for (let i = 0; i < all.length; i += 7) {
    assert.equal(similarity(all[i], all[i]), 1);
    for (let j = 0; j < all.length; j += 11) {
      const forward = similarity(all[i], all[j]);
      assert.ok(forward >= 0 && forward <= 1);
      assert.ok(Math.abs(forward - similarity(all[j], all[i])) < 1e-9);
    }
  }
});

test("keys group variants", () => {
  assert.equal(key("mohabbat"), key("muhabat"));
  assert.equal(key("mein"), key("main"));
  assert.notEqual(key("chawal"), key("cheeni"));
});

test("numbers must match exactly", () => {
  assert.equal(similarity("125", "126"), 0);
  assert.equal(similarity("125", "125"), 1);
});

test("text cleanup", () => {
  assert.deepEqual(words("Barah-e-Karam, café!"), ["barah", "e", "karam", "cafe"]);
  assert.deepEqual(words("آٹا"), []);
});

const shop = new Lafz(items, { text: (item) => item[0] });
const top = (query, options) => shop.search(query, options)[0]?.item[0];

test("search finds the item behind odd spellings", () => {
  const cases = { chini: "cheeni", dudh: "doodh", ilaychi: "elaichi", piyaaz: "pyaz", keema: "qeema", lasan: "lehsan", "kaali mirich": "kali mirch" };
  for (const [query, expected] of Object.entries(cases)) assert.equal(top(query), expected, query);
});

test("search handles half-typed words, exact spelling and nonsense", () => {
  assert.equal(top("tamat"), "tamatar");
  assert.equal(shop.search("tam", { prefix: false }).length, 0);
  for (const [roman] of items) assert.equal(top(roman), roman);
  assert.deepEqual(shop.search("laptop"), []);
  assert.deepEqual(shop.search("   "), []);
  assert.ok(shop.search("mirch").length === 3);
});

test("the published threshold is the one the benchmark picks, and lafz wins", () => {
  const [lafz, ...others] = benchmark();
  assert.equal(lafz.threshold, THRESHOLD);
  for (const other of others) assert.ok(lafz.f1 > other.f1, other.name);
});
