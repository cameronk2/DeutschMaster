import asyncio, subprocess, time
from playwright.async_api import async_playwright
URL='http://localhost:4198/'
def stub(mode): return """window.__said='';window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){const m='%s';setTimeout(()=>{this.onstart&&this.onstart();if(m==='ok')setTimeout(()=>{const a={transcript:window.__said,confidence:.9};const r=[a];r.isFinal=true;this.onresult({results:[r]});this.onend&&this.onend()},120);if(m==='denied')this.onerror({error:'not-allowed'});if(m==='silent')this.onerror({error:'no-speech'});if(m==='service')this.onerror({error:'service-not-allowed'})},30)}stop(){}abort(){}};
window.__spoken=[];const V=[{name:'Anna',voiceURI:'anna',lang:'de-DE'},{name:'Markus (Enhanced)',voiceURI:'markus',lang:'de-DE'}];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>V,speaking:false,pending:false,cancel(){},resume(){},addEventListener(){},speak(u){window.__spoken.push([u.text,u.voice&&u.voice.name,u.rate,u.pitch]);setTimeout(()=>u.onend&&u.onend(),20)}}});window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};"""%mode
async def start(br,mode):
    cx=await br.new_context(viewport={'width':390,'height':844});await cx.add_init_script(stub(mode));p=await cx.new_page();p.on('pageerror',lambda e:print('PAGEERROR',e));await p.goto(URL);await p.get_by_text('Get started').click();await p.get_by_text('Continue').click();await p.get_by_text('Skip and start at A2').click();await p.wait_for_timeout(300);return cx,p
async def main():
    async with async_playwright() as pw:
        br=await pw.chromium.launch()
        cx,p=await start(br,'ok');await p.goto(URL+'#/talk/hotel');await p.get_by_text('Start the conversation').click()
        for s in ['Guten Tag ich möchte ein Zimmer buchen','wie bitte','für zwei Nächte ab Freitag','ein Doppelzimmer bitte','ist das Frühstück inklusive','mein Name ist Miller']:
            await p.evaluate('s=>{window.__said=s}',s);await p.screenshot(path='/home/claude/shots/mic.png');print(s,'|',(await p.locator('.pfoot').inner_text())[:200]);await p.get_by_label('Start speaking').click(timeout=3000);await p.wait_for_timeout(500)
        await p.wait_for_timeout(3000);t=await p.inner_text('.screen');print('spoken report:',t[t.index('Pronunciation'):][:150].replace('\n',' '));sp=await p.evaluate('window.__spoken');print('voices used',{(x[1],x[2]) for x in sp},len(sp))
        await p.goto(URL+'#/practice/speaking');await p.wait_for_timeout(500)
        await p.evaluate("()=>{window.__said='ganz falsch'}");await p.get_by_label('Start speaking').click();await p.wait_for_timeout(500);print('retry offered:',await p.get_by_text('Have another try').count())
        d=await p.locator('.pbody .q').first.inner_text();await p.evaluate('s=>{window.__said=s}',d);await p.get_by_label('Start speaking').click();await p.wait_for_timeout(500);print('good:',(await p.locator('.pfoot.ok').inner_text())[:90].replace('\n',' '))
        # listening uses two voices and slow mode
        await p.evaluate('window.__spoken=[]');await p.goto(URL+'#/practice/listening');await p.wait_for_timeout(400)
        # streak from seeded days
        await p.evaluate("""()=>new Promise(r=>{const o=indexedDB.open('deutsch-meister');o.onsuccess=()=>{const t=o.result.transaction('days','readwrite');const s=t.objectStore('days');const k=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};for(const n of [1,2,3,5,6,7,8,9])s.put({id:k(n),sec:1300,xp:40,lessons:1,reviews:0,ok:5,total:6,speak:0,listen:0,words:0,bySkill:{},plan:[]});t.oncomplete=()=>{o.result.close();r()}}})""")
        await p.goto(URL+'#/profile');await p.reload();await p.wait_for_timeout(400);t=await p.inner_text('.screen');print('streak expect 4 best 5:',[l for l in t.split('\n') if 'streak' in l],t.split('\n')[t.split('\n').index([l for l in t.split('\n') if 'streak' in l][0])-1:][:3]);await cx.close()
        for m in ['denied','silent','service']:
            cx,p=await start(br,m);await p.goto(URL+'#/talk/hotel');await p.get_by_text('Start the conversation').click();await p.get_by_label('Start speaking').click();await p.wait_for_timeout(500);print(m,'->',await p.locator('.pfoot .note').inner_text(),'| textbox',await p.locator('.pfoot textarea').count());await cx.close()
        await br.close()
s=subprocess.Popen(['python3','-m','http.server','4198','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally: s.terminate()
