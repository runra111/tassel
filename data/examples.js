// Worked examples. Every number carries where it came from: a key of SOURCES,
// or 'you' for a value that is an assumption the student should replace.
export const SOURCES = {
  uaCost: { title: 'University of Alabama, cost of attendance 2026-27, out of state', url: 'https://afford.ua.edu/cost/' },
  uaAward: { title: 'University of Alabama, out-of-state automatic merit scholarships', url: 'https://afford.ua.edu/scholarships/out-of-state-freshman/' },
  uaPolicy: { title: 'University of Alabama, scholarship policies', url: 'https://afford.ua.edu/scholarships/policies/' },
  uiuc: { title: 'University of Illinois Urbana-Champaign, tuition and costs 2026-27, residents', url: 'https://admissions.illinois.edu/Invest/tuition' },
  uiucFixed: { title: 'University of Illinois System, four-year guaranteed tuition', url: 'https://www.uillinois.edu/about/tuition' },
  collegeBoard: { title: 'College Board, Trends in College Pricing 2026', url: 'https://research.collegeboard.org/trends/college-pricing/highlights' },
  nces: { title: 'NCES Digest 2024, table 326.10, public 4-year, 2016 entry', url: 'https://nces.ed.gov/programs/digest/d24/tables/dt24_326.10.asp' },
  fsaRate: { title: 'Federal Student Aid, Direct Loan rates 2026-27: 6.52%', url: 'https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-04/interest-rates-federal-direct-loans-first-disbursed-between-july-1-2026-and-june-30-2027' },
  fsaLimit: { title: 'Federal Student Aid Handbook, annual loan limits (dependent: 27,000 USD over four years, 6,750 a year on average)', url: 'https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2025-2026/vol8/ch4-annual-and-aggregate-loan-limits' },
  ecb: { title: 'European Central Bank, reference rate on 21 Dec 2026', url: 'https://data.ecb.europa.eu/data/datasets/EXR/EXR.D.USD.EUR.SP00.A' },
  wbCpi: { title: 'World Bank, consumer price inflation, latest ten years (CC BY 4.0)', url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG' },
  wbFx: { title: 'World Bank, official exchange rates 2015-2025 (CC BY 4.0)', url: 'https://data.worldbank.org/indicator/PA.NUS.FCRF' },
  uvaFee: { title: 'University of Amsterdam, statutory tuition fee 2026-27', url: 'https://www.uva.nl/en/education/fees-and-funding/tuition-fees/tuition-fees.html' },
  uvaLiving: { title: 'University of Amsterdam, living expenses (middle of each range)', url: 'https://www.uva.nl/en/education/practical-information/living-in-amsterdam/living-expenses/living-expenses-uva.html' },
  uvaRent: { title: 'University of Amsterdam, student housing 400 to 1,000 EUR a month', url: 'https://www.uva.nl/en/education/practical-information/housing/costs' },
  auc: { title: 'Amsterdam University College, fees and costs 2026-27', url: 'https://www.auc.nl/admissions-aid/fees-costs' },
  duo: { title: 'DUO, student finance amounts for higher education 2026', url: 'https://www.duo.nl/zakelijk/images/handout-bedragen-studiefinanciering-ho.pdf' },
  duoTerm: { title: 'DUO, interest and repayment rules (35 years)', url: 'https://duo.nl/particulier/interest/interest-for-students.jsp' },
  duoTrend: { title: 'DUO, Trendrapport hoger onderwijs 2025, figure 1.4.5, 2018 entry (read off the chart)', url: 'https://duo.nl/open_onderwijsdata/images/trendrapport-ho-2025.pdf' },
  rugFee: { title: 'University of Groningen, bachelor tuition 2026-27 and 2027-28, non-EU', url: 'https://www.rug.nl/education/application-enrolment-tuition-fees/tuition-fee/bachelor?lang=en' },
  rugLiving: { title: 'University of Groningen, living expenses (middle of the range)', url: 'https://www.rug.nl/education/master/international-students/financial-matters/living-expenses' },
  midfield: { title: 'MIDFIELD sample, 97,555 student records (CC0), fitted in this project', url: 'https://midfieldr.github.io/midfielddata/' },
};

const NO_FACTS = { fixedPrice: 0, regain: .5, warning: .5, extraCovered: 0, dorm: 1, direct: 1 };

export const BLANK_OFFER = {
  name: 'New offer', currency: 'USD', fx: 1, fxDrift: 0, fxVol: 0, priceMean: .03, priceSd: .02,
  years: 4, tuition: 10000, growthMean: .03, growthSd: .02,
  grantType: 'none', grantValue: 0, stipend: 0, gpaMin: 0, check: 'term',
  living: 1200, months: 10, dormExtra: 0, other: 0,
  extraProb: .1, workMonth: 0, workProb: .5,
  loanRate: .06, loanLimit: 0, loanAccrues: true, loanYears: 10,
  facts: { ...NO_FACTS, fixedPrice: .5 }, src: {},
};

// Extra offers a visitor can add to an example.
export const SHELF = {
  us: [
    {
      ...BLANK_OFFER, name: 'Groningen, paid in euros', currency: 'EUR', fx: 1.0707, fxDrift: .002, fxVol: .05, priceMean: .03, priceSd: .027,
      years: 3, tuition: 14000, growthMean: .029, growthSd: .02, living: 1423, months: 12, other: 1200, extraProb: .5, workMonth: 0,
      facts: { fixedPrice: 0, regain: 0, warning: 0, extraCovered: 0, dorm: 1, direct: .5 },
      src: { tuition: 'rugFee', growthMean: 'rugFee', living: 'rugLiving', fx: 'ecb', fxDrift: 'wbFx', fxVol: 'wbFx', priceMean: 'wbCpi', priceSd: 'wbCpi', extraProb: 'duoTrend' },
    },
  ],
  nl: [],
};

export const EXAMPLES = {
  us: {
    title: 'United States', place: 'Illinois resident, amounts in dollars', criterion: 'mean',
    student: {
      currency: 'USD', gpa: 3.5, gpaMax: 4, sure: 'none', swing: 1, savings: 20000, family: 25000, familyIndexed: true,
      inflMean: .029, inflSd: .023, src: { inflMean: 'wbCpi', inflSd: 'wbCpi', sure: 'midfield' },
    },
    offers: [
      {
        ...BLANK_OFFER, name: 'Alabama, merit award', currency: 'USD', years: 4, tuition: 36724, growthMean: .028, growthSd: .02,
        grantType: 'amount', grantValue: 28000, gpaMin: 3, check: 'later', living: 2544, months: 9, dormExtra: 0, other: 700,
        extraProb: .29, workMonth: 600, workProb: .7, loanRate: .0652, loanLimit: 6750, loanAccrues: true, loanYears: 10,
        facts: { fixedPrice: 0, regain: .25, warning: .75, extraCovered: 0, dorm: 1, direct: 1 },
        src: { tuition: 'uaCost', living: 'uaCost', other: 'uaCost', grantValue: 'uaAward', gpaMin: 'uaPolicy', check: 'uaPolicy', growthMean: 'collegeBoard', extraProb: 'nces', loanRate: 'fsaRate', loanLimit: 'fsaLimit', 'facts.regain': 'uaPolicy', 'facts.warning': 'uaPolicy', 'facts.extraCovered': 'uaPolicy' },
      },
      {
        ...BLANK_OFFER, name: 'Illinois, no award', currency: 'USD', years: 4, tuition: 18530, growthMean: 0, growthSd: 0,
        living: 2040, months: 9, dormExtra: 0, other: 1200, extraProb: .29, workMonth: 600, workProb: .7,
        loanRate: .0652, loanLimit: 6750, loanAccrues: true, loanYears: 10,
        facts: { fixedPrice: 1, regain: 0, warning: 0, extraCovered: 0, dorm: 1, direct: 1 },
        src: { tuition: 'uiuc', living: 'uiuc', other: 'uiuc', growthMean: 'uiucFixed', extraProb: 'nces', loanRate: 'fsaRate', loanLimit: 'fsaLimit', 'facts.fixedPrice': 'uiucFixed' },
      },
    ],
  },
  nl: {
    title: 'Netherlands', place: 'Dutch or EU student, amounts in euros', criterion: 'mean',
    student: {
      currency: 'EUR', gpa: 7, gpaMax: 10, sure: 'none', swing: 1, savings: 4000, family: 6000, familyIndexed: true,
      inflMean: .03, inflSd: .027, src: { inflMean: 'wbCpi', inflSd: 'wbCpi', sure: 'midfield' },
    },
    offers: [
      {
        ...BLANK_OFFER, name: 'UvA, University of Amsterdam', currency: 'EUR', years: 3, tuition: 2694, growthMean: .036, growthSd: .02,
        grantType: 'amount', grantValue: 0, stipend: 324.52, living: 1292, months: 12, dormExtra: 225, other: 0, extraProb: .5,
        workMonth: 450, workProb: .7, loanRate: .0233, loanLimit: 6476, loanAccrues: true, loanYears: 35,
        facts: { fixedPrice: 0, regain: 0, warning: 0, extraCovered: .75, dorm: .5, direct: 1 },
        src: { tuition: 'uvaFee', growthMean: 'uvaFee', stipend: 'duo', living: ['uvaLiving', 'uvaRent'], dormExtra: ['uvaLiving', 'uvaRent'], extraProb: 'duoTrend', loanLimit: 'duo', loanRate: 'duo', loanYears: 'duoTerm' },
      },
      {
        ...BLANK_OFFER, name: 'AUC, Amsterdam University College', currency: 'EUR', years: 3, tuition: 5580, growthMean: .033, growthSd: .02,
        grantType: 'amount', grantValue: 0, stipend: 324.52, living: 1092, months: 12, dormExtra: 0, other: 225, extraProb: .5,
        workMonth: 450, workProb: .7, loanRate: .0233, loanLimit: 6476, loanAccrues: true, loanYears: 35,
        facts: { fixedPrice: 0, regain: 0, warning: 0, extraCovered: .75, dorm: 1, direct: 1 },
        src: { tuition: 'auc', growthMean: 'auc', stipend: 'duo', living: 'auc', other: 'auc', extraProb: 'duoTrend', loanLimit: 'duo', loanRate: 'duo', loanYears: 'duoTerm', 'facts.dorm': 'auc' },
      },
    ],
  },
};
