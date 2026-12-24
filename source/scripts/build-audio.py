#!/usr/bin/env python3
"""Joins recorded clips into packs. Usage: build-audio.py CLIPS_DIR AUDIO_JSON. Writes public/audio/."""
import sys,json,hashlib,os,shutil
def im(a,b): return (a*b)&0xffffffff
def key(s):
    a,b=0xdeadbeef,0x41c6ce57;u=s.encode('utf-16-le')
    for i in range(0,len(u),2):
        c=u[i]|u[i+1]<<8;a=im(a^c,2654435761);b=im(b^c,1597334677)
    a=im(a^(a>>16),2246822507)^im(b^(b>>13),3266489909);b=im(b^(b>>16),2246822507)^im(a^(a>>13),3266489909)
    n=4294967296*(2097151&b)+a;o=''
    while n: n,r=divmod(n,36);o='0123456789abcdefghijklmnopqrstuvwxyz'[r]+o
    return o or '0'
clips,js=sys.argv[1:3];D=json.load(open(js));out='public/audio';shutil.rmtree(out,ignore_errors=True);os.makedirs(out);I={'packs':{},'clips':{}};miss=[]
for p,l in D.items():
    buf=b''
    for t,w in l:
        f=f"{clips}/{hashlib.md5(t.encode()).hexdigest()[:16]}.mp3"
        if not os.path.exists(f): miss.append(t);continue
        d=open(f,'rb').read();k=key(t);assert k not in I['clips'],t;I['clips'][k]=[p,len(buf),len(d)];buf+=d
    n=f"{p}-{hashlib.md5(buf).hexdigest()[:8]}.bin";open(f'{out}/{n}','wb').write(buf);I['packs'][p]=[n,len(buf)]
json.dump(I,open(out+'/index.json','w'),separators=(',',':'));print(len(I['clips']),'clips',sum(x[1] for x in I['packs'].values())//1024,'KB','missing',len(miss),miss[:5])
