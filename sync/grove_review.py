"""Capture the production road, with normal damage, through the first Boss phrase."""
import json
from review import VIEW, PROBE, measure


def capture(page, folder, errors, screenshots=True):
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
        if screenshots:
            page.screenshot(path=folder/(name+'.png'))

    # Keep the three casts. Sidestep the second visible rush and return after it passes.
    for t, action in [(1.58,'flute'), (4.82,'answer'), (8.65,'bells'), (11.50,'lift'),
                      (11.75,'strike'), (12.20,'ring'), (13.62,'aim'), (14,'x'),
                      (15,'F2'), (21,'F2'), (21.7,'x'), (23.21,'drop'), (26.88,'chimes'),
                      (28.42,'duo'), (32,'rest'), (34.74,'ensemble'), (38.27,'bass'),
                      (39.4,'x'), (41.74,'cross'), (42.3,'F2'), (44.9,'left'), (45.3,'stop'), (45.4,'F2'),
                      (46.42,'air'), (46.8,'right'), (47.2,'stop'), (50.77,'peak'), (53.96,'pluck'), (54.19,'stroke'),
                      (54.64,'release'), (58.92,'mist')]:
        wait(t)
        if action in ('left','right','stop'):
            if action=='stop':
                page.keyboard.up('ArrowLeft')
                page.keyboard.up('ArrowRight')
            else:
                page.keyboard.down('Arrow'+action.title())
            continue
        if action in ('x', 'F2'):
            page.keyboard.press(action)
            continue
        if not screenshots:
            if action=='mist':
                frames = page.evaluate('framesQA')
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


def poses(page, folder):
    """Copy battle frames in-page. Do not stall a short strike to encode a screenshot."""
    import base64
    folder.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size(VIEW)
    page.click('#stage')
    page.wait_for_selector('#game:visible')
    page.keyboard.down('Shift')
    page.evaluate("""()=>{
        const cues = {flute:2.91, bells:8.01, drum:11.735, lute:13.81}
        const canvas = document.querySelector('#field canvas')
        const targets = Object.entries(cues).flatMap(([name,t])=>
            [-.18,.02,.45].map((dt,i)=>[name+i,t+dt]))
        window.phasesQA=[]
        function capture(){
            const sec = parseFloat(document.querySelector('#timer').textContent.slice(3))
            if(sec>=targets[0][1]){
                const [id,planned] = targets.shift()
                const frame=document.createElement('canvas')
                frame.width=canvas.width
                frame.height=canvas.height
                frame.getContext('2d').drawImage(canvas,0,0)
                phasesQA.push({id,planned,sec,frame})
            }
            if(targets.length)requestAnimationFrame(capture)
        }
        requestAnimationFrame(capture)
    }""")
    page.wait_for_function('phasesQA.length===12', timeout=34000)
    page.keyboard.press('Escape')
    samples = page.evaluate('phasesQA.map(({id,planned,sec})=>({id,planned,sec}))')
    for i, sample in enumerate(samples):
        url = page.evaluate('i=>phasesQA[i].frame.toDataURL()', i)
        (folder/(sample['id']+'.png')).write_bytes(base64.b64decode(url.split(',')[1]))
    (folder/'poses.json').write_text(json.dumps(samples, indent=2))
    print(samples)
    assert max(s['sec']-s['planned'] for s in samples)<.16


def journey(page, jump, folder):
    """One natural handoff and seven phrases. Invulnerable, no skips or casts."""
    folder.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size(VIEW)
    page.screenshot(path=folder/'menu.png')
    jump(0, 'stage')
    page.keyboard.down('Shift')
    shots = [
        [(12,'drum'), (34.7,'duo'), (51,'peak')],
        [(4,'arrival')],
        [(2,'intro'), (26,'drop'), (79,'curve'), (123,'suite'), (177,'rest'),
         (184,'opening'), (196,'climax'), (209,'final')],
        [(2,'outro')]
    ]
    for i, stream in enumerate(shots):
        for t, name in stream:
            page.wait_for_function("""([t,i]) => starts.length>i &&
                src.context.getOutputTimestamp().contextTime-starts[i][1]>=t""",
                arg=[t,i], timeout=68000)
            print(name, page.locator('#timer').text_content(),
                  page.locator('#signal').text_content(), flush=True)
            page.screenshot(path=folder/(name+'.png'))


def ensemble(page, folder, jump, errors):
    """Time the score without PNG encoding, then photograph the same passage."""
    folder.mkdir(parents=True,exist_ok=True)
    page.set_viewport_size(VIEW)
    page.evaluate(PROBE)
    results=[]
    for mode in ('spread','focus','photos'):
        jump(45,'stage',loadout=(5,3,315),training=False,debug=mode!='photos')
        if mode=='focus':
            page.keyboard.down('Shift')
        def wait(t):
            page.wait_for_function("t=>parseFloat(document.querySelector('#timer').textContent.slice(3))>=t",arg=t,timeout=16000)
        if mode=='photos':
            for t in (48.9,51.67,54.23,55.22,56.85,58.5):
                wait(t)
                page.screenshot(path=folder/(str(t)+'.png'))
            break
        wait(47.585)
        page.evaluate('framesQA.length=0;cuesQA.clear()')
        wait(56.51)
        result=measure(page.evaluate('framesQA'))
        cues=page.evaluate('[...cuesQA]')
        delta=[abs(float(s.split()[-1])-float(s.split()[-3])) for s in cues]
        result.update(mode=mode,events=len(cues),maxErrorMs=round(1000*max(delta)))
        print(result,flush=True)
        assert not errors and result['maxErrorMs']<200
        results.append(result)
        page.keyboard.up('Shift')
    (folder/'ensemble.json').write_text(json.dumps(results,indent=2))
