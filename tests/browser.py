"""Browser smoke test: the main flow at 1440 and 390 px. Needs `pip install playwright` and Microsoft Edge.
Usage: python tests/browser.py [url]   (default http://localhost:8105/)"""
import json, re, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8105/'
GPU = ['--use-angle=d3d11', '--ignore-gpu-blocklist']
count = [0, 0]

def check(name, ok, note=''):
    count[0 if ok else 1] += 1
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{note}]' if note != '' else ''))

def ready(pg, after=None):
    """Wait until the decision phase of a newer job than `after` is on the page."""
    pg.wait_for_function('a => +document.body.dataset.ready > a && !document.body.classList.contains("busy")', arg=after or 0, timeout=20000)

def job(pg): return int(pg.evaluate('document.body.dataset.ready || 0'))

def flow(b, w, h):
    ctx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, accept_downloads=False)
    pg = ctx.new_page(); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: log.append('page error: ' + str(e)))
    T = f'{w}px '
    pg.goto(URL); ready(pg); pg.wait_for_timeout(2600)
    fits = lambda: pg.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
    head = lambda: pg.inner_text('#head')
    check(T + 'headline compares the offers', 'On paper' in head(), head())
    check(T + 'no sideways overflow', fits())
    check(T + 'threads are drawn', pg.evaluate('''() => { const s = __tassel.stage; s.draw(); const c = document.createElement('canvas'); c.width = 200; c.height = 100; const x = c.getContext('2d'); x.drawImage(document.getElementById('gl'), 0, 0, 200, 100); return x.getImageData(0,0,200,100).data.filter((v,i)=>i%4==3&&v>0).length }''') > 300)
    check(T + 'flip and first question are on the first screen block', pg.locator('#lead a').count() == 2, pg.inner_text('#lead').replace('\n', ' '))
    # criterion
    n = job(pg); pg.check('#crit [value=tail]'); ready(pg, n)
    check(T + 'criterion changes the winner', 'Illinois has the milder bad case' in pg.inner_text('#switchsay'))
    n = job(pg); pg.check('#crit [value=mean]'); ready(pg, n)
    # try a flip, then put it back
    before = head(); lead = pg.evaluate('__tassel.decide.switches.lead'); n = job(pg)
    pg.locator('.sw button.text').first.click(); ready(pg, n)
    check(T + 'trying a flip really changes the winner', pg.evaluate('__tassel.decide.switches.lead') != lead, pg.inner_text('#notice span'))
    check(T + 'no overflow with the notice open', fits())
    n = job(pg); pg.click('#notice button:has-text("Put it back")'); ready(pg, n)
    check(T + 'putting it back restores the page', head() == before and pg.evaluate('__tassel.decide.switches.lead') == lead)
    # one future
    pg.evaluate('document.getElementById("dial").value = 950; document.getElementById("dial").dispatchEvent(new Event("input"))')
    check(T + 'slider tells one future at both offers', pg.locator('.tale').count() == 2, pg.inner_text('#told').replace('\n', ' ')[:90])
    # group toggles
    g = pg.locator('#legend button').nth(1); g.click(); check(T + 'group can be hidden', g.get_attribute('aria-pressed') == 'false'); g.click()
    # form
    n = job(pg); gpa = pg.locator('#f--1-gpa'); gpa.fill('2.9'); ready(pg, n)
    check(T + 'lower grades raise the grant-loss share', pg.evaluate('__tassel.stats[0].lost') > .4, pg.evaluate('__tassel.stats[0].lost'))
    gpa.fill('abc'); check(T + 'bad input is refused with a message', pg.inner_text('#f--1-gpa-e') == 'Enter a number' and pg.evaluate('__tassel.state.student.gpa') == 2.9)
    gpa.fill('9'); check(T + 'too large a grade is refused', 'At most' in pg.inner_text('#f--1-gpa-e')); gpa.blur()
    check(T + 'field returns to the last good value', gpa.input_value() == '2.9')
    n = job(pg); pg.click('text=Add Groningen, paid in euros'); ready(pg, n); pg.wait_for_timeout(300)
    check(T + 'three offers in two currencies', pg.evaluate('__tassel.stats.length') == 3 and fits())
    # keep and reload
    pg.reload(); ready(pg)
    check(T + 'offers survive a reload', pg.evaluate('__tassel.state.offers.length') == 3 and pg.evaluate('__tassel.state.student.gpa') == 2.9)
    # share
    pg.click('#share'); clean = pg.input_value('#link'); pg.check('#mine'); full = pg.input_value('#link'); pg.click('#closeshare')
    import base64
    dec = lambda u: base64.urlsafe_b64decode(u.split('#o=')[1] + '===').decode()
    check(T + 'link leaves out money and grades', not re.search(r'savings|family|gpa"|sure|swing', dec(clean)), f'{len(clean)} characters')
    for u, own in ((clean, False), (full, True)):
        p2 = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True).new_page(); p2.goto(u); ready(p2)
        s = p2.evaluate('__tassel.state'); check(T + f'link opens elsewhere ({"with" if own else "without"} personal numbers)', len(s['offers']) == 3 and (s['student']['gpa'] == 2.9) == own and '#o=' not in p2.url); p2.context.close()
    p2 = b.new_context(bypass_csp=True).new_page(); p2.goto(URL + '#o=broken'); ready(p2); check(T + 'damaged link is explained', 'damaged' in p2.inner_text('#notice')); p2.context.close()
    # remove down to one offer, erase
    for _ in range(2): n = job(pg); pg.locator('.oh button:has-text("Remove")').first.click(); ready(pg, n)
    check(T + 'one offer still works', 'quoted' in head() and 'second offer' in pg.inner_text('#switchsay'), head())
    n = job(pg); pg.click('#forget'); ready(pg, n)
    check(T + 'erase clears the browser and restores the example', pg.evaluate('localStorage.getItem("tassel.v1")') is None and head() == before)
    # other examples
    n = job(pg); pg.select_option('#example', 'nl'); ready(pg, n); pg.wait_for_timeout(300); check(T + 'Netherlands example', '€' in head() and fits(), head())
    n = job(pg); pg.select_option('#example', 'blank'); ready(pg, n); pg.wait_for_timeout(300); check(T + 'blank start', fits(), head())
    n = job(pg); pg.select_option('#example', 'us'); ready(pg, n)
    # print
    if w > 1000:
        pdf = pg.pdf(prefer_css_page_size=True); check(T + 'printed summary is one page', len(re.findall(rb'/Type\s*/Page[^s]', pdf)) == 1)
    check(T + 'no console errors', not log, '; '.join(log)[:200]); ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True, args=GPU)
    flow(b, 1440, 900); flow(b, 390, 844)
    # as a visitor gets it: security policy on, reduced motion, no WebGL
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce'); pg = ctx.new_page(); log = []
    pg.on('console', lambda m: log.append(m.text) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: log.append(str(e)))
    hosts = set(); pg.on('request', lambda r: hosts.add(re.sub(r'^(\w+://[^/]+).*', r'\1', r.url)))
    pg.goto(URL + '?nogl'); pg.wait_for_selector('body[data-ready]'); pg.wait_for_timeout(300)
    check('content policy on, 2D drawing, reduced motion: no errors', not log, '; '.join(log)[:200])
    check('nothing is requested from another host', len({x for x in hosts if x.startswith('http')}) == 1, ', '.join(hosts)[:120])
    order = []
    for _ in range(12): pg.keyboard.press('Tab'); order.append(pg.evaluate('document.activeElement.id || document.activeElement.textContent.slice(0, 20) || document.activeElement.value'))
    check('keyboard reaches the skip link first and then the controls', order[0].startswith('Skip') and 'example' in order and 'share' in order, ' > '.join(order)[:160])
    b.close()
print(f'{count[0]} passed, {count[1]} failed'); sys.exit(1 if count[1] else 0)
