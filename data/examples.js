// Worked examples. Every number carries where it came from: a key of SOURCES,
// or 'you' for a value that is an assumption the student should replace.
export const SOURCES = {
  kimepFees: { title: 'KIMEP University, undergraduate tuition and fees 2026-27', url: 'https://www.kimep.kz/prospective-students/files/2026/05/tuition_fees_ugrad_eng.pdf' },
  kimepGrant: { title: 'KIMEP University, scholarships for newly admitted students 2026', url: 'https://www.kimep.kz/prospective-students/en/financial-aid/scholarships-for-newly-admitted-students/' },
  kstu: { title: 'Karaganda Technical University, price list for 2026 admission', url: 'https://www.kstu.kz/wp-content/uploads/2026/06/Prejskurant-stoimosti-obucheniya-na-2026-2027-uch.god-angl.pdf' },
  bnsAlmaty: { title: 'Subsistence minimum Q3 2026, Bureau of National Statistics (via NUR.KZ)', url: 'https://www.nur.kz/nurfin/economy/2437288-kakoy-prozhitochnyy-minimum-zafiksirovali-v-kazahstane/' },
  dormKz: { title: 'University dormitory prices 2026-27 by region (BES.media)', url: 'https://bes.media/news/defitsit-5176-mest-kak-v-kazahstane-reshayut-problemu-studencheskih-obschezhitiy/' },
  feeGrowthKz: { title: 'University fees up 10.8% in a year, Q1 2026, National Statistics (via Digital Business)', url: 'https://digitalbusiness.kz/2026-04-30/visshee-obrazovanie-v-kazahstane-opyat-podorozhalo-i-vot-gde-silnee/' },
  wage: { title: 'Minimum wage 2026, Kazakhstan: 85,000 KZT (via Tengrinews)', url: 'https://tengrinews.kz/kazakhstan_news/utverjden-novyiy-mrp-na-2026-god-v-kazahstane-586608/' },
  loanKz: { title: 'Student loans with deferred principal, from 20% a year (NUR.KZ, 2021, may be out of date)', url: 'https://www.nur.kz/nurfin/banks/1942537-kak-vzyat-kredit-s-otsrochkoy-pogasheniya-osnovnogo-dolga-na-oplatu-obucheniya-v-kazahstanskom-vuze/' },
  wbCpi: { title: 'World Bank, consumer price inflation, latest ten years (CC BY 4.0)', url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG' },
  wbFx: { title: 'World Bank, official exchange rates 2015-2025 (CC BY 4.0)', url: 'https://data.worldbank.org/indicator/PA.NUS.FCRF' },
  nbk: { title: 'National Bank of Kazakhstan, official rate on 21 Dec 2026', url: 'https://nationalbank.kz/en/exchangerates/ezhednevnye-oficialnye-rynochnye-kursy-valyut' },
  erfurt: { title: 'University of Erfurt, fees and semester contribution', url: 'https://www.uni-erfurt.de/to/55YSCeQaOX93OMb' },
  sperrkonto: { title: 'German Federal Foreign Office, blocked account amount for students', url: 'https://www.auswaertiges-amt.de/en/sperrkonto/388600' },
  minijob: { title: 'Deutsche Rentenversicherung, mini-job limit 2026: 603 EUR a month', url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/260223-minijob-midijob-verdienstgrenzen-steigen' },
  uaCost: { title: 'University of Alabama, cost of attendance 2026-27, out of state', url: 'https://afford.ua.edu/cost/' },
  uaAward: { title: 'University of Alabama, out-of-state automatic merit scholarships', url: 'https://afford.ua.edu/scholarships/out-of-state-freshman/' },
  uaPolicy: { title: 'University of Alabama, scholarship policies', url: 'https://afford.ua.edu/scholarships/policies/' },
  uiuc: { title: 'University of Illinois Urbana-Champaign, tuition and costs 2026-27, residents', url: 'https://admissions.illinois.edu/Invest/tuition' },
  uiucFixed: { title: 'University of Illinois System, four-year guaranteed tuition', url: 'https://www.uillinois.edu/about/tuition' },
  collegeBoard: { title: 'College Board, Trends in College Pricing 2026', url: 'https://research.collegeboard.org/trends/college-pricing/highlights' },
  nces: { title: 'NCES Digest 2024, table 326.10, public 4-year, 2016 entry', url: 'https://nces.ed.gov/programs/digest/d24/tables/dt24_326.10.asp' },
  fsaRate: { title: 'Federal Student Aid, Direct Loan rates 2026-27: 6.52%', url: 'https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-04/interest-rates-federal-direct-loans-first-disbursed-between-july-1-2026-and-june-30-2027' },
  fsaLimit: { title: 'Federal Student Aid Handbook, annual loan limits (dependent: 27,000 USD over four years, 6,750 a year on average)', url: 'https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2025-2026/vol8/ch4-annual-and-aggregate-loan-limits' },
  midfield: { title: 'MIDFIELD sample, 97,555 student records (CC0), fitted in this project', url: 'https://midfieldr.github.io/midfielddata/' },
};

const NO_FACTS = { fixedPrice: 0, regain: .5, warning: .5, extraCovered: 0, dorm: 1, direct: 1 };

export const BLANK_OFFER = {
  name: 'New offer', currency: 'KZT', fx: 1, fxDrift: 0, fxVol: 0, priceMean: .03, priceSd: .02,
  years: 4, tuition: 1000000, growthMean: .08, growthSd: .04,
  grantType: 'none', grantValue: 0, stipend: 0, gpaMin: 0, check: 'term',
  living: 100000, months: 10, dormExtra: 0, other: 0,
  extraProb: .1, workMonth: 0, workProb: .5,
  loanRate: .2, loanLimit: 0, loanAccrues: true, loanYears: 10,
  facts: { ...NO_FACTS, fixedPrice: .5 }, src: {},
};

export const SHELF = {
  kz: [
      {
        ...BLANK_OFFER, name: 'Karaganda Technical, IT', years: 4, tuition: 790000, growthMean: 0, growthSd: 0,
        living: 92791, months: 10, dormExtra: 60000, extraProb: .1, workMonth: 85000, workProb: .5,
        loanRate: .2, loanLimit: 1500000, loanYears: 10,
        facts: { fixedPrice: 1, regain: 0, warning: 0, extraCovered: 0, dorm: .5, direct: 1 },
        src: { tuition: 'kstu', growthMean: 'kstu', living: ['dormKz', 'bnsAlmaty'], workMonth: 'wage', loanRate: 'loanKz', 'facts.fixedPrice': 'kstu' },
      },
  ],
  us: [],
};

export const EXAMPLES = {
  kz: {
    title: 'Kazakhstan', place: 'Almaty school leaver, amounts in tenge', criterion: 'mean',
    student: {
      currency: 'KZT', gpa: 3.7, gpaMax: 4, sure: 'none', swing: 1, savings: 4000000, family: 3600000, familyIndexed: true,
      inflMean: .098, inflSd: .037, src: { inflMean: 'wbCpi', inflSd: 'wbCpi', sure: 'midfield' },
    },
    offers: [
      {
        ...BLANK_OFFER, name: 'KIMEP, half scholarship', years: 4, tuition: 5957895, growthMean: .108, growthSd: .05,
        grantType: 'percent', grantValue: 50, gpaMin: 3.5, check: 'term',
        living: 188978, months: 10, dormExtra: 60000, other: 24820, extraProb: .1, workMonth: 85000, workProb: .5,
        loanRate: .2, loanLimit: 1500000, loanYears: 10,
        facts: { fixedPrice: 0, regain: .5, warning: .5, extraCovered: 0, dorm: .5, direct: 1 },
        src: { tuition: 'kimepFees', grantValue: 'kimepGrant', gpaMin: 'kimepGrant', check: 'kimepGrant', growthMean: 'feeGrowthKz', living: ['kimepFees', 'bnsAlmaty'], other: 'kimepFees', workMonth: 'wage', loanRate: 'loanKz', 'facts.fixedPrice': 'kimepFees', 'facts.extraCovered': 'kimepGrant' },
      },
      {
        ...BLANK_OFFER, name: 'Erfurt, Germany', currency: 'EUR', fx: 496.17, fxDrift: .087, fxVol: .134, priceMean: .026, priceSd: .022,
        years: 3, tuition: 0, growthMean: 0, growthSd: 0, living: 992, months: 12, other: 680, extraProb: .2, workMonth: 603, workProb: .5,
        loanRate: .2, loanLimit: 1500000, loanYears: 10, dormExtra: 0,
        facts: { fixedPrice: 1, regain: 0, warning: 0, extraCovered: 0, dorm: 1, direct: .5 },
        src: { tuition: 'erfurt', other: 'erfurt', living: 'sperrkonto', fx: 'nbk', fxDrift: 'wbFx', fxVol: 'wbFx', priceMean: 'wbCpi', workMonth: 'minijob', loanRate: 'loanKz' },
      },
    ],
  },
  us: {
    title: 'United States', place: 'Illinois resident, amounts in dollars', criterion: 'mean',
    student: {
      currency: 'USD', gpa: 3.4, gpaMax: 4, sure: 'none', swing: 1, savings: 20000, family: 25000, familyIndexed: true,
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
};
