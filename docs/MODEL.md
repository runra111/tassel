# The model

One future of one offer is a student followed term by term, two terms a year.
Code: `engine/simulate.js`. All offers are run on the same table of random
numbers, so the same student with the same grades, prices and luck meets each
offer, and differences between offers carry little noise.

## Grades

    term average = centre + level + drift(t) + noise(t),   capped to the grading scale

- `level` is fixed for the student and unknown at the start: standard deviation
  0.313 grade points with no grades yet, 0.262 after one term, 0.248 after a year.
- `drift` follows an AR(1) process with standard deviation 0.361 and correlation
  0.793 from term to term.
- `noise` is new each term, standard deviation 0.315.
- `centre` is solved so that the mean of the capped average equals the average
  the student typed.

The spreads were fitted by matching the covariances of term grades of 48,521
students (`calibration/calibrate.py`, `calibration/result.json`). For scales
other than 0 to 4 they are multiplied by scale / 4. "Grades from term to term"
in the form scales the drift and the noise.

## Grant

Checked on the cumulative average every term, every year, or every term after the
first year. Below the line, a warning term is used up first if there is one, then
the grant stops. If it can be won back, that happens once, as soon as the average
is above the line again. It pays for the planned length only, unless it covers an
extra year.

## Length

An extra year happens with the probability entered. It is linked to grades with a
latent correlation of -0.23, fitted on 33,617 graduates, of whom 28% needed more
than four years.

## Money

Each year tuition, prices at home, prices abroad and the exchange rate move by a
random step with the mean and spread entered. Exchange rates follow a lognormal
walk. Living costs follow prices. Income is family support, savings and a job that
is there or not each term. What is missing comes from the loan up to its yearly
limit; what the loan does not cover is counted as missing money, and the first
such term is the term in which money runs out. The student is assumed to go on,
because the point is to show the size of the gap.

A loan gathers simple interest during study and for six months after, then is
repaid in equal monthly payments.

**Cost of the degree** = tuition + living + other costs - grants, plus loan
repayments less the amount borrowed. In today's money every amount is divided by
the price index at home in the year it is paid.

**Quoted price** = first-year bill x years. No growth, no risk, no loan interest.

## Unknown rules

Six yes/no facts can be marked yes, no, or somewhere between: tuition fixed, grant
can be won back, warning term, grant covers an extra year, dorm place for all
years, direct start without a foundation year.

## Comparing offers

Lower is better for each of the three measures:

- average cost
- bad case: average of the worst tenth
- chance of running out of money

**Flip points.** Each assumption is moved over a range while the rest stay put.
Where the best offer changes, the exact value is found by bisection. These runs
use 4,000 futures and are shifted so that they agree with the 10,000-future result
at the student's own value. Rows are ordered by the distance to the flip as a
share of the range.

**Value of an answer.** For each unknown fact: the score of the best offer when
choosing without the answer, less the average score when choosing after it (the
expected value of perfect partial information). It is zero when the answer cannot
change the choice, and cannot be negative for these three measures.

## Known limits of precision

See "How it is checked" in the README and `evaluation/stability.json`.
