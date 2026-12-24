import json,sys,re,difflib,subprocess,os,time,numpy as np
from tts import *
k=int(sys.argv[1]);D=json.load(open('/tmp/audio.json'));items=[(p,t,w) for p,l in D.items() for t,w in l][k::2]
FIX={'1994':'neunzehnhundertvierundneunzig','71-Jährige':'einundsiebzigjährige','1920':'neunzehnhundertzwanzig','1990':'neunzehnhundertneunzig','1950':'neunzehnhundertfünfzig','1961':'neunzehnhunderteinundsechzig','1890':'achtzehnhundertneunzig','1. November':'ersten November','31. März':'einunddreißigsten März','3. Mai':'dritten Mai','16:12 Uhr':'sechzehn Uhr zwölf','Gartenstraße 18':'Gartenstraße achtzehn','Nummer 4':'Nummer vier','Linie 5':'Linie fünf','58':'achtundfünfzig',"darf's":'darfs',"'ne":'ne'}
def say(t,w):
    for a,b in FIX.items(): t=t.replace(a,b)
    t=re.sub('[„“”"»«]','',t).replace('…','.').strip();return t+'.' if not re.search('[.!?]$',t) else t
def nrm(s): return re.sub('[^a-zäöüß]','',s.lower()).replace('ß','ss')
T=make('medium');R=asr();os.makedirs('clips',exist_ok=True);log=open(f'log{k}.txt','w');t0=time.time()
def syn(s,v):
    o=T.generate(s,sid=0,speed=v);return np.array(o.samples,np.float32)
def hear(x):
    st=R.create_stream();st.accept_waveform(22050,np.concatenate([np.zeros(7000,np.float32),x,np.zeros(11000,np.float32)]));R.decode_stream(st);return st.result.text
import hashlib
def name(t): return hashlib.md5(t.encode()).hexdigest()[:16]
for n,(p,t,w) in enumerate(items):
    f='clips/'+name(t)+'.mp3'
    if os.path.exists(f): continue
    s=say(t,w);base=.82 if w else .88;check=True
    best=None;tries=[base,base,base-.06,base,base+.05] if w else [base,base,base-.05]
    for v in tries:
        x=syn(s,v)
        if not len(x): continue
        if not check: best=(1,x,'');break
        if len(x)/22050>60: best=(1,x,'long');break
        h=hear(x);q=difflib.SequenceMatcher(None,nrm(s),nrm(h),autojunk=False).ratio()
        if best is None or q>best[0]: best=(q,x,h)
        if q>=(.93 if not w else .9): break
    q,x,h=best;a=np.abs(x);on=np.where(a>.012)[0]
    if len(on): x=x[max(0,on[0]-900):on[-1]+2600]
    act=x[np.abs(x)>.02];g=min(.11/max(1e-4,np.sqrt((act**2).mean())),.93/np.abs(x).max()) if len(act) else 1
    x=x*g;x[-400:]*=np.linspace(1,0,min(400,len(x[-400:])))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','22050','-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0',f],input=x.astype(np.float32).tobytes(),check=True)
    log.write(json.dumps([p,t,w,round(q,3),h,round(len(x)/22050,2)],ensure_ascii=False)+'\n')
    if n%200==0: log.flush();print(k,n,len(items),int(time.time()-t0),flush=True)
print('done',k,time.time()-t0)
