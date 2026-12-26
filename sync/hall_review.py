"""Local, isolated storage only. Verifies the actual distributed HTML."""
from review import VIEW

def verify(page,base,folder):
    folder.mkdir(exist_ok=True,parents=True)
    page.set_viewport_size(VIEW)
    page.goto(base+'/campaign.html')
    def snap(name):
        page.wait_for_timeout(300)
        page.screenshot(path=folder/(name+'.png'))
    def profile():
        return page.evaluate("JSON.parse(localStorage.getItem('tsukikage.v1'))")
    def buy(key):
        page.locator('[data-skill="'+key+'"]').click()
    page.wait_for_selector('#home button')
    snap('start')
    buy('magnet')
    assert '不足' in page.inner_text('#feedback')
    page.locator('.heroPick').click()
    page.locator('#choices button').first.click()
    assert profile()['selectedCharacter']=='mio'
    page.evaluate("""localStorage.setItem('tsukikage.v1',JSON.stringify({
      version:1,coins:4230,best:75300,unlocked:2,skills:{attack:2},clears:1}))""")
    page.reload()
    page.set_viewport_size({'width':1280,'height':720})
    buy('bombs')
    buy('lives')
    buy('magnet')
    snap('partial')
    assert profile()['coins']==3800 and profile()['best']==75300
    page.reload()
    assert page.locator('[data-skill="magnet"]').get_attribute('data-state')=='ready'
    for key,n in [('lives',2),('bombs',1),('magnet',4),('guard',3)]:
        for _ in range(n):
            buy(key)
    assert profile()['coins']==0 and profile()['skills']['guard']==3
    buy('guard')
    assert '最高' in page.inner_text('#feedback')
    snap('max')
    page.reload()
    page.set_viewport_size(VIEW)
    page.context.set_offline(True)
    page.keyboard.press('Enter')
    page.wait_for_selector('#play:visible')
    bars=page.locator('#stats strong')
    assert bars.nth(2).inner_text()=='♥'*8 and bars.nth(3).inner_text()=='◆'*5
    snap('hud')
    page.keyboard.press('Escape')
    page.locator('#choices button').last.click()
    assert profile()['coins']==0 and profile()['skills']['attack']==2
    print('Hall OK')
