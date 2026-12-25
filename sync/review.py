"""Evidence mode for browser_test.py. No telemetry or test inputs ship in dist."""
import csv
import hashlib
from html import escape
import json
import math
import re
import subprocess

VIEW = {'width': 980, 'height': 800}

# Both games draw the left Boss caption exactly once per combat render.
# Measure that draw, not the 60 Hz simulation or an independent rAF loop.
PROBE = """() => {
    const draw = CanvasRenderingContext2D.prototype.fillText
    window.framesQA = []
    window.cuesQA = new Set()
    CanvasRenderingContext2D.prototype.fillText = function(label, x, y, ...rest) {
        if (x === 14 && y === 25 && this.canvas.closest('#field')) {
            window.phaseQA = label
            framesQA.push(performance.now())
        }
        return draw.call(this, label, x, y, ...rest)
    }
    const events = document.querySelector('#events')
    if (!events) return
    const begin = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args) {
        // The previous spell keeps rendering under the open seek dialog.
        framesQA.length = 0
        cuesQA.clear()
        return begin.apply(this, args)
    }
    new MutationObserver(() => {
        for (const line of events.textContent.split('\\n'))
            if (line.includes('→')) cuesQA.add(line)
    }).observe(events, {childList:true})
    const latest = document.querySelector('#latest')
    new MutationObserver(() => {
        const line = latest.textContent.replace(/^最新 /,'')
        // Some base riffs have no localized label in the F2 latest line.
        if (line.includes('→') && line.trim().split(/\\s+/).length === 4) cuesQA.add(line)
    }).observe(latest, {childList:true})
}"""


def measure(frames):
    gaps = [b-a for a, b in zip(frames, frames[1:])]
    assert gaps and sum(gaps) > 1000, 'Insufficient Boss renders to measure'
    return dict(frames=len(frames), seconds=round(sum(gaps)/1000, 3),
                fps=round(1000*len(gaps)/sum(gaps), 2),
                p95_ms=round(sorted(gaps)[math.ceil(.95*len(gaps))-1], 2),
                max_ms=round(max(gaps), 2), over_33ms=sum(t > 1000/30 for t in gaps),
                over_50ms=sum(t > 50 for t in gaps))


def replay_html(root, campaign=False):
    # Optional later spells: compile the existing input replay in memory only.
    entry = "import './tests/campaign-replay.js';import './campaign/main.js'" if campaign else "import './tests/replay.js';import './src/main.js'"
    js = subprocess.check_output(['node', '--input-type=module', '-e', """
        import {build} from 'esbuild'
        const result=await build({stdin:{contents:process.argv[1],
          resolveDir:process.cwd()},bundle:true,minify:true,write:false,
          loader:{'.mp3':'dataurl','.ogg':'dataurl','.webp':'dataurl','.png':'dataurl'}})
        process.stdout.write(result.outputFiles[0].text)
    """,entry], cwd=root)
    html = (root/'dist'/('campaign.html' if campaign else 'index.html')).read_bytes()
    start, end = html.index(b'<script>')+8, html.index(b'</script>')
    return html[:start]+js.replace(b'</script', b'<\\/script')+html[end:]


def table(folder, name):
    with (folder/(name+'.csv')).open(encoding='utf-8-sig') as f:
        return list(csv.reader(f))


class Review:
    def __init__(self, root, args):
        self.root = root
        self.phase = args.replay_phase
        self.times = args.at or [0, 45.65, 203.35]
        if len(self.times) > 7 or len(set(self.times)) != len(self.times) or any(
                not 0 <= t <= 227.45 or round(t, 3) != t for t in self.times):
            raise ValueError('Choose 1–7 distinct Boss seconds (0–227.450, millisecond precision)')
        def folder(name):
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,63}', name):
                raise ValueError('Use a short run ID with letters, digits, _ or -')
            return root/'test-results'/name
        self.before = folder(args.compare) if args.compare else None
        self.config = dict(viewport=VIEW, times=self.times, replayPhase=self.phase,
                           preset='duet', training=False, offset_ms=0)
        if self.before:
            prior = json.loads((self.before/'review.json').read_text(encoding='utf8'))
            if prior['status'] != 'ok' or prior['config'] != self.config:
                raise ValueError('Need a successful baseline with identical review settings')
        self.dir = folder(args.review)
        self.dir.mkdir(parents=True)  # Never overwrite a previous run.
        self.samples = []

    def capture(self, page, name, **details):
        sample = page.evaluate('() => ({phase:phaseQA, frames:framesQA, events:[...cuesQA]})')
        shot = self.dir/(name+'.png')
        page.screenshot(path=str(shot))
        stats = measure(sample['frames'])
        cues = []
        for line in sample['events']:
            kind, planned, _, actual = line.split()
            cues.append(dict(kind=kind, planned=float(planned), actual=float(actual),
                             error_ms=round((float(actual)-float(planned))*1000)))
        row = dict(file=shot.name, phase=sample['phase'], **stats, **details, events=cues)
        self.samples.append(row)
        print(name, row['phase'], stats, flush=True)
        assert page.locator('#field canvas').evaluate('c=>[c.width,c.height]') == [560, 800]
        return row

    def bamboo(self, page, jump):
        page.set_viewport_size(VIEW)
        page.evaluate(PROBE)
        for start in self.times:
            jump(start, training=False, debug=True)
            page.keyboard.down('Shift')
            page.evaluate('framesQA.length=0')
            page.wait_for_function("t=>parseFloat(document.querySelector('#beatInfo').textContent.slice(3))>=t",
                                   arg=start+3)
            page.keyboard.up('Shift')
            assert page.locator('#inspector').is_visible() and not page.locator('#panel').is_visible()
            row = self.capture(page, f'boss-{start:.3f}', start=start,
                               hud=page.locator('#inspector').inner_text(),
                               timer=page.locator('#timer').inner_text())
            assert row['events'], 'Missing F2 event sample'
            assert max(abs(e['error_ms']) for e in row['events']) < 200, row['events']
            # If the sample spans an authored accent, require its primary attack.
            for mark in table(self.dir, 'accents')[1:]:
                t = float(mark[0])
                if start+.05 < t < start+3:
                    assert any(e['planned']==t and e['kind'].lower()==mark[2]
                               for e in row['events']), f'Missing attack at {t}s'
        page.close()

    def shrine(self, page, url):
        if self.phase:
            html = replay_html(self.root)
            page.route(url, lambda route: route.fulfill(body=html, content_type='text/html; charset=utf-8'))
        page.goto(url)
        page.context.set_offline(True)
        page.wait_for_selector('#home button')
        page.evaluate(PROBE)
        page.keyboard.press('Enter')
        if self.phase:
            page.wait_for_function("""phase => window.runFrame?.enemies.some(e=>
                e.kind===2 && e.phase===phase-1 && !runFrame.reveal && e.age>=110)""",
                arg=self.phase, timeout=155000)
            page.evaluate('framesQA.length=0')
            page.wait_for_timeout(2000)
        else:
            # Fixed keyboard route through the shipping page, no loot/HP override.
            page.keyboard.down('Shift')
            page.evaluate("""() => {
                const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
                key('ArrowLeft',true)
                for(let i=0;i<11;i++) setTimeout(()=>{
                    key(i%2?'ArrowRight':'ArrowLeft',false)
                    key(i%2?'ArrowLeft':'ArrowRight',true)
                },2500+i*5000)
                setTimeout(()=>key('ArrowRight',false),55000)
                for(const t of [17,33,49])setTimeout(()=>{key('KeyX',true);key('KeyX',false)},1000*t)
            }""")
            page.wait_for_function("window.phaseQA?.includes('◆◆◆◆') || !document.querySelector('#overlay').hidden",
                                   timeout=85000)
            page.evaluate('framesQA.length=0')
            page.wait_for_timeout(4100)
            assert page.locator('#stats strong').nth(3).text_content() == '—'
        assert not page.locator('#overlay').is_visible(), 'First stage ended before capture'
        row = self.capture(page, 'shrine', hud=page.locator('#stats').inner_text())
        assert row['phase'].count('◆') == 5-(self.phase or 1)
        page.close()

    def run(self, browser, page, jump, watch, errors, url):
        def git(*args):
            return subprocess.check_output(['git', *args], cwd=self.root, text=True).strip()
        report = dict(status='failed', commit=git('rev-parse','HEAD'), changes=git('status','--short'),
                      browser=browser.version, config=self.config, errors=errors, samples=self.samples,
                      sha256={n:hashlib.sha256((self.root/'dist'/n).read_bytes()).hexdigest()
                              for n in ['index.html','sync.html']})
        try:
            subprocess.run(['node','sync/measure.js',self.dir], cwd=self.root, check=True, timeout=120)
            self.bamboo(page, jump)
            first = browser.new_page(viewport=VIEW)
            watch(first)
            self.shrine(first, url)
            assert not errors, errors[:3]
            self.gallery(report)
            report['status'] = 'ok'
        except Exception as exc:
            report['failure'] = str(exc)[:500] or type(exc).__name__
            raise
        finally:
            (self.dir/'review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf8')
            print(self.dir)

    def gallery(self, report):
        parts = ['''<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
        <title>月影千花 ｜ 驗收對照</title>
        <style>body{background:#15141e;color:#f1eade;font:16px/1.65 sans-serif;margin:2%}
        h1,h2,a{color:#f6ce8b} section{display:grid;grid-template-columns:1fr 1fr;gap:1em}
        figure{margin:0}img{width:100%}pre{white-space:pre-wrap}</style>
        <h1>月影千花 ｜ 兩關實拍</h1>''']
        def panel(folder, sample):
            path = ('' if folder==self.dir else '../'+folder.name+'/')+sample['file']
            label = (f"{folder.name}　{sample['phase']}　{sample.get('timer','')}　"
                     f"{sample['fps']} FPS　P95 {sample['p95_ms']} ms")
            return f'<figure><figcaption>{escape(label)}</figcaption><a href="{path}"><img src="{path}"></a></figure>'
        first = '種子 1 預測重播（測試包）' if self.phase else '正式頁固定按鍵'
        parts.append(f"<p>第一關採{first}。第二關採 T 跳段、可受傷、Shift。真人體感待驗收。</p>")
        parts.append('<p>'+' ｜ '.join(f'<a href="{p.name}">{p.name}</a>' for p in
                     [self.dir/'review.json', *sorted(self.dir.glob('*.csv'))])+'</p>')
        for sample in self.samples[:-1]:
            parts.append('<section>'+panel(self.dir,self.samples[-1])+panel(self.dir,sample)+'</section>')
        if self.before:
            old = json.loads((self.before/'review.json').read_text(encoding='utf8'))
            if old['browser'] != report['browser']:
                raise ValueError('Run comparison on the same browser version')
            parts.append('<h2>左為改前，右為改後</h2>')
            for a,b in zip(old['samples'],self.samples,strict=True):
                assert a['file']==b['file']
                parts.append('<section>'+panel(self.before,a)+panel(self.dir,b)+'</section>')
            import difflib
            for path in sorted(self.dir.glob('*.csv')):
                def lines(folder):
                    return (folder/path.name).read_text(encoding='utf-8-sig').splitlines()
                diff = '\n'.join(difflib.unified_diff(lines(self.before),lines(self.dir),
                                   self.before.name,self.dir.name,n=0,lineterm=''))
                parts.append(f'<h2>{path.name}</h2><pre>{escape(diff) or "資料相同"}</pre>')
        (self.dir/'index.html').write_text(''.join(parts)+'</html>', encoding='utf8')
