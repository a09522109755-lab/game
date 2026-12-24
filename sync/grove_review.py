"""Capture the production road, with normal damage, through the first Boss phrase."""
import json
from review import VIEW, PROBE, measure


def capture(page, folder, errors):
    folder.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size(VIEW)
    page.evaluate(PROBE)
    page.evaluate("""() => {
        window.resourcesQA = () => ['life','bombs','score','graze','focus'].map(
            id => document.getElementById(id).textContent)
        window.carryQA = []
        new MutationObserver(()=>carryQA.push(resourcesQA())).observe(
            document.querySelector('#track'),{childList:true})
    }""")
    page.click('#stage')
    page.wait_for_selector('#game:visible')
    page.keyboard.down('Shift')
    frames, samples = [], []

    def wait(t, i=0):
        page.wait_for_function("([t,i])=>starts.length>i && src.context.getOutputTimestamp().contextTime-starts[i][1]>=t",
                               arg=[t, i], timeout=12000)

    def snap(name):
        samples.append([name, page.locator('#timer').text_content(), page.evaluate('resourcesQA()')])
        page.screenshot(path=folder/(name+'.png'))

    # Same stationary, three-cast input in both builds. Exclude screen capture gaps.
    for t, action in [(1.58,'flute'), (4.82,'answer'), (8.65,'bells'), (11.50,'lift'),
                      (11.75,'strike'), (12.20,'ring'), (13.62,'aim'), (14,'x'),
                      (15,'F2'), (21,'F2'), (21.7,'x'), (23.21,'drop'), (26.88,'chimes'),
                      (28.42,'duo'), (32,'rest'), (34.74,'ensemble'), (38.27,'bass'),
                      (39.4,'x'), (41.74,'cross'), (42.3,'F2'), (45.4,'F2'),
                      (46.42,'air'), (50.77,'peak'), (53.96,'pluck'), (54.19,'stroke'),
                      (54.64,'release'), (58.92,'mist')]:
        wait(t)
        if action in ('x', 'F2'):
            page.keyboard.press(action)
            continue
        group = page.evaluate('framesQA')
        if len(group)>1:
            offset = (frames[-1] if frames else 0)-group[0]
            frames.extend(f+offset for f in group[bool(frames):])
        snap(action)
        page.evaluate('framesQA.length=0')
    events = page.evaluate('[...cuesQA]')
    page.wait_for_selector('#skip:visible')
    carry = page.evaluate('resourcesQA()')
    wait(3.95, 1)
    snap('arrival')
    wait(2.12, 2)
    snap('boss')
    streams = page.evaluate('starts')
    stats = measure(frames)
    delta = [round((float(e.split()[-1])-float(e.split()[-3]))*1000) for e in events]
    report = dict(streams=streams, samples=samples, stats=stats, events=events,
                  max_error_ms=max(map(abs, delta)), carry=carry, errors=errors)
    (folder/'grove.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print(stats, carry, len(delta), report['max_error_ms'], errors)
    assert len(streams)==3 and abs(streams[1][0]-6.4)<.001 and streams[2][2]==0
    assert page.evaluate('carryQA.at(-1)')==carry and carry[1]=='—'
    assert not errors and report['max_error_ms']<200
