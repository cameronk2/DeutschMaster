# After the microphone, the reply must wait for the recogniser to end, switch to playback mode and start in silence, in one piece.
import asyncio,subprocess,time,base64,numpy as np
from playwright.async_api import async_playwright
U='http://localhost:4377/'
MOCK="""
window.__log=[];const L=(k,v)=>__log.push([Math.round(performance.now()),k,v]);
let ty='auto';Object.defineProperty(navigator,'audioSession',{value:{get type(){return ty},set type(v){ty=v;L('mode',v)}}});
class R{start(){L('mic','start');setTimeout(()=>this.onstart&&this.onstart(),10);setTimeout(()=>{const a=[{transcript:'Guten Tag ich möchte ein Zimmer',confidence:.9}];a.isFinal=true;L('mic','final');this.onresult({results:[a]})},400)}abort(){L('mic','abort');setTimeout(()=>{L('mic','ended');this.onend&&this.onend()},300)}stop(){this.abort()}}
window.webkitSpeechRecognition=window.SpeechRecognition=R;
const p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){L('play',this.src.slice(0,5));window.__src=this.src;this.addEventListener('ratechange',()=>L('rate',this.playbackRate));this.addEventListener('ended',()=>L('ended',this.duration),{once:true});return p.call(this)};
const cb=URL.createObjectURL;window.__blobs=[];URL.createObjectURL=b=>{const u=cb.call(URL,b);if(b.type==='audio/mpeg')b.arrayBuffer().then(x=>__blobs.push(btoa(String.fromCharCode(...new Uint8Array(x)))));return u};
"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=await b.new_context(viewport={'width':402,'height':812},has_touch=True,is_mobile=True);await c.add_init_script(MOCK);p=await c.new_page();p.on('pageerror',lambda e:print('ERR',e))
    await p.goto(U);await p.get_by_text('Get started').click();await p.get_by_text('Continue').click();await p.get_by_text('Skip and start at A2').click();await p.wait_for_timeout(300)
    await p.goto(U+'#/speak');await p.wait_for_timeout(500);href=[h for h in [await a.get_attribute('href') for a in await p.locator('a').all()] if h and '/talk/' in h][0]
    await p.goto(U+href);await p.wait_for_timeout(400);await p.locator('.btn').first.click();await p.wait_for_timeout(5000)
    await p.evaluate('__log.length=0;__blobs.length=0');await p.get_by_role('button',name='Start speaking').click();await p.wait_for_timeout(9000)
    log=await p.evaluate('__log');print(log);end=[t for t,k,v in log if v=='ended' and k=='mic'][0];pl=[t for t,k,v in log if k=='play'];print('reply starts',pl[0]-end,'ms after the microphone ended; starts per reply:',len(pl))
    assert pl[0]-end>=440;assert len(pl)==1;assert any(k=='mode' and v=='playback' and t<=pl[0] for t,k,v in log);assert not any(k=='rate' and t>pl[0] for t,k,v in log)
    for x in await p.evaluate('__blobs'):
      raw=subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ac','1','-'],input=base64.b64decode(x),capture_output=True);a=np.frombuffer(raw.stdout,np.float32);on=np.argmax(np.abs(a)>.01)/22050;print('length %.2fs, silence before the voice %.2fs, decoder errors: %r'%(len(a)/22050,on,raw.stderr.decode()[:80]));assert on>.3
    await b.close()
s=subprocess.Popen(['python3','-m','http.server','4377','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try: asyncio.run(main())
finally: s.terminate()
