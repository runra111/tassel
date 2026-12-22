"""Records the demo video from the running app. Nothing is mocked: a page holds the
app in a frame, with a caption strip and a drawn pointer around it.
Needs: playwright, imageio-ffmpeg, Microsoft Edge, Windows (offline voice "Zira").
Usage: python tools/record.py            (app served on http://localhost:8105/)"""
import base64, json, os, shutil, subprocess, sys, time, wave
from pathlib import Path
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent; RAW = ROOT / 'submission' / 'raw'; URL = 'http://localhost:8105/'
W, H, STRIP, DSF = 1600, 900, 86, 1.2
FF = imageio_ffmpeg.get_ffmpeg_exe()

LINES = [
  ('card', 'College/University division. This is Tassel, for students who have to choose between study offers.'),
  ('intro', 'Here are two offers. Alabama with a scholarship, or Illinois without one. On paper, Alabama is 23,100 dollars cheaper.'),
  ('axes', 'But a degree is paid for over years, and a lot can happen. So Tassel plays each offer through 10,000 possible futures.'),
  ('axes2', 'Each thread is one future. Down is time. Sideways is money, measured from the price you were quoted.'),
  ('one', 'In this one, the grade average slips below 3.0, the scholarship ends, and the money runs out in the third year.'),
  ('turn', 'In 15% of the futures the scholarship is lost. In its worst tenth, Alabama costs 43,900 dollars more than Illinois.'),
  ('flip', 'Then come two questions a price list cannot answer. First: which single assumption would flip the choice?'),
  ('try', 'Say your grades average 3.4 instead of 3.5. One click puts that on the threads, and Illinois becomes the cheaper one.'),
  ('back', 'Another click puts your own number back.'),
  ('ask', 'Second: what should you ask the university first? Here it is whether you get a warning term before the award is taken away.'),
  ('ask2', 'If the answer is yes, Alabama is cheaper on average. If it is no, Illinois is. That is why it comes first.'),
  ('form', 'Then put in your own offers. Every number links to its source, or says that it is only an assumption.'),
  ('nl', 'It works in other currencies and systems too. These are two colleges in Amsterdam, priced in euros.'),
  ('sheet', 'One printable page takes the result and the questions to your family or your adviser.'),
  ('method', 'It is built in plain JavaScript, with the simulation in a web worker and the threads in WebGL. There is no server.'),
  ('model', 'The grade model was fitted on 48,521 open student records and tested on others. It is a little too hopeful: 19% predicted, 23% happened.'),
  ('model2', 'A second version in Python agrees with it. The code was written with Claude Code, and the limits are listed on the page.'),
  ('end', 'Tassel. See every way a study offer can end, before you choose one.'),
]
SAY = {'College/University': 'College and University', '23,100': '23 thousand 100', '43,900': '43 thousand 900', '3.0': 'three point oh', 'WebGL': 'Web G L', '10,000': 'ten thousand'}

PAGE = '''<!doctype html><meta charset=utf-8><style>
@font-face{font-family:C;src:url(fonts/commissioner.woff2);font-weight:200 700}
*{margin:0;box-sizing:border-box}body{width:100vw;height:100vh;overflow:hidden;background:#14302b;font-family:C;position:relative}
iframe{border:0;width:100vw;height:calc(100vh - %(S)dpx);display:block}
#cap{position:absolute;left:0;right:0;bottom:0;height:%(S)dpx;background:#14302b;color:#fbf4f5;display:flex;align-items:center;justify-content:center;text-align:center;font-size:25px;line-height:1.28;padding:0 150px;text-wrap:balance}
#card{position:absolute;left:0;top:0;right:0;height:calc(100vh - %(S)dpx);background:#f1dde1;color:#14302b;transition:opacity .5s;padding:120px 130px}
#card b{display:block;font-weight:300;font-variation-settings:"FLAR" 100;font-size:150px;line-height:1.1;letter-spacing:-.02em}#card p{font-size:36px;margin-top:22px;font-weight:300}#card strong{display:block;font-size:44px;font-weight:600;margin-bottom:34px}
#card svg{position:absolute;right:150px;top:0;height:100%%}
#cur,#card{pointer-events:none}#cur{position:absolute;left:0;top:0;width:26px;height:32px;transform:translate(800px,960px);z-index:9;filter:drop-shadow(0 1px 2px #0006)}
</style><iframe id=app src="./"></iframe><div id=card><strong>College/University division</strong><b>Tassel</b><p id=t1>Every way a study offer can end</p><p style="font-size:26px">Cosmo Hacks 2026. Arnur Kuyanov</p>
<svg viewBox="0 0 200 814" fill=none stroke=#14302b stroke-width=3><path d="M100 0v300"/><path fill=#14302b d="M84 300h32v60h-32z"/><g id=th></g></svg></div>
<svg id=cur viewBox="0 0 26 32"><path d="M2 2v24l6-6 4 10 4.500-2-4-9.500h8.500z" fill=#14302b stroke=#fff stroke-width=1.800 /></svg><div id=cap></div>
<script>let s='';for(let i=0;i<26;i++){const x=(i-12.5)/12.5,c=x>.55?'#a80d3a':x>.3?'#ac7100':'#0a8a74';s+=`<path stroke="${c}" stroke-width=2 d="M${100+x*13} 360C${100+x*16} 460 ${100+x*30} 560 ${100+x*(x>.3?90:44)} 740"/>`}th.innerHTML=s;
let cx=800,cy=960;window.cur=(x,y,ms)=>{const e=document.getElementById('cur');e.style.transition='transform '+ms+'ms cubic-bezier(.4,0,.2,1)';e.style.transform=`translate(${x}px,${y}px)`;cx=x;cy=y};
window.glide=(to,ms)=>{const w=app.contentWindow,d=app.contentDocument.documentElement;d.style.scrollBehavior='auto';const a=w.scrollY,t0=performance.now();(function f(t){const p=Math.min(1,Math.max(0,(t-t0)/ms)),e=p<.5?4*p*p*p:1-(-2*p+2)**3/2;w.scrollTo(0,a+(to-a)*e);p<1&&requestAnimationFrame(f)})(t0)}</script>''' % dict(W=W, H=H, A=H - STRIP, S=STRIP)

def voice():
    RAW.mkdir(parents=True, exist_ok=True); out = []
    for i, (_, text) in enumerate(LINES):
        t = text
        for a, b in SAY.items(): t = t.replace(a, b)
        (RAW / f'{i:02}.txt').write_text(t, encoding='utf8')
    ps = f"Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice('Microsoft Zira Desktop'); $s.Rate=0; Get-ChildItem '{RAW}' -Filter *.txt | % {{ $s.SetOutputToWaveFile($_.FullName.Replace('.txt','.wav')); $s.Speak([IO.File]::ReadAllText($_.FullName)) }}; $s.Dispose()"
    subprocess.run(['powershell', '-NoProfile', '-Command', ps], check=True)
    for i in range(len(LINES)):
        with wave.open(str(RAW / f'{i:02}.wav')) as w: out.append(w.getnframes() / w.getframerate())
    return out

def main():
    dur = voice(); print('narration', round(sum(dur), 1), 's')
    if '--voice' in sys.argv: return
    fd = RAW / 'frames'; shutil.rmtree(fd, ignore_errors=True); fd.mkdir()
    frames, starts = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(channel='msedge', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', f'--force-device-scale-factor={DSF}', f'--window-size={W + 24},{H + 90}'])
        ctx = b.new_context(no_viewport=True, bypass_csp=True); pg = ctx.new_page()
        pg.route('**/__rec.html', lambda r: r.fulfill(body=PAGE, content_type='text/html'))
        pg.goto(URL + '__rec.html'); app = pg.frame_locator('#app'); fr = pg.frames[1]
        app.locator('body[data-ready]').wait_for(state='attached'); print('page', pg.evaluate('[innerWidth, innerHeight, devicePixelRatio]')); pg.wait_for_timeout(3000)
        cdp = ctx.new_cdp_session(pg)
        queue = []; cdp.on('Page.screencastFrame', lambda e: queue.append(e))
        def drain():
            while queue:
                e = queue.pop(0); f = fd / f'{len(frames):05}.jpg'; f.write_bytes(base64.b64decode(e['data'])); frames.append((e['metadata']['timestamp'], f)); cdp.send('Page.screencastFrameAck', {'sessionId': e['sessionId']})
        def wait(ms):
            end = time.time() + ms / 1000
            while True:
                pg.wait_for_timeout(max(1, min(10, (end - time.time()) * 1000))); drain()
                if time.time() >= end: return
        def job(): return int(fr.evaluate('document.body.dataset.ready || 0'))
        def settled(n):
            end = time.time() + 15
            while job() <= n:
                wait(60)
                if time.time() > end: raise RuntimeError('the app did not answer')
        def to(x, y, ms=700):
            pg.evaluate(f'cur({x},{y},{ms})'); wait(ms); pg.mouse.move(x, y)
        def onto(sel, n=0, ms=800, click=False):
            bx = app.locator(sel).nth(n).bounding_box(); x, y = bx['x'] + min(bx['width'] / 2, 90), bx['y'] + bx['height'] / 2; to(x, y, ms)
            if click: wait(180); pg.mouse.click(x, y)
        def glide(sel, ms=1300, off=76):
            y = 0 if sel is None else fr.evaluate(f"document.querySelector('{sel}').getBoundingClientRect().top + scrollY - {off}"); pg.evaluate(f'glide({y},{ms})'); wait(ms)
        def regrow(): fr.evaluate("(() => { const s = __tassel.stage; cancelAnimationFrame(s.raf); const t0 = performance.now(), D = 4200; (function f(t) { const p = Math.min(1, Math.max(0, (t - t0) / D)); s.grow = 14 * p * p * (3 - 2 * p); s.draw(); if (p < 1) requestAnimationFrame(f); })(t0); })()")
        stage = lambda: app.locator('#stage').bounding_box()
        def point(q, ms=700):
            """Put the pointer on the real thread that stands at share q of Alabama's costs."""
            x, y = fr.evaluate(f"(() => {{ const s = __tassel.stage, e = s.sets[0], i = e.order[Math.round({q}*(e.n-1))]; return [s.x(0, s.at(0, i, 6)), s.y(6)]; }})()"); bx = stage(); to(bx['x'] + x, bx['y'] + y, ms)

        def scene(name):
            if name == 'intro': pg.evaluate("document.getElementById('card').style.opacity=0"); regrow()
            elif name == 'axes': to(560, 470, 900)
            elif name == 'axes2':
                bx = stage(); to(bx['x'] + 30, bx['y'] + 90, 700); pg.evaluate(f"cur({bx['x'] + 30},{bx['y'] + bx['height'] - 80},1700)"); wait(2300); pg.evaluate(f"cur({bx['x'] + 560},{bx['y'] + bx['height'] - 30},1800)"); wait(1800)
            elif name == 'one':
                point(.985, 900); wait(500); told = app.locator('#told').inner_text().replace('\n', ' '); print('one future:', told[:160])
                if 'grant ends' not in told or not ('After term 5 Money' in told or 'After term 6 Money' in told): raise RuntimeError('the narration does not fit this thread')
            elif name == 'turn':
                bx = stage(); x, y = bx['x'] + 460, bx['y'] + 250; to(x, y, 500); pg.mouse.down(); fr.evaluate('__tassel.stage.select(null)')
                for k in range(60): d = 150 * (1 - __import__('math').cos(k / 59 * 6.283 )) / 2 * 1.3; pg.evaluate(f'cur({x + d},{y},0)'); pg.mouse.move(x + d, y); wait(45)
                pg.mouse.up(); to(800, 960, 600); fr.evaluate('__tassel.stage.select(null)')
            elif name == 'flip': glide('#switch', 1800); to(760, 500, 900)
            elif name == 'try':
                i = fr.evaluate("[...document.querySelectorAll('.sw')].findIndex(e => e.textContent.includes('Your grade average'))"); onto('.sw button.text', i, 900, click=False); wait(1300); n = job(); bx = app.locator('.sw button.text').nth(i).bounding_box(); pg.mouse.click(bx['x'] + 40, bx['y'] + 10); settled(n); print('after try:', app.locator('#sub').inner_text())
            elif name == 'back': n = job(); onto('#notice button', 0, 700, True); settled(n)
            elif name == 'ask': glide('#ask', 1600); to(900, 330, 900)
            elif name == 'ask2': onto('.dots b', 0, 900); wait(1500); onto('.dots b', 1, 1200)
            elif name == 'form': glide('#offers', 1500, 70); onto('.them .src', 0, 1000); wait(1200); onto('.you .src', 1, 1000)
            elif name == 'nl':
                n = job(); app.locator('#example').select_option('nl'); pg.evaluate('glide(0,1300)'); settled(n)
            elif name == 'sheet': glide('#page', 1600, 80); to(1300, 520, 700)
            elif name == 'method': glide('#method', 1300, 40)
            elif name == 'model': onto('.cal', 0, 900)
            elif name == 'model2': glide('.srcs', 1500, 260)
            elif name == 'end':
                n = job(); app.locator('#example').select_option('us'); pg.evaluate('glide(0,1000)'); pg.evaluate('cur(800,960,800)'); settled(n); wait(700); pg.evaluate("document.getElementById('t1').textContent='Every way a study offer can end';document.getElementById('card').style.opacity=1")
        pg.evaluate('t => cap.textContent = t', LINES[0][1]); wait(200)
        cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 93, 'everyNthFrame': 1}); wait(300)
        t0 = time.time()
        for i, (name, text) in enumerate(LINES):
            pg.evaluate('t => cap.textContent = t', text); s = time.time(); starts.append(s - t0); scene(name)
            left = dur[i] + .45 - (time.time() - s)
            if left < 0: print(f'  {name}: action is {-left:.1f} s longer than the line')
            wait(max(0, left) * 1000)
        wait(1600); t1 = time.time(); cdp.send('Page.stopScreencast'); b.close()
    # frames with their real times -> constant 30 frames a second
    use = [(max(0, t - t0), f) for t, f in frames if t <= t1]; first = [k for k, (t, _) in enumerate(use) if t == 0]; use = use[first[-1]:] if first else use
    with open(RAW / 'list.txt', 'w', encoding='utf8') as f:
        for k, (t, p_) in enumerate(use):
            nxt = use[k + 1][0] if k + 1 < len(use) else t1 - t0
            f.write(f"file 'frames/{p_.name}'\nduration {max(.001, nxt - (0 if k == 0 else t)):.4f}\n")
        f.write(f"file 'frames/{use[-1][1].name}'\n")
    cmd = [FF, '-y', '-loglevel', 'error', '-f', 'concat', '-i', str(RAW / 'list.txt')]
    for i in range(len(LINES)): cmd += ['-i', str(RAW / f'{i:02}.wav')]
    mix = ''.join(f'[{i + 1}:a]adelay={int(starts[i] * 1000 + 150)}:all=1[a{i}];' for i in range(len(LINES))) + ''.join(f'[a{i}]' for i in range(len(LINES))) + f'amix=inputs={len(LINES)}:normalize=0,apad,aresample=48000[a]'
    cmd += ['-filter_complex', '[0:v]fps=30,scale=1920:1080:flags=lanczos:out_range=tv,setsar=1,format=yuv420p[v];' + mix, '-map', '[v]', '-map', '[a]', '-t', f'{t1 - t0:.2f}', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-threads', '4', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(ROOT / 'submission' / 'video.mp4')]
    subprocess.run(cmd, check=True)
    print('frames', len(use), 'length', round(t1 - t0, 1), 's', 'starts', [round(s, 1) for s in starts])

main()
