"""Fit the spread parameters of Tassel's GPA model on open student records and
test them on students the fit never saw.

Data: midfielddata 0.2.4 (CC0), https://github.com/MIDFIELDR/midfielddata
      97,555 anonymised undergraduates, three US institutions, 1988-2018.
      The authors label it "for practice, not research", so the app treats the
      results as editable defaults, not as facts about any university.

Usage: python calibrate.py <folder with term.rda student.rda degree.rda> <out.json>
"""
import json, sys
from pathlib import Path
import numpy as np, pandas as pd, pyreadr
from scipy.optimize import least_squares
from scipy.special import expit, logit
from scipy.stats import norm

src, out = Path(sys.argv[1]), Path(sys.argv[2])
R = lambda f: pyreadr.read_r(str(src / f"{f}.rda"))[f]
term, student, degree = R("term"), R("student"), R("degree")

# --- cohort: first-time-in-college, full-time fall and spring terms ---------
term["term"] = term.term.astype(int)
ftic = student[student.transfer == "First-Time in College"].mcid
t = term[term.mcid.isin(ftic) & (term.term % 10).isin([1, 3])
         & (term.hours_term_attempt >= 12) & term.gpa_term.notna()].sort_values(["mcid", "term"])
t["k"] = t.groupby("mcid").cumcount() + 1
G = t[t.k <= 8].pivot(index="mcid", columns="k", values="gpa_term")
rng = np.random.default_rng(20261222)
test_mask = rng.random(len(G)) < 0.30
train, test = G[~test_mask], G[test_mask]

# --- variance components: level + slow drift (AR1) + term noise --------------
C = train.cov(min_periods=500).to_numpy()
lag = np.array([np.mean(np.diag(C, h)) for h in range(8)])
model = lambda p: np.r_[p[0]**2 + p[1]**2 + p[3]**2,
                        [p[0]**2 + p[1]**2 * p[2]**h for h in range(1, 8)]]
fit = least_squares(lambda p: model(p) - lag, [0.3, 0.3, 0.6, 0.3], bounds=([0, 0, 0, 0], [1, 1, .98, 1]))
s_level, s_drift, rho, s_term = fit.x

# How uncertain is the level once some grades are known? Gaussian conditioning.
def cond(n):
    V = np.array([[s_level**2 + s_drift**2 * rho**abs(i-j) + (s_term**2 if i == j else 0) for j in range(n)] for i in range(n)])
    c = np.full(n, s_level**2)
    w = np.linalg.solve(V, c)
    return float(np.sqrt(s_level**2 - c @ w))
sd1, sd2 = cond(1), cond(2)

# --- held-out test -------------------------------------------------------------
# Question the app answers: starting from a known first-term GPA of 3.0 or more,
# what is the chance that the cumulative GPA is under 3.0 at a spring check?
def simulate(m, sd, terms, n=4000, thr=3.0, cap=4.0, first=None):
    """The app's model, vectorised over students. first = known term-1 GPA."""
    r = np.random.default_rng(7)
    z = r.standard_normal((n, 1 + 2 * terms))
    lvl = z[:, [0]] * sd; w = np.empty((n, terms)); w[:, 0] = z[:, 1] * s_drift
    for k in range(1, terms): w[:, k] = rho * w[:, k-1] + np.sqrt(1-rho**2) * s_drift * z[:, 1+k]
    dev = lvl + w + z[:, 1+terms:] * s_term
    res = np.empty(len(m))
    for i, mi in enumerate(m):
        g = np.clip(mi + dev, 0, cap)
        if first is not None: g[:, 0] = first[i]
        cum = np.cumsum(g, 1) / np.arange(1, terms+1)
        res[i] = (cum[:, 1::2] < thr - 1e-9).any(1).mean()
    return res

def outcome(df, terms):
    d = df[list(range(1, terms+1))].dropna(); d = d[d[1] >= 3.0]
    cum = d.cumsum(axis=1) / np.arange(1, terms+1)
    return d[1].to_numpy(), (cum[[k for k in range(2, terms+1, 2)]] < 3.0 - 1e-9).any(axis=1).to_numpy()

def auc(p, y):
    r = pd.Series(p).rank().to_numpy(); n1 = y.sum(); n0 = len(y) - n1
    return (r[y].sum() - n1*(n1+1)/2) / (n1*n0)

def logistic(x, y):
    X = np.c_[np.ones(len(x)), x]; b = np.zeros(2)
    for _ in range(40):
        p = expit(X @ b); b += np.linalg.solve((X.T * (p*(1-p))) @ X, X.T @ (y - p))
    return b

report = {}
for terms in (4, 8):
    g1, y = outcome(test, terms); g1t, yt = outcome(train, terms)
    grid = np.round(np.linspace(3, 4, 41), 3)
    app = np.interp(g1, grid, simulate(grid, sd1, terms, first=grid))
    base = np.full(len(y), yt.mean()); b = logistic(g1t, yt); lr = expit(b[0] + b[1]*g1)
    brier = lambda p: float(np.mean((p - y)**2))
    R_ = {"students": int(len(y)), "observed_rate": float(y.mean())}
    for name, p in {"app_model": app, "base_rate": base, "logistic_on_gpa": lr}.items():
        R_[name] = {"mean_predicted": float(p.mean()), "brier": brier(p), "auc": None if name == "base_rate" else float(auc(p, y))}
    p = app; q = pd.qcut(p, 5, labels=False, duplicates="drop")
    R_["calibration"] = [[round(float(p[q == i].mean()), 3), round(float(y[q == i].mean()), 3), int((q == i).sum())] for i in range(int(q.max())+1)]
    report[f"through_term_{terms}"] = R_

# --- link between low GPA and needing longer than four years --------------------
start = t.groupby("mcid").term.min(); mean = t[t.k <= 4].groupby("mcid").gpa_term.mean(); n4 = t[t.k <= 4].groupby("mcid").size()
d = degree.dropna(subset=["term_degree"]).drop_duplicates("mcid").set_index("mcid").term_degree.astype(int)
j = pd.concat([start.rename("s"), mean.rename("g"), n4.rename("n"), d.rename("d")], axis=1).dropna(); j = j[j.n == 4]
yrs = (j.d // 10 - j.s // 10) + ((j.d % 10) >= 3) * 1.0  # academic years used, coarse
late = yrs > 4; j = j[(yrs >= 3) & (yrs <= 6)]; late = late[j.index]
# tetrachoric-style latent correlation: probit slope on the standardised GPA
zg = (j.g - j.g.mean()) / j.g.std(); q = late.mean()
def probit_ll(p): 
    pr = np.clip(norm.cdf(p[0] + p[1]*zg), 1e-9, 1-1e-9); return -(np.where(late, np.log(pr), np.log(1-pr))).sum()
from scipy.optimize import minimize
s = minimize(probit_ll, [norm.ppf(q), 0.0]).x
corr = float(s[1] / np.sqrt(1 + s[1]**2))

result = {
  "source": "midfielddata 0.2.4, CC0", "students_train": int(len(train)), "students_test": int(len(test)),
  "sd": {"level_no_grades": round(float(s_level), 4), "level_after_1_term": round(sd1, 4), "level_after_1_year": round(sd2, 4),
         "drift": round(float(s_drift), 4), "drift_rho": round(float(rho), 4), "term": round(float(s_term), 4)},
  "autocov_observed": lag.round(4).tolist(), "autocov_fitted": model(fit.x).round(4).tolist(),
  "extra_year": {"graduates": int(len(j)), "over_4_years": round(float(q), 4), "latent_corr_with_gpa": round(corr, 4)},
  "held_out": report }
out.write_text(json.dumps(result, indent=1)); print(json.dumps(result, indent=1))
