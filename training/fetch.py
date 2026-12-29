# Fetches lyrics and measurements for the songs in songs.txt and exam.txt into a folder outside the repository.
# usage: fetch.py <list.txt> <folder>
import json,sys,re,urllib.request,urllib.parse,concurrent.futures as C,time,os
def get(u,t=25):
    for i in range(2):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'lyrics-training/1.0'}),timeout=t))
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            time.sleep(2)
        except Exception: time.sleep(1)
def flat(s): return re.sub(r'[^a-z0-9]','',s.lower())
def one(row):
    n,(t,a,g,v)=row; p=f'{OUT}/{n:03}.json'
    if os.path.exists(p): return
    q=urllib.parse.quote
    d=get(f'https://api.deezer.com/search?limit=5&q='+q(f'artist:"{a}" track:"{t}"')) or {}
    c=[x for x in d.get('data',[]) if flat(a) in flat(x['artist']['name']) or flat(x['artist']['name']) in flat(a)]
    c=c or d.get('data',[]); dz=get(f"https://api.deezer.com/track/{c[0]['id']}") if c else None
    dur=dz['duration'] if dz else None
    L=get('https://lrclib.net/api/search?'+urllib.parse.urlencode({'track_name':t,'artist_name':a}),40) or []
    L=[x for x in L if x.get('syncedLyrics') and x.get('duration')]
    if dur: L.sort(key=lambda x:abs(x['duration']-dur))
    f=get(f"https://api.reccobeats.com/v1/audio-features?ids={dz['isrc']}",40) if dz and dz.get('isrc') else None
    json.dump({'title':t,'artist':a,'mood':g,'want':v.split(),'dz':dz and {k:dz.get(k) for k in('title','isrc','release_date','bpm','duration')},'facts':(f or {}).get('content',[None])[0] if (f or {}).get('content') else None,'lrc':L[0]['syncedLyrics'] if L else None,'dur':L[0]['duration'] if L else dur},open(p,'w'))
OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
rows=list(enumerate(l.strip().split('|') for l in open(sys.argv[1])))
with C.ThreadPoolExecutor(8) as X: list(X.map(one,rows))
