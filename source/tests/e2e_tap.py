import asyncio, subprocess, time
from playwright.async_api import async_playwright
URL='http://localhost:4197/';SH='/home/claude/shots/'
async def main():
    async with async_playwright() as pw:
        br=await pw.chromium.launch();cx=await br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True);p=await cx.new_page();p.on('pageerror',lambda e:print('PAGEERROR',e));p.on('console',lambda m:print('CONSOLE',m.text) if m.type=='error' else None)
        await p.goto(URL);await p.get_by_text('Get started').click();await p.get_by_text('Continue').click();await p.get_by_text('Skip and start at A2').click();await p.wait_for_timeout(900)
        W=lambda t,scope='.app':p.locator(scope+' [data-w]').get_by_text(t,exact=True).first
        async def card(): return (await p.locator('.wcard').inner_text()).replace('\n',' | ')
        await p.goto(URL+'#/lesson/a2-4/reading');await p.locator('.pbody').wait_for();await W('gewöhnt').scroll_into_view_if_needed();await W('gewöhnt').tap();print(await card());await p.get_by_role('button',name='Whole sentence').tap();await p.wait_for_timeout(250);await p.screenshot(path=SH+'tap1.png')
        await W('Krankenpfleger').scroll_into_view_if_needed();await W('Krankenpfleger').tap();print(await card());await p.get_by_role('button',name='Add to my words').tap();await p.wait_for_timeout(100);print(await card())
        await p.locator('.pbody h2').first.tap();print('closed',await p.locator('.wcard').count()==0)
        # separable verb
        await W('fängt').scroll_into_view_if_needed();await W('fängt').tap();print(await card());await p.wait_for_timeout(250);await p.screenshot(path=SH+'tap2.png');await p.get_by_role('button',name='Add to my words').tap();await p.keyboard.press('Escape')
        # words screen + review of a saved word outside the course
        await p.goto(URL+'#/words');await p.get_by_role('button',name='Looked up').tap();await p.wait_for_timeout(150);await p.screenshot(path=SH+'tap3.png');print((await p.inner_text('.list')).replace('\n',' | '))
        await p.goto(URL+'#/practice/review');await p.locator('.pbody').wait_for();print('review',(await p.inner_text('.pbody')).replace('\n',' | ')[:160]);await p.reload();await p.goto(URL+'#/words');await p.wait_for_timeout(400);print('kept after reload',(await p.inner_text('.list')).replace('\n',' | '))
        # other places
        for r,w in [('grammar/dative','Schlüssel'),('sounds',None)]:
            await p.goto(URL+'#/'+r);await p.wait_for_timeout(250)
            if w: await W(w).scroll_into_view_if_needed();await W(w).tap();print(r,await card())
        await p.goto(URL+'#/talk/hotel');await p.get_by_text('Start the conversation').tap();await W('Lindenhof').tap();print('name ->',await p.locator('.wcard').count());await W('Tag').tap();print('talk',await card())
        # off during tests, keyboard use
        await p.goto(URL+'#/level/B1');await p.wait_for_timeout(500);await p.get_by_text('Start the test').tap();n=0
        await p.wait_for_timeout(200);print('tappable in test before answering',await p.locator('.pbody [data-w]').count())
        await p.goto(URL+'#/grammar/modal');await p.wait_for_timeout(300);await p.locator('.de').first.focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');print('keyboard',await card())
        await cx.set_offline(True);await p.wait_for_timeout(100);await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');print('offline',await card())
        await br.close()
s=subprocess.Popen(['python3','-m','http.server','4197','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally: s.terminate()
