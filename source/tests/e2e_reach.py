import asyncio, subprocess, time
from playwright.async_api import async_playwright
U='http://localhost:4304/';SH='/home/claude/shots/'
VV="""const vv=new EventTarget();let kb=0;Object.assign(vv,{scale:1,offsetTop:0});Object.defineProperty(vv,'height',{get:()=>innerHeight-kb});Object.defineProperty(window,'visualViewport',{value:vv});window.__kb=(k,t=0)=>{kb=k;vv.offsetTop=t;vv.dispatchEvent(new Event('resize'))};"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch();c=await b.new_context(viewport={'width':402,'height':874},device_scale_factor=2,is_mobile=True,has_touch=True);await c.add_init_script(VV);p=await c.new_page();p.on('pageerror',lambda e:print('ERR',e));await p.goto(U);await p.get_by_text('Get started').tap();await p.get_by_text('Continue').tap();await p.get_by_text('Skip and start at A2').tap();await p.wait_for_timeout(500)
        B={'skill':'grammar','unit':'a2-6'};S='Ich habe seit gestern Kopfschmerzen.'
        X=[{**B,'type':'dictation','de':S,'en':'x','answers':[S]},{**B,'type':'mc','de':'der Hund','answer':'dog','options':['dog','cat','farm','story'],'vocab':{'id':'a2-6:v5','de':'Hund','art':'der','en':['dog'],'unit':'a2-6','level':'A2'}},{**B,'type':'order','en':'I have had a headache since yesterday.','answers':[S],'tokens':['seit','Ich','Kopfschmerzen','habe','gestern']},{**B,'type':'spot','tokens':['Ich','helfe','den','Mann.'],'bad':[2],'answer':'Ich helfe dem Mann.','why':'w'},{**B,'type':'gap','before':'Ich ','after':' müde.','answer':'bin','options':['bin','ist','habe'],'why':'w'},{**B,'type':'speak','de':S,'en':'x','answers':[S]}]
        for i,x in enumerate(X):
            x['id']='t%d'%i
            await p.evaluate("""ex=>new Promise(r=>{const o=indexedDB.open('deutsch-meister');o.onsuccess=()=>{const t=o.result.transaction('mistakes','readwrite');t.objectStore('mistakes').clear();t.objectStore('mistakes').put({id:ex.id,ex,n:1,t:Date.now()});t.oncomplete=()=>{o.result.close();r()}}})""",x)
            await p.goto(U+'#/home');await p.reload();await p.wait_for_timeout(250);await p.goto(U+'#/practice/mistakes');await p.locator('.pbody').wait_for();await p.wait_for_timeout(200)
            g=await p.evaluate("()=>{const a=[...document.querySelectorAll('.ans')].at(-1).getBoundingClientRect(),f=document.querySelector('.pfoot').getBoundingClientRect();return [Math.round(a.bottom),Math.round(f.top)]}");print(x['type'],'answer area ends',g[0],'footer starts',g[1]);await p.screenshot(path=f'{SH}reach{i}.png')
            if i==0:
                await p.locator('textarea').focus();await p.evaluate('__kb(336,120)');await p.wait_for_timeout(200)
                print('keyboard',await p.evaluate("()=>{const q=s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]};return {play:q('.play'),audio:q('.ib.big'),box:q('textarea'),check:q('.pfoot .btn'),visible:[120,538+120]}}"));await p.screenshot(path=SH+'reachkb.png')
                await p.locator('textarea').fill('falsch');await p.get_by_role('button',name='Check').tap();await p.evaluate('__kb(0)');await p.wait_for_timeout(250);print('after check',await p.evaluate("()=>[document.documentElement.className,Math.round(document.querySelector('.play').getBoundingClientRect().bottom)]"))
        await p.goto(U+'#/downloads');await p.wait_for_timeout(500);print((await p.inner_text('.screen')).replace('\n',' | ')[180:620]);await b.close()
s=subprocess.Popen(['python3','-m','http.server','4304','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally: s.terminate()
