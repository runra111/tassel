"""A second implementation of the model, written separately in NumPy with its own
random numbers. If both programs agree on every summary, a slip in one of them
would have to be repeated in the other.

    node tests/dump.mjs > .work/js.json && python tests/independent.py .work/js.json
"""
import json, sys
import numpy as np
from scipy.optimize import brentq
from scipy.stats import norm

data = json.load(open(sys.argv[1], encoding="utf8"))
N, rng, G = 200_000, np.random.default_rng(99), data["spread"]
worst, rows = 0, []

def run(s, o):
    k = s["gpaMax"] / 4
    lv, dr, ns = k * G["level"][s["sure"]], k * s["swing"] * G["drift"], k * s["swing"] * G["term"]
    tot = np.sqrt(lv**2 + dr**2 + ns**2); cap = s["gpaMax"]
    capped = lambda m: m * norm.cdf((cap-m)/tot) - tot * norm.pdf((cap-m)/tot) + cap * norm.sf((cap-m)/tot)
    mu = brentq(lambda m: capped(m) - s["gpa"], 0, cap + 5)
    coin = lambda f: rng.random(N) < o["facts"][f]
    fixed = coin("fixedPrice") if o["tuition"] and (o["growthMean"] or o["growthSd"]) else np.zeros(N, bool)
    dorm = coin("dorm") if o["dormExtra"] else np.ones(N, bool)
    direct, regain, warning, cover = coin("direct"), coin("regain"), coin("warning"), coin("extraCovered")
    zl = rng.standard_normal(N); c = G["extraCorr"]
    longer = c * zl + np.sqrt(1 - c*c) * rng.standard_normal(N) > norm.isf(o["extraProb"])
    lead = np.where(direct, 0, 2); plan = 2 * o["years"]; end = lead + plan + 2 * longer
    Y = 7; first = lambda a: np.concatenate([np.ones((N, 1)), a], 1)
    H = first(np.cumprod(1 + np.maximum(rng.normal(s["inflMean"], s["inflSd"], (N, Y-1)), -.5), 1))
    if o["currency"] != s["currency"]:
        P = first(np.cumprod(1 + np.maximum(rng.normal(o["priceMean"], o["priceSd"], (N, Y-1)), -.5), 1))
        X = o["fx"] * first(np.exp(np.cumsum(rng.normal(o["fxDrift"], o["fxVol"], (N, Y-1)), 1)))
    else: P, X = H, np.ones((N, Y))
    F = first(np.cumprod(1 + np.maximum(rng.normal(o["growthMean"], o["growthSd"], (N, Y-1)), -.5), 1)); F[fixed] = 1
    # GPA for every study term
    w = np.empty((N, 12)); w[:, 0] = rng.normal(0, dr, N)
    for t in range(1, 12): w[:, t] = G["rho"] * w[:, t-1] + rng.normal(0, dr * np.sqrt(1-G["rho"]**2), N)
    g = np.clip(mu + lv * zl[:, None] + w + rng.normal(0, ns, (N, 12)), 0, cap); cum = np.cumsum(g, 1) / np.arange(1, 13)
    has = o["grantType"] != "none"
    held, warned, losses, lost = np.full(N, has), np.zeros(N, bool), np.zeros(N, int), np.zeros(N, bool)
    cash, cost, B, Breal, I = np.full(N, float(s["savings"])), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    ran = np.zeros(N, bool); half = o["months"] / 2
    for t in range(14):
        y = t // 2; on = t < end; st = t - lead
        if t % 2 == 0: room = np.full(N, float(o["loanLimit"]))
        fee = o["tuition"] / 2 * F[:, y] * X[:, y]
        pays = held & (st >= 0) & ((st < plan) | cover)
        aid = {"none": 0 * fee, "full": fee, "percent": fee * o["grantValue"] / 100, "amount": np.minimum(fee, o["grantValue"] / 2 * X[:, y])}[o["grantType"]] + o["stipend"] * half * X[:, y]
        live = (o["living"] + np.where(~dorm & (y > 0), o["dormExtra"], 0)) * half + o["other"] / 2
        out = np.where(on, fee - pays * aid + live * P[:, y] * X[:, y], 0)
        work = (rng.random(N) < o["workProb"]) * o["workMonth"] * half * P[:, y] * X[:, y]
        inn = np.where(on, s["family"] / 2 * (H[:, y] if s["familyIndexed"] else 1) + work, 0)
        cost += out / H[:, y]; cash += inn - out
        d = np.minimum(np.maximum(-cash, 0), room) * on; cash += d; room = room - d; B += d; Breal += d / H[:, y]
        I += d * o["loanRate"] * ((end - t) / 2 + .5) * o["loanAccrues"]
        ran |= on & (cash < -1e-6); cash = np.maximum(cash, 0)
        if has and o["gpaMin"]:
            q = np.clip(st, 0, 11); now = cum[np.arange(N), q]; kk = st + 1
            check = (st >= 0) & (t + 1 < end) & {"term": np.ones(N, bool), "year": kk % 2 == 0, "later": kk > 1}[o["check"]]
            low = check & (now < o["gpaMin"]); ok = check & ~low
            spare = low & held & warning & ~warned; cut = low & held & ~spare
            warned = (warned | spare) & ~ok; held = held & ~cut; losses += cut; lost |= cut
            held |= ok & ~held & regain & (losses == 1)
    i, m = o["loanRate"] / 12, 12 * o["loanYears"]
    pay = (B + I) * i / (1 - (1 + i)**-m); j = (1 + s["inflMean"])**(1/12) - 1
    last = H[np.arange(N), (end - 1) // 2] * np.sqrt(1 + s["inflMean"])
    cost += np.where(B > 0, pay * (1 - (1+j)**-m) / j / last - Breal, 0)
    tail = np.sort(cost)[-N//10:]
    return {"mean": (cost.mean(), cost.std() / np.sqrt(N)), "p50": (np.median(cost), None), "p90": (np.quantile(cost, .9), None),
            "tail": (tail.mean(), None), "short": (ran.mean(), np.sqrt(ran.mean() * (1-ran.mean()) / N)), "lost": (lost.mean(), np.sqrt(lost.mean() * (1-lost.mean()) / N)),
            "planned": ((~lost & (end == plan)).mean(), .5 / np.sqrt(N))}

for case in data["cases"]:
    js, me = case["result"], run(case["student"], case["offer"])
    print(f"\n{case['offer']['name']}")
    for key, (v, se) in me.items():
        a = js[key]
        if se is not None:
            n = data["n"]; sj = js["seMean"] if key == "mean" else np.sqrt(max(a * (1-a), 1e-9) / n)
            z = abs(a - v) / np.hypot(se, sj) if v or a else 0; worst = max(worst, z); note = f"{z:4.1f} standard errors"; bad = z > 4
        else: rel = abs(a / v - 1); note = f"{100 * rel:4.2f} % apart"; bad = rel > .02
        rows.append(bad); print(f"  {key:8s} JavaScript {a:16.4f}   NumPy {v:16.4f}   {note}{'   <-- DISAGREE' if bad else ''}")
print(f"\n{len(rows)} comparisons, {sum(rows)} disagreements, largest gap {worst:.1f} standard errors")
sys.exit(any(rows))
