# Tassel

Two study offers are usually compared by their first-year price. The degree is
paid for over four or five years, and in that time a scholarship can be lost, an
extra year can appear and tuition can rise. Tassel plays each offer through
10,000 possible futures and shows them all at once.

It then answers two questions a price list cannot:

1. **What flips the choice?** Which single assumption, if it were a little
   different, would make the other offer better, and at exactly which value.
2. **What to ask first?** Which question to the university is worth the most
   before you decide, because its answer could change the decision.

**Live page:** https://runra111.github.io/tassel/

![Tassel comparing two offers](submission/shots/1-futures.png)

For: students who hold two or three offers and have to pick one.
Entry for Cosmo Hacks 2026, College/University division.

## Reading the picture

Each offer hangs like a graduation tassel. Every thread is one future. Down is
time, sideways is money: the dashed plumb line is the price you were quoted (the
first-year bill times the number of years), and a thread swings right as the
degree gets dearer than that. All offers share one money scale. A thread changes
colour at the moment its future changes: grant lost, longer than planned, or
both. Point at a thread, or use the slider, to read that one future at every
offer. Drag to turn the bundle; it returns to the exact chart when you let go.

## Example

The United States example is an Illinois resident with a merit award from the
University of Alabama and no award from the University of Illinois.

| | Alabama, merit award | Illinois, no award |
|---|---|---|
| Quoted price | $129,000 | $152,000 |
| Average of 10,000 futures | $161,000 | $164,000 |
| Average of the worst tenth | $238,000 | $194,000 |
| Grant lost at some point | 15% | no grade condition |

Alabama is cheaper on paper and slightly cheaper on average. Below an expected
grade average of 3.44 (the example uses 3.50) Illinois becomes cheaper. The most
useful question is whether Alabama gives a warning term before the award is
taken away. The student's savings, family money, grades and job are assumptions
of the example, and the page marks them as such. A second example compares two
Dutch offers in euros. Any currency in the list, degrees of one to
six years and one to three offers can be entered.

## Run it

There is no build step, no dependency and no server code. Serve the folder:

    python -m http.server 8105

Open http://localhost:8105/. It also works from a sub-path, as on GitHub Pages.
Add `?nogl` to see the 2D drawing used when WebGL is missing.

## Tests

    npm test                       # 28 unit tests, Node 20 or newer
    python tests/browser.py        # 54 browser checks at 1440 and 390 px (Playwright, Edge)
    node tests/dump.mjs > js.json && python tests/independent.py js.json   # needs NumPy
    node evaluation/stability.mjs  # 20 seeds, about half a minute

## How it is checked

- **Known answers.** The simulator is compared with cases that have an exact
  solution: compound tuition, the loan formula month by month, the normal
  probability of missing a grade line, the lognormal probability of running out
  of money under a moving exchange rate, a hand-computed value of information.
- **A second implementation.** `tests/independent.py` is a separate NumPy version
  with its own random numbers. 35 summary figures of both examples and the extra
  offer: 0 disagreements, largest gap 2.3 standard errors.
- **Stability.** With 20 different seeds the cheaper offer, the closest flip and
  the first question were the same 20 times out of 20 in both examples. The
  average cost moves by about 0.2% between seeds, the worst-tenth average by up
  to 0.6%, the grade at which the choice flips by 0.008. The worth of the first
  question is the least precise figure: $234 with a spread of $82 in the US
  example, €1,170 with a spread of €7 in the Dutch one. The page therefore writes
  it as "about".
- **Grade model against real records.** Fitted on 48,521 students of the open
  MIDFIELD sample, scored on 7,928 others with a first-term average of 3.0 or
  more: chance of falling below 3.0 within two years.

  | | Brier error (lower is better) |
  |---|---|
  | Always guess the average rate | 0.175 |
  | Tassel's grade model | 0.135 |
  | Logistic model trained directly on the outcome | 0.134 |

  It is somewhat too hopeful: it predicted 19.0% and 22.6% happened.

## How it is built

| Part | Files |
|---|---|
| Random numbers, simulator, summaries, flip points, value of information | `engine/` |
| Interface, WebGL drawing, worker, form, wording | `app/` |
| Examples, each number with its source or marked as an assumption | `data/examples.js` |
| Fitting the grade model | `calibration/` |
| Stability over seeds | `evaluation/` |
| Video recorder and screenshots, both driving the running app | `tools/` |
| Model in full | `docs/MODEL.md` |
| Sources, licences, dates | `docs/SOURCES.md` |

Plain JavaScript modules. The simulation runs in a Web Worker: 10,000 futures
per offer first, then the flip points and questions. The threads are drawn in
WebGL 2 as instanced ribbons, 2,400 of the 10,000 per offer, with a 2D canvas
fallback. A service worker keeps the page usable offline when served over https.

## Privacy

Everything runs in the browser. Offers are kept in local storage until you press
"Erase what I entered". A shared link carries the offers inside the link itself;
savings, family money and grades are left out unless you tick the box.

## Limits

- It says what follows from the numbers entered. It is not financial advice, and
  it does not judge what a degree is worth.
- It leaves out dropping out, transferring, changing course, taxes, loan
  forgiveness and more than one extra year.
- The grade model comes from three US universities between 1988 and 2018. For
  other countries it is only rescaled to the local grading scale, which has not
  been tested. The authors of the MIDFIELD sample describe it as data for
  practice, not for research.
- Prices, exchange rates and wages move independently in the model. In reality
  they are linked.
- The ranges over which assumptions are moved are choices of this project. "The
  closest flip" is measured relative to those ranges.
- It has been checked by tests, not by a study with students.

## Credits

Commissioner typeface by Kostas Bartsokas (SIL Open Font License, `fonts/OFL.txt`).
MIDFIELD sample data by the MIDFIELD project (CC0). World Bank figures (CC BY 4.0).
University, government and central bank figures are listed in `docs/SOURCES.md`.
The universities named have no connection with this project.

## AI use

The code, the tests, the texts and the demo video were written with Claude Code
(Anthropic) under the direction of the entrant, Arnur Kuyanov. The app itself
contains no AI model and calls no AI service.

## Licence

MIT, see `LICENSE`.
