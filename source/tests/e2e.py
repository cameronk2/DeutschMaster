import asyncio, json, sys, subprocess, time, random
from playwright.async_api import async_playwright
SH='/home/claude/shots/'; URL='http://localhost:4199/'
EX="""()=>{const n=document.querySelector('.pbody');if(!n)return null;const seek=(f,d)=>{for(;f&&d<60;f=f.child,d++){let g=f;while(g){const p=g.memoizedProps;if(p&&p.ex&&p.done)return p.ex;const r=g.child&&g!==f?seek(g.child,d+1):null;if(r)return r;g=g.sibling}}return null};const k=Object.keys(n).find(k=>k.startsWith('__reactFiber'));const x=seek(n[k].child,0);return x?JSON.parse(JSON.stringify(x)):null}"""
log=[];types={}
async def foot(p,name):
    await p.locator('.pfoot button',has_text=name).first.click()
async def answer(p,right=True):
    e=await p.evaluate(EX)
    if not e: return None
    t=e['type'];types[t]=types.get(t,0)+1
    b=p.locator('.pbody')
    if t=='teach': await foot(p,'Continue');return t
    if t in('mc','mcRev','article','gap','listenPick','comp'):
        o=e['answer'] if right else next(x for x in e['options'] if x!=e['answer'])
        opts=b.locator('.opt');n=await opts.count()
        for i in range(n):
            if (await opts.nth(i).inner_text()).strip()==o: await opts.nth(i).click();break
        else: raise Exception('option not found '+o)
        await foot(p,'Check')
    elif t in('typeWord','toEn','toDe','dictation','cloze','fix','combine'):
        await b.locator('textarea').fill(e['answers'][0] if right else 'falsch');await foot(p,'Check')
    elif t=='write':
        await b.locator('textarea').fill(e['model']);await foot(p,'Check')
    elif t=='order':
        want=e['answers'][0]
        import re
        for w in re.sub(r'[„“".,!?;:()]',' ',want).split():
            c=b.locator('.chips .tok:not(.used)');n=await c.count()
            for i in range(n):
                if (await c.nth(i).inner_text())==w: await c.nth(i).click();break
        await foot(p,'Check')
    elif t=='spot':
        i=e['bad'][0] if right else next(k for k in range(len(e['tokens'])) if k not in e['bad'])
        await b.locator('.tok').nth(i).click();await foot(p,'Check')
    elif t in('match','matchAudio'):
        aud=t=='matchAudio';btn=b.locator('.pairs button')
        texts=[(await btn.nth(i).inner_text()).strip() for i in range(await btn.count())]
        if aud:
            left=[i for i in range(len(texts)) if i%2==0];
            # audio order unknown: read props through trial
            for l in left:
                for r in range(1,len(texts),2):
                    if await btn.nth(l).is_disabled(): break
                    if await btn.nth(r).is_disabled(): continue
                    await btn.nth(l).click();await btn.nth(r).click();await p.wait_for_timeout(560)
        else:
            for de,en in e['pairs']:
                l=[i for i in range(0,len(texts),2) if texts[i]==de][0];r=[i for i in range(1,len(texts),2) if texts[i]==en][0]
                await btn.nth(l).click();await btn.nth(r).click();await p.wait_for_timeout(40)
    elif t in('speak','repeat'):
        ta=b.locator('textarea')
        if not await ta.count(): await b.get_by_label('Type or dictate instead').click()
        await ta.fill(e['de'] if right else 'ganz etwas anderes');await b.get_by_label('Send').click()
        if not right:
            for _ in range(2): 
                await ta.fill('ganz etwas anderes');await b.get_by_label('Send').click()
    await p.locator('.pfoot.ok, .pfoot.no').wait_for(timeout=4000)
    ok=await p.locator('.pfoot.ok').count()>0
    if right and not ok and t not in('matchAudio',): log.append(f'RIGHT ANSWER REJECTED {t} {e["id"]}: '+(await p.locator('.pfoot').inner_text())[:200])
    if not right and ok: log.append(f'WRONG ACCEPTED {t} {e["id"]}')
    return t
async def cont(p): 
    c=p.locator('.pfoot.ok .btn, .pfoot.no .btn').first
    if await c.count(): await c.click()
async def run(p,wrong=0.0,maxn=80,shot=None):
    for k in range(maxn):
        if await p.evaluate(EX) is None: return k
        t=await answer(p,random.random()>=wrong)
        if shot and t in shot: await p.wait_for_timeout(350);await p.screenshot(path=f'{SH}ex-{t}.png');shot.discard(t)
        await cont(p);await p.wait_for_timeout(30)
    raise Exception('session did not end')
async def main():
    random.seed(4)
    async with async_playwright() as pw:
        br=await pw.chromium.launch();cx=await br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1')
        p=await cx.new_page();p.on('console',lambda m:log.append('CONSOLE '+m.text) if m.type=='error' else None);p.on('pageerror',lambda e:log.append('PAGEERROR '+str(e)))
        await p.goto(URL);await p.screenshot(path=SH+'01-welcome.png')
        await p.get_by_text('Get started').click();await p.get_by_placeholder('Optional').fill('Sam');await p.get_by_text('Continue').click();await p.wait_for_timeout(200);await p.screenshot(path=SH+'02-audio.png')
        await p.get_by_text('Start the placement check').click();await p.locator('.pbody').wait_for()
        await run(p,.25);await p.wait_for_timeout(300);await p.screenshot(path=SH+'03-placement.png',full_page=True)
        await p.get_by_role('button',name='Start learning').click();await p.wait_for_timeout(700);await p.screenshot(path=SH+'04-home.png',full_page=True)
        shots={'teach','article','order','match','spot','gap','write','comp','fix','typeWord','repeat','dictation'}
        for u in ['a2-2','b1-3']:
          for k in ['words1','words2','grammar','listening','reading','conversation','writing','review']:
            await p.goto(URL+f'#/lesson/{u}/{k}');await p.locator('.pbody').wait_for();await p.wait_for_timeout(150)
            n=await run(p,.12,shot=shots);await p.wait_for_timeout(200)
            if (u,k)==('a2-2','words1'): await p.screenshot(path=SH+'05-done.png')
        for m in ['review','vocab','grammar','listening','translation','building','speaking','mixed','mistakes','personal']:
            await p.goto(URL+'#/practice/'+m);await p.wait_for_timeout(500);n=await run(p,.1);print('practice',m,n)
        for r in ['drill/dative','check/dative','level/A1']:
            await p.goto(URL+'#/'+r);await p.wait_for_timeout(500)
            if r.startswith('level'): await p.get_by_text('Start the test').click();await p.wait_for_timeout(200)
            print(r,await run(p,0));await p.wait_for_timeout(200);await p.screenshot(path=SH+r.replace('/','-')+'.png')
        # reload keeps progress
        async def snap(): return await p.evaluate("""()=>new Promise(r=>{const o=indexedDB.open('deutsch-meister');o.onsuccess=()=>{const d=o.result,t=d.transaction([...d.objectStoreNames]);const out={};let n=d.objectStoreNames.length;for(const s of d.objectStoreNames){const q=t.objectStore(s).getAll();q.onsuccess=()=>{out[s]=q.result;if(!--n){d.close();r(out)}}}}})""")
        d=await snap();print({k:len(v) for k,v in d.items()});xp=sum(x['xp'] for x in d['days']);sx=sum(x['xp'] for x in d['sessions']);print('xp days/sessions',xp,sx);assert xp==sx
        c=[x for x in d['cards'] if x['kind']=='word'][0];print('card fields',sorted(c),c['card']['due'])
        await p.goto(URL+'#/profile');await p.reload();await p.wait_for_timeout(500);txt=await p.inner_text('.screen');assert f'{xp:,}' in txt,(xp,txt[:200])
        # conversation
        await p.goto(URL+'#/talk/restaurant');await p.wait_for_timeout(200);await p.screenshot(path=SH+'06-talk0.png');await p.get_by_text('Start the conversation').click()
        for i,s in enumerate(['the weather is nice and I like it','Nein, haben Sie einen Tisch für zwei Personen?','Ich habe gern ein Bier','Ich möchte die Suppe','Leider ist die Suppe kalt','Ja, ein Kaffee mit das Eis bitte','Mit Karte']):
            if not await p.locator('.play textarea').count(): await p.get_by_label('Type or dictate instead').click()
            await p.locator('.play textarea').fill(s);await p.get_by_label('Send').click();await p.wait_for_timeout(250)
            if i==3: await p.get_by_text('Give me a hint').click();await p.wait_for_timeout(300);await p.screenshot(path=SH+'07-talk.png')
        await p.wait_for_timeout(3200);await p.screenshot(path=SH+'08-report.png',full_page=True)
        # tutor
        await p.goto(URL+'#/tutor')
        for q in ['Why is it dem Mann and not den Mann?','Give me practice','What is the difference between kennen and wissen?','Conjugate sprechen','What should I study next?','Is it der or die Wohnung?','Ich habe nach Berlin gefahren','What is the capital of Peru?']:
            await p.get_by_label('Ask the tutor').fill(q);await p.get_by_label('Ask',exact=True).click();await p.wait_for_timeout(120);print('Q',q,'->',(await p.locator('.screen > .stack').last.inner_text())[:150].replace('\n',' | '))
        await p.screenshot(path=SH+'09-tutor.png')
        # all pages, sizes, themes
        routes=['home','learn','practice','speak','profile','stats','achievements','downloads','settings','grammar','grammar/adjective','words','sounds','unit/b1-3','speed','level/B1','talk/free','tutor']
        for w,theme,text in [(390,'dark','m'),(390,'light','m'),(320,'dark','xl')]:
            await p.set_viewport_size({'width':w,'height':844 if w>320 else 568});await p.goto(URL+'#/settings');await p.wait_for_timeout(150);await p.get_by_role('button',name=theme.capitalize(),exact=True).click();await p.get_by_role('button',name={'m':'Normal','xl':'Largest'}[text],exact=True).click()
            for r in routes:
                await p.goto(URL+'#/'+r);await p.wait_for_timeout(220)
                ov=await p.evaluate("()=>{const w=innerWidth;return [...document.querySelectorAll('.app *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>w+1&&!e.closest('.scroll')&&!e.closest('.sr')}).slice(0,3).map(e=>e.className+':'+e.textContent.slice(0,40))}")
                if ov: log.append(f'OVERFLOW {w} {r} {ov}')
                await p.screenshot(path=f'{SH}{theme}-{w}-{r.replace("/","-")}.png',full_page=True)
                small=await p.evaluate("()=>[...document.querySelectorAll('.app button,.app a')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<34}).map(e=>e.textContent.slice(0,30)+Math.round(e.getBoundingClientRect().height))")
                if small and theme=='dark' and w==390: log.append(f'SMALL TARGET {r} {small[:4]}')
        await p.set_viewport_size({'width':390,'height':844});await p.goto(URL+'#/settings');await p.wait_for_timeout(200);await p.get_by_role('button',name='Dark',exact=True).click();await p.get_by_role('button',name='Normal',exact=True).click()
        # reminders and backup downloads
        async with p.expect_download() as dl: await p.get_by_text('Add reminders to Calendar').click()
        f=await (await dl.value).path();print(open(f).read()[:420])
        async with p.expect_download() as dl: await p.get_by_text('Back up progress').click()
        bk=await (await dl.value).path()
        # offline
        await p.goto(URL+'#/home');await p.reload();await p.wait_for_timeout(800);print('sw',await p.evaluate("navigator.serviceWorker.controller!==null"))
        await cx.set_offline(True);await p.reload();await p.wait_for_timeout(700);assert 'Today’s plan' in await p.inner_text('body')
        await p.goto(URL+'#/lesson/a2-3/words1');await p.reload();await p.wait_for_timeout(500);print('offline lesson',await run(p,0))
        await p.goto(URL+'#/lesson/c1-1/words1');await p.wait_for_timeout(500);print('not downloaded:',(await p.inner_text('.screen'))[:120].replace('\n',' '))
        await p.screenshot(path=SH+'10-offline.png')
        await cx.set_offline(False)
        # backup restore after reset
        before=await snap();await p.goto(URL+'#/settings');await p.wait_for_timeout(300);await p.get_by_text('Delete all progress').click();await p.get_by_text('Delete everything').click();await p.wait_for_timeout(900);assert 'Get started' in await p.inner_text('body')
        await p.get_by_text('Get started').click();await p.get_by_text('Continue').click();await p.get_by_text('Skip and start at A2').click();await p.wait_for_timeout(400);await p.goto(URL+'#/settings');await p.wait_for_timeout(300)
        import shutil;shutil.copy(bk,'/tmp/bk.json');await p.locator('input[type=file]').set_input_files('/tmp/bk.json');await p.get_by_role('button',name='Replace progress').click();await p.wait_for_timeout(900);after=await snap();print('restore',len(after['cards']),len(after['attempts']));assert len(after['attempts'])>200
        await br.close()
    print('types seen',len(types),types);print('\n'.join(dict.fromkeys(log)) or 'NO PROBLEMS')
srv=subprocess.Popen(['python3','-m','http.server','4199','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally:
    srv.terminate();print('\n'.join(dict.fromkeys(log)))
