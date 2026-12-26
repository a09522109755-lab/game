"""Optional end-to-end test, run after npm run build:sync. Requires Python Playwright."""
import argparse
import functools
import http.server
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--hall', type=Path, help='verify lobby, old save, purchases and max stats')
mode.add_argument('--campaign', type=Path, help='real-time two-stage damage-enabled input replay')
mode.add_argument('--campaign-retry', type=Path, help='exercise the handoff, defeat and retries')
mode.add_argument('--journey', type=Path, help='capture the entire stage and boss in real time, training only')
mode.add_argument('--full', action='store_true', help='play the entire boss track in real time')
mode.add_argument('--finale', action='store_true', help='play the Lv.5 finale, pause during the coda and resume')
mode.add_argument('--screenshots', type=Path, help='verify the visible sprite and save Chromium screenshots')
mode.add_argument('--ensemble',type=Path,help='compare the climax under maximum spread and focus')
mode.add_argument('--grove', type=Path, help='capture a damage-enabled continuous road and its handoff')
mode.add_argument('--grove-fps', type=Path, help='same continuous inputs and F2 windows without PNG capture')
mode.add_argument('--grove-poses', type=Path, help='capture unscaled native canvases at four attack cues')
mode.add_argument('--waves', type=Path, help='observe the unbroken finale and one full reprise, training only')
mode.add_argument('--review', metavar='RUN', help='record both games under test-results/RUN')
parser.add_argument('--compare', metavar='RUN', help='compare with a completed review')
parser.add_argument('--at', nargs='+', type=float, help='up to 7 Boss seek times in seconds')
parser.add_argument('--replay-phase', type=int, choices=range(1, 5),
                    help='use the test-only seeded shrine replay for this spell')
args = parser.parse_args()
if not args.review and (args.compare or args.at or args.replay_phase):
    parser.error('--compare, --at and --replay-phase require --review')
if not __debug__:
    parser.error('assertions must be enabled')
root = Path(__file__).resolve().parents[1]
if args.review:
    from review import Review
    review = Review(root, args)
class LocalGame(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/test-replay.html' and (args.campaign or args.campaign_retry):
            from review import replay_html
            data=replay_html(root,campaign=True)
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()


handler = functools.partial(LocalGame, directory=str(root / 'dist'))
with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':1280, 'height':720})
    page.set_default_timeout(8000)
    errors = []
    def watch(target):
        target.on('pageerror', lambda err: errors.append(str(err)[:300]))
        target.on('console', lambda msg: errors.append(msg.text[:300]) if msg.type == 'error' else None)
        target.on('requestfailed', lambda req: errors.append(f'{req.method} {req.url[:100]} {req.failure}'))
        target.on('response', lambda res: errors.append(f'{res.status} {res.url[:100]}') if res.status >= 400 else None)
    watch(page)
    page.add_init_script('''window.starts=[];
      const play=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...a){
        starts.push([this.buffer.duration,...a]);window.src=this;return play.apply(this,a)
      }''')
    base=f'http://127.0.0.1:{server.server_port}'
    if args.hall:
        from hall_review import verify
        verify(page,base,args.hall)
        assert not errors,errors[:3]
        browser.close()
        server.shutdown()
        raise SystemExit(0)
    if args.campaign or args.campaign_retry:
        from campaign_review import verify
        verify(root,page,base,args.campaign or args.campaign_retry,bool(args.campaign_retry))
        assert not errors, errors[:3]
        print('Campaign browser OK')
        browser.close()
        server.shutdown()
        raise SystemExit(0)
    page.goto(base+'/sync.html')
    # Force all decoding and subsequent playback to use the embedded assets.
    page.context.set_offline(True)
    def jump(t,track='boss',survival=False,layer='all',preset='duet',loadout=None,short=False,training=True,debug=None):
        page.keyboard.press('t')
        page.select_option('#which',track)
        page.select_option('#preset',preset)
        page.locator('#shortFinale').set_checked(short)
        if loadout:
            for field,value in zip(('lives','uses','initial'),loadout):
                page.locator('#'+field).fill(str(value))
        page.locator('#seconds').fill(str(t))
        page.locator('#training').set_checked(training)
        if debug is not None:
            page.locator('#debug').set_checked(debug)
        page.locator('#survival').set_checked(survival)
        page.select_option('#layer',layer)
        page.locator('#actions button').first.click()
        page.wait_for_function("!document.querySelector('#panel').open")
        page.wait_for_timeout(300)
        assert abs(page.evaluate('starts.at(-1)[2]')-t)<.002
    if args.review:
        review.run(browser, page, jump, watch, errors, f'http://127.0.0.1:{server.server_port}/index.html')
    elif args.ensemble:
        from grove_review import ensemble
        ensemble(page,args.ensemble,jump,errors)
    elif args.grove_poses:
        from grove_review import poses
        poses(page, args.grove_poses)
    elif args.grove or args.grove_fps:
        from grove_review import capture
        capture(page, args.grove or args.grove_fps, errors, screenshots=bool(args.grove))
    elif args.waves:
        # Visual inspection only. No claim about dodging is based on this run.
        from review import PROBE, VIEW, measure
        import json
        args.waves.mkdir(parents=True, exist_ok=True)
        page.set_viewport_size(VIEW)
        page.evaluate(PROBE)
        jump(179, loadout=(5,3,0), training=True, debug=True)
        page.keyboard.down('Shift')
        samples, stats = [], []
        for t in (181.85,183.35,189.45,194.7,199.4,204.6,206.1,209.35,212,214.1,214.95,217.4,
                  220.7,226.6,228.7,231.95,237.9,241,249.95,250.35):
            page.wait_for_function('t=>src.context.getOutputTimestamp().contextTime-starts[0][1]+179>=t',
                                   arg=t,timeout=12000)
            assert len(page.evaluate('starts'))==1
            samples.append([t,page.locator('#timer').text_content(),page.locator('#events').text_content()])
            frames = page.evaluate('framesQA')
            if frames and frames[-1]-frames[0]>1000:
                stats.append(dict(end=t,**measure(frames)))
            page.screenshot(path=args.waves/f'{t:.2f}.png')
            page.evaluate('framesQA.length=0')
        assert page.evaluate('src.loop') and sum(s['frames'] for s in stats)>1000
        (args.waves/'fps.json').write_text(json.dumps(stats))
        (args.waves/'waves.json').write_text(json.dumps(samples,ensure_ascii=False))
    elif args.screenshots:
        # Real browser captures of the offline build. Compare the visible playfield
        # to the checked-in sprite, including after a natural arrival transition.
        import base64
        folder = args.screenshots
        folder.mkdir(exist_ok=True, parents=True)
        page.set_viewport_size({'width': 980, 'height': 800})
        def capture(name):
            page.screenshot(path=str(folder / (name+'.png')))
            print(name, page.locator('#timer').text_content())
        def prepare_reference():
            # Decode before starting playback. Encoding a full screenshot or
            # uploading the PNG first can move the actor out of the idle ROI.
            png = base64.b64encode((root/'sync/shamisen-sprite.png').read_bytes()).decode()
            page.evaluate("""async png => {
              const im=new Image()
              im.src='data:image/png;base64,'+png
              await im.decode()
              const ref=document.createElement('canvas')
              ref.width=ref.height=130
              const c=ref.getContext('2d')
              c.imageSmoothingQuality='high'
              c.drawImage(im,0,0,130,130)
              const pixels=c.getImageData(0,0,130,130).data
              // Allow 20 colour levels per channel on average for hit flashes
              // and differences between GPU and CPU image resampling.
              const samples=[]
              for(let y=1;y<130;y+=4)for(let x=1;x<130;x+=4){
                const i=(y*130+x)*4
                if(pixels[i+3]>250)samples.push([i,(y*560+x)*4])
              }
              window.matchIdleQA=()=>{
                const field=document.querySelector('#field canvas').getContext('2d')
                const frame=field.getImageData(0,0,560,800).data
                if(samples.length<100)return 0
                let best=0
                for(let y=53;y<=104;y++)for(let x=200;x<=258;x++){
                  let count=0
                  for(const [a,b] of samples){
                    const k=b+4*(x+560*y)
                    if(Math.abs(pixels[a]-frame[k])+Math.abs(pixels[a+1]-frame[k+1])+
                       Math.abs(pixels[a+2]-frame[k+2])<60)count++
                  }
                  best=Math.max(count,best)
                }
                return best/samples.length
              }
            }""",png)
        def verify_sprite():
            match = page.evaluate("matchIdleQA()")
            print('Visible sprite match', match)
            assert match>.85
        prepare_reference()
        page.click('#boss')
        page.wait_for_selector('#game:visible')
        page.wait_for_timeout(150)
        verify_sprite()
        capture('idle')
        assert page.locator('#life').text_content()=='♥♥♥♥♥'
        assert page.locator('#bombs').text_content()=='◆◆◆'
        page.wait_for_timeout(2450)
        capture('battle')
        jump(59.3,'stage')
        page.wait_for_selector('#skip:visible')
        page.wait_for_timeout(3850)
        capture('arrival')
        page.wait_for_selector('#skip',state='hidden')
        page.wait_for_function("starts.at(-1)[0]>200")
        page.wait_for_timeout(120)
        verify_sprite()
        for name,t in [('pluck',1.65),('kick',24.30),('suite',116.15),('finale',206.3)]:
            jump(t)
            capture(name)
    elif args.finale:
        page.evaluate('''() => {
          window.hpText='';
          const draw=CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText=function(str,x,y,...rest){
            if(x===546&&y===25)window.hpText=str;
            return draw.apply(this,[str,x,y,...rest])
          }
        }''')
        jump(182.15,short=True)
        page.wait_for_function("hpText.includes('/ 380')")
        page.keyboard.press('Escape')
        page.locator('#actions button').last.click()
        page.click('#finale')
        page.wait_for_selector('#game:visible')
        assert 'Lv.5' in page.locator('#focus').text_content()
        assert abs(page.evaluate('starts[1][2]')-175.05)<.001
        page.keyboard.down('Shift')
        page.wait_for_function("hpText.includes('/ 2660')",timeout=12000)
        # Standing still for the entire finale is lethal with five lives.
        # Use the three starting casts against the first two acts and the gates.
        for elapsed in (11, 19, 28):
            page.wait_for_function("t=>src.context.getOutputTimestamp().contextTime-starts[1][1]>=t",
                                   arg=elapsed,timeout=15000)
            page.keyboard.press('x')
            page.wait_for_function("document.querySelector('#skillTime').textContent.includes('千櫻結界')")
        page.wait_for_function("starts.length===3 && starts[2][0]===4.5",timeout=35000)
        page.wait_for_timeout(1000)
        page.keyboard.press('Escape')
        frozen=page.locator('#timer').text_content()
        assert '落幕' in frozen
        assert not page.locator('#marks i, #beats .on').count()
        assert '尾聲' in page.locator('#bar').text_content()
        page.wait_for_timeout(400)
        assert page.locator('#timer').text_content()==frozen
        page.keyboard.press('Escape')
        page.wait_for_selector('#panel[open]')
        assert '終曲落幕' in page.locator('#heading').text_content()
        assert '終式作戰' in page.locator('#report').text_content()
        assert page.evaluate("starts.length===4 && starts[3][0]===4.5 && starts[3][2]>0")
        print(page.locator('#report').text_content())
    elif args.full or args.journey:
        page.evaluate('''() => {
          window.stats=[];
          const draw=CanvasRenderingContext2D.prototype.fillText
          CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...rest){
            if(y===25&&x===14&&src.buffer.duration>180&&stats.at(-1)?.[0]!==s)
              stats.push([s,src.context.getOutputTimestamp().contextTime-starts.at(-1)[1]])
            return draw.apply(this,[s,x,y,...rest])
          }
        }''')
        if args.journey:
            from grove_review import journey
            journey(page, jump, args.journey)
        else:
            jump(0)
            page.keyboard.down('Shift')
        page.wait_for_selector('#panel[open]',timeout=270000)
        if args.journey:
            page.screenshot(path=args.journey/'result.png')
            assert len(page.evaluate('starts'))==4
        data=page.evaluate('stats')
        print('Phase stamps',data)
        print('Result',page.locator('#report').text_content(),page.evaluate('starts'))
        assert len(data)==7 and '終曲落幕' in page.locator('#heading').text_content()
        assert all(abs(actual-planned)<.2 for (_,actual),planned in zip(data[1:],[13.135,24.495,69.95,104.04,175.05,182.15]))
        assert abs(page.evaluate('starts.at(-1)[0]')-4.5)<.002
    else:
        page.keyboard.press('ArrowDown')
        page.keyboard.press('ArrowDown')
        assert page.evaluate("document.activeElement.id==='boss'")
        page.keyboard.press('z')
        page.wait_for_selector('#game:visible')
        assert page.locator('#track').text_content().startswith('Ritual')
        page.keyboard.down('Shift')
        focus=page.locator('#focus')
        page.wait_for_function("document.querySelector('#focus').textContent.includes('集中射擊')")
        for key in ('Escape','t'):
            page.keyboard.press(key)
            page.wait_for_selector('#panel[open]')
            page.keyboard.press('Escape')
            page.wait_for_timeout(200)
            assert '集中射擊' in focus.text_content()
        page.keyboard.press('Escape')
        page.keyboard.up('Shift')
        page.keyboard.press('Escape')
        page.wait_for_function("document.querySelector('#focus').textContent.includes('自動散射')")
        page.keyboard.down('Shift')
        page.wait_for_function("document.querySelector('#focus').textContent.includes('集中射擊')")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.wait_for_selector('#panel[open]')
        page.keyboard.press('Escape')
        page.wait_for_function("document.querySelector('#focus').textContent.includes('自動散射')")
        page.keyboard.up('Shift')
        page.wait_for_timeout(350)
        score_top=page.locator('#score').bounding_box()['y']
        assert page.locator('#marks i').count()==6
        assert page.locator('#section').text_content()=='1/7 段'
        page.keyboard.press('x')
        page.wait_for_timeout(120)
        assert page.locator('#score').bounding_box()['y']==score_top
        page.keyboard.press('x')
        skill=page.locator('#skillTime')
        uses=page.locator('#bombs')
        assert len(uses.text_content())==2 and '千櫻結界' in skill.text_content()
        page.wait_for_timeout(1050)
        page.keyboard.press('Escape')
        timer=page.locator('#timer')
        frozen=timer.text_content(),skill.text_content()
        page.wait_for_timeout(400)
        assert (timer.text_content(),skill.text_content())==frozen
        page.keyboard.press('Escape')
        page.wait_for_timeout(300)
        assert timer.text_content()!=frozen[0] and skill.text_content()!=frozen[1]
        page.wait_for_function("!document.querySelector('#skillTime').textContent")
        page.keyboard.press('x')
        page.wait_for_timeout(150)
        assert len(uses.text_content())==1
        page.keyboard.press('Escape')
        page.locator('#actions button').nth(1).click()
        page.wait_for_timeout(350)
        assert page.evaluate('starts.at(-1)[2]')==0
        assert not skill.text_content() and len(uses.text_content())==3
        page.keyboard.press('t')
        assert page.input_value('#preset')=='duet'
        assert page.input_value('#lives')=='5' and page.input_value('#uses')=='3'
        page.select_option('#preset','tuned')
        assert page.input_value('#lives')=='7' and page.input_value('#uses')=='4'
        page.select_option('#preset','duet')
        assert page.input_value('#lives')=='5' and page.input_value('#uses')=='3'
        assert not page.locator('#shortFinale').is_checked()
        page.locator('#offset').fill('50')
        page.keyboard.press('Escape')
        assert page.evaluate("JSON.parse(localStorage.getItem('tsukikage.sync31')).offset")==50
        for at in [1.82,13.135,24.495,69.95,104.04,175.05,182.15,188.4]:
            jump(at)
        jump(226.8)
        page.wait_for_function("document.querySelector('#timer').textContent.includes('循環')")
        assert page.evaluate("src.loop && Math.abs(src.loopStart-204.89)<.001")
        before=page.evaluate('starts.length')
        page.wait_for_timeout(550)
        assert page.evaluate('starts.length')==before
        assert not page.locator('#panel').is_visible()
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.keyboard.press('F2')
        assert page.locator('#inspector').is_visible()
        jump(24.1,layer='hat')
        page.wait_for_timeout(950)
        assert '峰值 0' in page.locator('#counts').text_content()
        for preset,count in [('original',16),('tuned',18),('standard',18),('hard',20),('encore',21),('duet',63)]:
            jump(24.1,layer='kick',preset=preset)
            page.wait_for_timeout(900)
            assert f'峰值 {count}' in page.locator('#counts').text_content()
        page.keyboard.press('x')
        page.wait_for_timeout(100)
        assert skill.text_content()
        jump(226.4,survival=True)
        assert not skill.text_content()
        page.wait_for_selector('#panel[open]')
        assert '生存比較完成' in page.locator('#heading').text_content()
        result=page.locator('#report').text_content()
        assert '剩餘生命' in result
        # Closing the editor must not fire the end-of-battle sound again.
        page.evaluate('''() => {
            const start=OscillatorNode.prototype.start
            window.tones=0
            OscillatorNode.prototype.start=function(...args){tones++;return start.apply(this,args)}
        }''')
        page.locator('#actions button').nth(1).click()
        page.keyboard.press('Escape')
        assert page.locator('#report').text_content()==result and page.evaluate('tones')==0
        page.locator('#actions button').last.click()
        def check_boss():
            page.wait_for_selector('#skip',state='hidden',timeout=9000)
            assert page.locator('#track').text_content().startswith('Ritual')
            assert page.evaluate('starts.at(-1)[0]>189 && starts.at(-1)[2]===0')
            assert len(page.locator('#life').text_content())==4
            assert len(uses.text_content())==2 and not skill.text_content()
            assert 'Lv.4' in page.locator('#focus').text_content()
        jump(59.2,'stage',loadout=(4,2,205))
        page.wait_for_selector('#skip:visible')
        assert abs(page.evaluate('starts.at(-1)[0]')-6.4)<.001
        assert not page.locator('#marks i, #beats .on').count()
        page.keyboard.press('x')
        page.wait_for_timeout(400)
        page.keyboard.press('Escape')
        frozen=timer.text_content()
        page.wait_for_timeout(400)
        assert timer.text_content()==frozen
        page.keyboard.press('Escape')
        check_boss()
        page.keyboard.press('Escape')
        retry=page.locator('#actions button').nth(1)
        assert '進場資源' in retry.text_content()
        retry.click()
        page.wait_for_function("!document.querySelector('#panel').open")
        check_boss()
        jump(58.6,'stage',loadout=(4,3,205))
        page.keyboard.press('x')
        page.wait_for_timeout(150)
        assert skill.text_content()
        page.wait_for_selector('#skip:visible')
        assert not skill.text_content()
        before=page.evaluate('starts.length')
        page.keyboard.down('Shift')
        page.keyboard.press('Space')
        page.keyboard.press('Enter')
        check_boss()
        assert page.evaluate('starts.length')==before+1
        page.wait_for_function("document.querySelector('#focus').textContent.includes('集中射擊')")
        page.keyboard.up('Shift')
        page.keyboard.press('t')
        page.locator('summary').click()
        # Neutral test image exercises local decoding, without distributing any character art.
        import base64
        png=page.evaluate("document.createElement('canvas').toDataURL().split(',')[1]")
        page.locator('#portrait').set_input_files({'name':'empty.png','mimeType':'image/png','buffer':base64.b64decode(png)})
        page.wait_for_function("document.querySelector('#artState').textContent.includes('已載入')")
        page.keyboard.press('Escape')
        page.wait_for_timeout(300)
        for track,at,caption in [('stage',23,'道中擊破'), ('boss',203.35,'本段剩餘')]:
            jump(at,track,loadout=(1,0,20),training=False)
            page.wait_for_selector('#panel[open]',timeout=12000)
            assert '挑戰失敗' in page.locator('#heading').text_content()
            assert caption in page.locator('#report').text_content()
            assert '重試本段' in page.locator('#actions button').first.text_content()
            page.locator('#actions button').last.click()
        assert page.evaluate("localStorage.getItem('tsukikage.v1')")is None
    assert not errors, errors[:3]
    browser.close()
    server.shutdown()
    print('Offline browser playback OK')
