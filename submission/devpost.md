# Devpost entry

**Title:** Tassel

**Tagline:** Every way a study offer can end, before you choose one

**Division:** College/University

**Links:** live page https://runra111.github.io/tassel/, repository https://github.com/runra111/tassel, video https://youtu.be/mr9g3ShMKVU

**Theme:** Tech for Student and Community Life

**Also entered for:** GradBuddy "Best Overall Project" (helps students make informed decisions about paying for education)

---

## Inspiration

Study offers are compared by their first-year price. The degree is paid for over four or five years. In that time a scholarship with a grade condition can be lost, an extra year can appear, and tuition can rise. The offer that is cheapest on paper can be the dearest one when something goes wrong, and nothing in the offer letter says so.

The people this is for are students who hold two or three offers and have to pick one, often with their family's savings.

## What it does

Tassel plays each offer through 10,000 possible futures, term by term, and shows them together. Each offer hangs like a graduation tassel. Every thread is one future: down is time, sideways is money, measured from the price you were quoted. A thread changes colour at the moment the grant is lost or the studies run longer than planned. Point at any thread to read what happened in that future at each offer.

In the worked example an Illinois resident compares a merit award from Alabama with no award from Illinois. On paper Alabama is $23,100 cheaper. In the worst tenth of futures it costs $43,900 more.

Then it answers two questions a price list cannot:

- **What flips the choice?** It moves one assumption at a time and finds the exact value where the other offer becomes better. In the example, an expected grade average below 3.44 is enough. One click puts that value on the threads.
- **What should I ask first?** It works out which unknown rule is worth asking about before choosing. In the example that is whether there is a warning term before the award is taken away: if yes, Alabama is cheaper on average, if no, Illinois is.

The result prints on one page with the open questions and lines for the answers. Offers can be shared as a link that leaves out savings, family money and grades. Everything runs in the browser, with no account and no server.

## How we built it

- **Simulator:** plain JavaScript in a Web Worker. Grades follow a level the student does not know yet, a slow drift and noise per term. Grant rules, tuition, prices, exchange rates, work and loans are applied on top. All offers meet the same simulated students, so a difference between offers is not luck.
- **Flip points:** each assumption is swept over a range and the change of leader is found by bisection.
- **What to ask:** the expected value of learning one yes/no fact before choosing.
- **Picture:** WebGL 2, thousands of instanced ribbons drawn by our own shader, with a 2D fallback. It is a chart first: all offers share one money scale, and the 3D turn always returns to the exact view.
- **Grade model:** fitted in Python on 48,521 student records of the open MIDFIELD sample.
- **Example data:** university fee pages, NCES, College Board, Federal Student Aid, DUO, the World Bank and the ECB. Every number in the form links to its source or is marked "Assumption".

There is no framework, no build step and no runtime dependency.

## Challenges we ran into

- **Making thousands of futures readable.** Threads now carry the colour of what has happened so far, not of how they end, so the moment a future changes can be seen.
- **Trusting the numbers.** A simulation always gives an answer, right or wrong. So it is compared with cases that can be solved exactly, and with a second version written separately in Python.
- **Flip points near a tie.** What-if runs with fewer futures did not agree exactly with the main result. They are now shifted to match it at the student's own value.

## Accomplishments that we're proud of

- 28 unit tests and 54 browser checks at desktop and phone width pass.
- The Python version agrees on 35 of 35 figures, with a largest gap of 2.3 standard errors.
- With 20 different random seeds, the cheaper offer, the closest flip and the first question were the same every time in both examples.
- On students the grade model never saw, its Brier error for falling below 3.0 within two years is 0.135. Guessing the average rate gives 0.175, and a model trained directly on that outcome gives 0.134.

## What we learned

The average hides the decision. In the example the two offers are $2,600 apart on average and $43,900 apart in the worst tenth. It also turned out that most questions a student could ask do not change the choice at all, and that the ones that do can be found by calculation.

## What's next

- Test it with students who are holding offers now. That has not been done yet.
- Grade data from outside the United States. For other countries the model is only rescaled.
- Failing single courses, transferring and dropping out, which are left out today.

## Limits

Tassel shows what follows from the numbers entered. It is not financial advice. The grade model is slightly too hopeful: it predicted that 19.0% of held-out students would fall below 3.0 and 22.6% did. The dollar worth of the first question is a rough figure ($234 with a spread of $82 between seeds in the US example). The authors of the MIDFIELD sample describe it as data for practice, not for research.

## Built with

javascript, webgl, web-workers, html, css, python, numpy, playwright

## Team

Arnur Kuyanov (GitHub: runra111)

## Disclosures

- **AI use:** the code, tests, texts and demo video were made with Claude Code (Anthropic) under the direction of the entrant. The app contains no AI model.
- **Narration:** the voice in the video is the offline Windows text-to-speech voice "Zira".
- **Outside material:** Commissioner typeface (SIL OFL), MIDFIELD sample data (CC0), World Bank data (CC BY 4.0), figures from the pages listed in `docs/SOURCES.md`. The universities named have no connection with the project.
- **Created for this event:** the first commit is from December 2026, inside the event period.
