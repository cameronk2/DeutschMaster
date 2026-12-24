import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
U='http://localhost:4303/'
HOOK="""window.__p=[];const op=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const e={rate:0,dur:0,ended:false,pitch:null};window.__p.push(e);this.addEventListener('ended',()=>{e.ended=true},{once:true});setTimeout(()=>{e.rate=+this.playbackRate.toFixed(3);e.dur=+(this.duration||0).toFixed(2);e.pitch=this.preservesPitch},60);return op.call(this)};window.__d=[];const os=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{window.__d.push(u.text);os(u)};"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--autoplay-policy=user-gesture-required']);c=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);await c.add_init_script(HOOK);p=await c.new_page();p.on('pageerror',lambda e:print('ERR',e));p.on('console',lambda m:print('CONSOLE',m.text) if m.type=='error' else None)
        R=lambda:p.evaluate('window.__p');clr=lambda:p.evaluate('window.__p=[];window.__d=[]')
        await p.goto(U);await p.get_by_text('Get started').tap();await p.get_by_text('Continue').tap();await p.get_by_text('Play a sentence').tap();await p.wait_for_timeout(1500);print('welcome',await R(),'device',await p.evaluate('window.__d'));await p.get_by_text('Skip and start at A2').tap();await p.wait_for_timeout(500)
        await clr();await p.goto(U+'#/lesson/a1-1/words1');await p.locator('.pbody').wait_for();await p.wait_for_timeout(2200);print('auto word',await R(),await p.evaluate('window.__d'))
        await clr();await p.get_by_label('Play slowly').first.tap();await p.wait_for_timeout(300);print('slow',await R())
        await clr();await p.goto(U+'#/lesson/a1-1/reading');await p.locator('.pbody').wait_for();await p.get_by_label('Listen to the text').tap();await p.wait_for_timeout(9000);print('reading clips played in sequence',len(await R()),await p.evaluate('window.__d'))
        await p.locator('[data-w]').get_by_text('Hamburg',exact=True).count()
        await clr();await p.goto(U+'#/lesson/a1-1/listening');await p.locator('.pbody').wait_for();await p.wait_for_timeout(1500)
        print('listening',await R())
        await clr();await p.goto(U+'#/talk/restaurant');await p.get_by_text('Start the conversation').tap();await p.wait_for_timeout(2500);print('talk',await R(),await p.evaluate('window.__d'))
        await c.set_offline(True);await clr();await p.goto(U+'#/lesson/a1-1/words1');await p.wait_for_timeout(1500);print('offline',await R(),await p.evaluate('window.__d'));await c.set_offline(False)
        await p.goto(U+'#/downloads');await p.wait_for_timeout(700);print((await p.inner_text('.screen')).replace('\n',' | ')[:900])
        await b.close()
s=subprocess.Popen(['python3','-m','http.server','4303','-d',sys.argv[1] if len(sys.argv)>1 else 'dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally: s.terminate()
