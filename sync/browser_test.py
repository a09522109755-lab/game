"""Optional end-to-end test, run after npm run build:sync. Requires Python Playwright."""
import argparse
import functools
import http.server
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--full', action='store_true', help='play the entire boss track in real time')
parser.add_argument('--finale', action='store_true', help='play the Lv.5 finale, pause during the coda and resume')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root / 'dist'))
with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':1280, 'height':720})
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)[:150]))
    page.add_init_script('''window.starts=[];
      const play=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...a){
        starts.push([this.buffer.duration,...a]);window.src=this;return play.apply(this,a)
      }''')
    page.goto(f'http://127.0.0.1:{server.server_port}/sync.html')
    # Force all decoding and subsequent playback to use the embedded assets.
    page.context.set_offline(True)
    def jump(t,track='boss',survival=False,layer='all',preset='standard',loadout=(7,4,20),short=False):
        page.keyboard.press('t')
        page.select_option('#which',track)
        page.select_option('#preset',preset)
        page.locator('#shortFinale').set_checked(short)
        for field,value in zip(('lives','uses','initial'),loadout):
            page.locator('#'+field).fill(str(value))
        page.locator('#seconds').fill(str(t))
        page.locator('#training').check()
        page.locator('#survival').set_checked(survival)
        page.select_option('#layer',layer)
        page.locator('#actions button').first.click()
        page.wait_for_function("!document.querySelector('#panel').open")
        page.wait_for_timeout(300)
        assert abs(page.evaluate('starts.at(-1)[2]')-t)<.002
    if args.finale:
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
        page.wait_for_function("starts.length===3 && starts[2][0]===4.5",timeout=65000)
        page.wait_for_timeout(1000)
        page.keyboard.press('Escape')
        frozen=page.locator('#timer').text_content()
        assert '落幕' in frozen
        page.wait_for_timeout(400)
        assert page.locator('#timer').text_content()==frozen
        page.keyboard.press('Escape')
        page.wait_for_selector('#panel[open]')
        assert '終曲落幕' in page.locator('#heading').text_content()
        assert page.evaluate("starts.length===4 && starts[3][0]===4.5 && starts[3][2]>0")
        print(page.locator('#report').text_content())
    elif args.full:
        page.evaluate('''() => {
          window.stats=[];
          const draw=CanvasRenderingContext2D.prototype.fillText
          CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...rest){
            if(y===25&&x===14&&stats.at(-1)?.[0]!==s)
              stats.push([s,src.context.getOutputTimestamp().contextTime-starts.at(-1)[1]])
            return draw.apply(this,[s,x,y,...rest])
          }
        }''')
        jump(0)
        page.keyboard.down('Shift')
        page.wait_for_selector('#panel[open]',timeout=270000)
        data=page.evaluate('stats')
        print('Phase stamps',data)
        print('Result',page.locator('#report').text_content(),page.evaluate('starts'))
        assert len(data)==7 and '終曲落幕' in page.locator('#heading').text_content()
        assert all(abs(actual-planned)<.2 for (_,actual),planned in zip(data[1:],[13.135,24.495,69.95,104.04,175.05,182.15]))
        assert abs(page.evaluate('starts.at(-1)[0]')-4.5)<.002
    else:
        page.click('#boss')
        page.wait_for_selector('#game:visible')
        page.wait_for_timeout(350)
        page.keyboard.press('x')
        page.wait_for_timeout(120)
        page.keyboard.press('x')
        skill=page.locator('#skillTime')
        uses=page.locator('#bombs')
        assert len(uses.text_content())==3 and '千櫻結界' in skill.text_content()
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
        assert len(uses.text_content())==2
        page.keyboard.press('Escape')
        page.locator('#actions button').nth(1).click()
        page.wait_for_timeout(350)
        assert page.evaluate('starts.at(-1)[2]')==0
        assert not skill.text_content() and len(uses.text_content())==4
        page.keyboard.press('t')
        assert page.input_value('#preset')=='standard'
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
        for preset,count in [('original',16),('tuned',18),('standard',18),('hard',20)]:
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
        page.keyboard.press('x')
        page.wait_for_timeout(400)
        page.keyboard.press('Escape')
        frozen=timer.text_content()
        page.wait_for_timeout(400)
        assert timer.text_content()==frozen
        page.keyboard.press('Escape')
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
        assert page.evaluate("localStorage.getItem('tsukikage.v1')")is None
    assert not errors, errors[:3]
    browser.close()
    server.shutdown()
    print('Offline browser playback OK')
