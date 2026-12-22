"""Screenshots for the project page, 3:2, from the running app on http://localhost:8105/."""
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT = Path(__file__).resolve().parent.parent / 'submission' / 'shots'; OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pg = b.new_context(viewport={'width': 1350, 'height': 900}, device_scale_factor=1.6, bypass_csp=True).new_page()
    pg.goto('http://localhost:8105/'); pg.wait_for_selector('body[data-ready]'); pg.wait_for_timeout(3200)
    def shot(name): pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / f'{name}.png'))
    def top(sel, off): pg.evaluate(f"document.documentElement.style.scrollBehavior='auto'; scrollTo(0, document.querySelector('{sel}').getBoundingClientRect().top + scrollY - {off})")
    shot('1-futures')
    pg.evaluate('(() => { const s = __tassel.stage, e = s.sets[0]; s.select({ k: 0, i: e.order[Math.round(.985 * (e.n - 1))] }) })()'); shot('2-one-future'); pg.evaluate('__tassel.stage.select(null)')
    top('#switch', 0); shot('3-what-flips-it')
    top('#ask', 0); shot('4-what-to-ask')
    top('.og', 190); shot('5-offers-with-sources')
    top('#page', 90); shot('6-one-page')
    b.close()
