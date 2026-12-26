"""Reuse the offline test server and sampler. Never ship test inputs."""
import json
from review import VIEW, PROBE, measure


def verify(root, page, base, folder, retry):
    folder.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size(VIEW)
    url = base+'/campaign.html'
    # Exercise the actual self-contained distribution before the test-only replay.
    page.goto(url)
    page.context.set_offline(True)
    page.wait_for_selector('#home button')
    page.screenshot(path=folder/'title.png')
    page.keyboard.press('Enter')
    page.keyboard.down('Shift')
    page.wait_for_function("document.querySelector('#fire').textContent.includes('集中')")
    page.keyboard.press('x')
    page.keyboard.press('Escape')
    assert page.locator('#stats strong').nth(3).text_content()=='◆◆'
    page.locator('#choices button').nth(1).click()
    assert page.locator('#stats strong').nth(3).text_content()=='◆◆◆'
    page.keyboard.up('Shift')
    page.keyboard.press('Escape')
    page.locator('#choices button').last.click()
    page.context.set_offline(False)
    page.goto(base+'/test-replay.html',timeout=30000)
    page.wait_for_selector('#field canvas',state='attached')
    page.context.set_offline(True)
    page.evaluate("""() => {
        window.sources=[]
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
            const e={time:args[0],duration:this.buffer.duration}
            sources.push(e)
            this.addEventListener('ended',()=>e.ended=this.context.currentTime)
            return start.apply(this,args)
        }
        window.field=document.querySelector('#field canvas')
    }""")
    def snap(name):
        print(name,page.evaluate('sample(runFrame)'),flush=True)
        page.screenshot(path=folder/(name+'.png'))
    def wait(condition,timeout=80000):
        page.wait_for_function(condition,timeout=timeout)
    def profile():
        return page.evaluate("JSON.parse(localStorage.getItem('tsukikage.v1'))")
    if retry:
        page.evaluate(PROBE)
        page.evaluate('window.quick=true')
    page.keyboard.press('Enter')
    wait('window.runFrame?.time>800')
    snap('shrine')
    if not retry:
        wait('runFrame.enemies.some(e=>e.dash?.ticks>=18 && e.dash.ticks<55)')
        snap('parasol')
    wait('runFrame.enemies.some(e=>e.kind===2 && e.phase===3 && !runFrame.reveal && e.age>120)',150000)
    snap('fox')
    wait("document.body.dataset.scene==='crossing'")
    first=page.evaluate('sample(runFrame)')
    saved=profile()
    assert saved['clears']==1 and saved['unlocked']>=2
    page.wait_for_timeout(1380)
    snap('crossing')
    if retry:
        page.keyboard.press('Escape')
        wait("document.body.dataset.scene==='hold'")
        page.keyboard.press('Escape')
        page.keyboard.press('Enter')
    wait("window.runFrame.track==='stage'")
    entry=page.evaluate('entries[1]')
    assert all(first[k]==entry[k] for k in ('power','level','score','graze'))
    assert (entry['life'],entry['x'])==(max(first['life'],3),max(first['x'],2))
    assert entry['skill']=='花符・千櫻結界' and entry['bullets']==0 and not entry['cast']
    assert page.evaluate("field===document.querySelector('#field canvas')")
    snap('grove')
    if retry:
        retry_check(page,wait,snap,profile,entry,saved,folder)
        return
    wait('runFrame.time>=2070')
    snap('ensemble')
    wait('runFrame.clock>=44.7')
    snap('drum')
    wait('runFrame.clock>=57.9')
    snap('mist')
    wait('runFrame.arrival?.elapsed>3.7')
    snap('arrival')
    wait("runFrame.track==='boss' && runFrame.clock>2")
    snap('boss')
    for t,name in [(28,'beat'),(79,'curve'),(123,'suite'),(180,'card'),(195,'duel'),(209,'finale')]:
        wait(f'runFrame.clock>={t}')
        snap(name)
    wait('runFrame.outro?.elapsed>1.8')
    snap('outro')
    wait("document.body.dataset.scene==='end'")
    snap('clear')
    data=page.evaluate('({entries,phases,sources,result:sample(runFrame),report:document.querySelector("#content").innerText})')
    data.update(checkpoint=first,shrineSave=saved,finalSave=profile())
    (folder/'journey.json').write_text(json.dumps(data,indent=2,ensure_ascii=False))
    print(data,flush=True)
    assert [p['part'] for p in data['phases']]==list(range(7))
    for p,t in zip(data['phases'][1:],[13.135,24.495,69.95,104.04,175.05,182.15]):
        assert abs(p['audio']-t)<.2
    assert len(data['entries'])==3 and data['entries'][2]['score']>=first['score']
    assert page.evaluate('runFrame.won && !runFrame.training && runFrame.defeated')
    assert page.evaluate("field===document.querySelector('#field canvas')")
    assert profile()['campaignClears']==1 and profile()['coins']==saved['coins']+data['result']['coins'] > saved['coins']
    assert profile()['campaignBest']==data['result']['score']
    road,arrival,boss,tail=data['sources'][-4:]
    assert all(s['ended']<road['time'] for s in data['sources'][:-4])
    assert abs(road['duration']-60.0135)<.001 and arrival['duration']==6.4
    assert boss['duration']>227 and tail['duration']==4.5
    page.locator('#choices button').last.click()
    assert page.locator('#title').is_visible()


def retry_check(page,wait,snap,profile,entry,saved,folder):
    """Use real X and pause, then stop dodging so normal bullets cause failure."""
    bank=saved['coins']
    def match(n):
        wait(f"entries.length==={n} && runFrame.track==='stage'")
        assert page.evaluate("entries.at(-1)")==entry
        assert profile()['coins']==bank and profile()['clears']==1
        assert not profile().get('campaignClears')
    page.keyboard.press('x')
    wait("!!runFrame.effects.ultimate")
    page.keyboard.press('Escape')
    frozen=page.evaluate('[runFrame.time,runFrame.effects.ultimate.remaining,runFrame.audioAt]')
    page.wait_for_timeout(390)
    assert page.evaluate('[runFrame.time,runFrame.effects.ultimate.remaining,runFrame.audioAt]')==frozen
    assert page.evaluate('runFrame.bombs')==entry['x']-1
    page.keyboard.press('Escape')
    wait(f'runFrame.time>{frozen[0]+54}')
    snap('senka')
    page.keyboard.press('Escape')
    page.evaluate('window.manual=true')
    page.locator('#choices button').nth(1).click()
    match(3)
    page.keyboard.down('Shift')
    # Fixed inputs and no screenshots inside the two sampling windows.
    for start in (4,34.12):
        wait(f'runFrame.clock>={start} || !!runFrame.over')
        if page.evaluate('!!runFrame.over'):
            break
        page.evaluate('framesQA.length=0')
        wait(f'runFrame.clock>={start+5} || !!runFrame.over')
        print('stage fps',start,measure(page.evaluate('framesQA')),flush=True)
    wait("document.body.dataset.scene==='end'||!!runFrame.arrival")
    if page.evaluate('!!runFrame.arrival'):
        count=page.evaluate('runFrame.bombs')
        page.keyboard.press('x')
        page.keyboard.press('Space')
        wait("runFrame.track==='boss'")
        assert page.evaluate('runFrame.bombs')==count
        wait("document.body.dataset.scene==='end'",120000)
    page.keyboard.up('Shift')
    assert page.evaluate("!runFrame.won && !runFrame.life && !runFrame.training")
    snap('loss')
    lost=page.evaluate('sample(runFrame)')
    assert lost['coins']>0
    bank+=lost['coins']
    attempts=page.evaluate('entries.length')
    page.locator('#choices button').first.click()
    match(attempts+1)
    snap('retry')
    page.keyboard.press('Escape')
    page.locator('#choices button').last.click()
    wait("document.body.dataset.scene==='home' && sources.every(s=>s.ended!=null)")
    assert profile()['campaignBest']==lost['score']
    page.context.set_offline(False)
    page.goto(page.url.replace('test-replay.html','campaign.html'))
    page.wait_for_selector('#home button')
    assert profile()['coins']==bank and profile()['campaignBest']==lost['score']
    # Spend the actual loss payout on the shipping page. Re-open before
    # the next run to rule out a cosmetic-only or memory-only purchase.
    page.locator('[data-skill="lives"]').click()
    assert profile()['coins']==bank-150 and profile()['skills']['lives']==1
    page.screenshot(path=folder/'purchase.png')
    page.reload()
    page.wait_for_selector('#home button')
    assert profile()['coins']==bank-150
    page.keyboard.press('Enter')
    page.wait_for_selector('#play:visible')
    assert page.locator('#stats strong').nth(2).inner_text()=='♥'*6
    print('retry OK',entry,lost,flush=True)
