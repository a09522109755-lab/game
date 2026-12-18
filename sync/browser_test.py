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
    def jump(t,track='boss',survival=False,layer='all'):
        page.keyboard.press('t')
        page.select_option('#which',track)
        page.locator('#seconds').fill(str(t))
        page.locator('#training').check()
        page.locator('#survival').set_checked(survival)
        page.select_option('#layer',layer)
        page.locator('#actions button').first.click()
        page.wait_for_function("!document.querySelector('#panel').open")
        page.wait_for_timeout(300)
        assert abs(page.evaluate('starts.at(-1)[2]')-t)<.002
    if args.full:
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
        page.wait_for_selector('#panel[open]',timeout=205000)
        data=page.evaluate('stats')
        print('Phase stamps',data)
        assert len(data)==7 and '終曲落幕' in page.locator('#heading').text_content()
    else:
        page.click('#boss')
        page.wait_for_selector('#game:visible')
        page.wait_for_timeout(350)
        page.keyboard.press('x')
        page.wait_for_timeout(120)
        assert len(page.locator('#bombs').text_content())==3
        page.keyboard.press('Escape')
        timer=page.locator('#timer')
        frozen=timer.text_content()
        page.wait_for_timeout(400)
        assert timer.text_content()==frozen
        page.keyboard.press('Escape')
        page.wait_for_timeout(300)
        assert timer.text_content()!=frozen
        page.keyboard.press('Escape')
        page.locator('#actions button').nth(1).click()
        page.wait_for_timeout(350)
        assert page.evaluate('starts.at(-1)[2]')==0
        page.keyboard.press('t')
        page.locator('#offset').fill('50')
        page.keyboard.press('Escape')
        assert page.evaluate("JSON.parse(localStorage.getItem('tsukikage.sync31')).offset")==50
        for at in [1.82,13.135,24.495,69.95,104.04,175.05,182.15,188.4]:
            jump(at)
        page.wait_for_function('starts.at(-1)[2]===182.15')
        assert not page.locator('#panel').is_visible()
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.keyboard.press('F2')
        assert page.locator('#inspector').is_visible()
        jump(24.1,layer='hat')
        page.wait_for_timeout(950)
        assert '峰值 0' in page.locator('#counts').text_content()
        jump(24.1,layer='kick')
        page.wait_for_timeout(900)
        assert '峰值 16' in page.locator('#counts').text_content()
        jump(188.4,survival=True)
        page.wait_for_selector('#panel[open]')
        assert '生存比較完成' in page.locator('#heading').text_content()
        page.locator('#actions button').last.click()
        jump(59.2,'stage')
        page.wait_for_timeout(1500)
        assert page.locator('#track').text_content().startswith('Ritual')
        assert page.evaluate("localStorage.getItem('tsukikage.v1')")is None
    assert not errors, errors[:3]
    browser.close()
    server.shutdown()
    print('Offline browser playback OK')
