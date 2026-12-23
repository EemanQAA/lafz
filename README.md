# lafz

**Search Roman Urdu by sound.** `kya`, `kia` and `kiya` are the same word, and now your search box knows it.

Roman Urdu has no standard spelling. A shopper types `chini`, the product is saved as `cheeni`, and ordinary search returns cinnamon (*dar**chini***). lafz (Urdu: *word*) compares how words sound.

One small file, no dependencies, works in Node and the browser. **Demo:** open `docs/index.html`.

## Use it

```js
import { Lafz, same, similarity, key } from "./src/lafz.js";

same("shukriya", "shukria");      // true
similarity("larka", "ladka");     // between 0 and 1

const shop = new Lafz(products, { text: (p) => p.name });
shop.search("kaali mirich");      // [{ item, score, matched }, ...]

key("mohabbat") === key("muhabat"); // true: a column you can index in a database
```

The last word of a search may be half typed. Pass `{ prefix: false }` to turn that off.

## Results

Task: do two spellings mean the same word? Each method's cut-off was chosen on half of the word list and scored on the other half.

| Method | Precision | Recall | F1 |
|---|---|---|---|
| **lafz** | **96.6%** | **97.2%** | **96.9%** |
| Soundex | 92.2% | 81.9% | 86.8% |
| Jaro-Winkler | 91.7% | 77.1% | 83.8% |
| Levenshtein | 94.0% | 75.7% | 83.8% |

Read these with care. The list is small (`bench/groups.js`) and was written by hand alongside the rules, so it favours lafz. A fair test needs spellings from real messages. Run `npm run bench` to reproduce it.

## How it works

1. **Spelling to sounds.** `ee` and `i` become close vowels, `ph` and `f` become one sound, and `chh`, `cch` and `ch` become another.
2. **Weighted edit distance.** Swapping sounds has a price. `q` for `k` is nearly free (0.05), `r` for `d` costs 0.45 because ڑ is written both ways, and unrelated sounds cost 1. Short vowels and a silent final `n` are cheap to drop.
3. **Search.** Every query word must match some word in the item. Results are sorted by closeness, with exact spelling first.

## Limits

- Short words that differ by one vowel, like `dil` (heart) and `dal` (lentils), still score as fairly close.
- Search compares the query with every distinct word. That is fine for thousands of words. For millions, fetch candidates with `key()` first.
- It does not translate or convert to Urdu script.

## Related work

[UrduPhone](https://arxiv.org/abs/2004.00088) is an academic Soundex-style code for Roman Urdu. [urdu-text-utils](https://www.npmjs.com/package/urdu-text-utils) is a broad Urdu toolkit that normalises Roman Urdu with a list of known variants. lafz uses rules, so it also handles words nobody has listed.

## Develop

```
npm test
npm run build   # rebuilds docs/index.html
```

MIT licensed.
