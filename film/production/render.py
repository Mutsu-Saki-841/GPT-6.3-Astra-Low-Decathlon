import sys, pathlib, os, math, time, json, warnings
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'lib')
import av, numpy as np
from PIL import Image
warnings.filterwarnings('ignore', category=DeprecationWarning)
D=json.loads(Path('seq.json').read_text(encoding='utf8'))
info=json.loads(Path('info.json').read_text(encoding='utf8'))
Path('clips').mkdir(exist_ok=True)
W,H=1920,1080
def load(id):
    img=Image.open('frames/'+str(id)+'.png').convert('RGB')
    return av.VideoFrame.from_image(img).reformat(format='yuv420p',dst_colorspace=1).to_ndarray()
def planes(a):
    h,w=a.shape;h=h*2//3
    c=a[h:].reshape(2,h//2,w//2)
    return a[:h],c[0],c[1]
def block(a,x,y,w,h):
    return tuple(l[y//s:(y+h)//s,x//s:(x+w)//s] for l,s in zip(planes(a),(1,2,2)))
def put(dest,src):
    for d,s in zip(dest,src):d[:]=s
def paint(dest,YUV):
    for d,s in zip(dest,YUV):d.fill(s)
violet=(79,206,153);lime=(221,52,120);ink=(36,136,128);white=(226,130,128)
def rect(a,x,y,w,h,color):paint(block(a,x,y,w,h),color)
def ease(x):
    x=min(1.,max(0.,x));return x*x*(3-2*x)
def wipe(a,b,j,d,chapter):
    cut=round(ease((j+1)/d)*1012)*2
    if cut<1920:
        put(block(a,cut,0,1920-cut,H),block(b,cut,0,1920-cut,H))
    for w,col in ([(100,violet),(26,lime),(8,ink)] if chapter else [(22,violet),(6,lime)]):
        if cut-w>=0 and cut-w<1920:rect(a,cut-w,0,w,H,col)
def ticker(a,f,n,video=False):
    if video:
        rect(a,208,152,2*int(752*(f+1)/n),4,lime)
    else:
        rect(a,0,1026,2*int(960*(f+1)/n),4,violet)
def runclip(num,rows):
    start=time.time()
    target='clips/%02d.mp4'%num
    tmp='clips/%02d.tmp.mp4'%num
    o=av.open(tmp,'w',options={'video_track_timescale':'60000'})
    s=o.add_stream('h264_nvenc',rate=60)
    c=s.codec_context;c.width=W;c.height=H;c.pix_fmt='yuv420p';c.colorspace=1;c.color_primaries=1;c.color_trc=1;c.color_range=1;c.bit_rate=0;c.max_b_frames=0;c.gop_size=120
    c.options={'preset':'p4','rc':'vbr','cq':'16','profile':'high','bf':'0','g':'120','b':'0'}
    count=0
    def push(a,key=False):
        nonlocal count
        v=av.VideoFrame.from_ndarray(a,format='yuv420p');v.pts=count
        if key:v.pict_type=av.video.frame.PictureType.I
        for pkt in s.encode(v):o.mux(pkt)
        count+=1
    prev=None
    for row in rows:
        n=row['n'];id=row['id'];base=load(id);assert base.shape==(1620,1920)
        reveal=row.get('reveal',[])
        a=base.copy()
        if row.get('movie'):
            cuts={t:im for t,im,_ in row['cues']}
            with av.open(row['movie']) as src:
                st=src.streams.video[0];st.thread_count=3
                assert st.width==1920 and st.height==1080 and st.average_rate==60,(id,st.average_rate)
                re=av.video.reformatter.VideoReformatter()
                total=0
                for j,frame in enumerate(src.decode(st)):
                    if j in cuts:
                        a=load(cuts[j]);box=block(a,208,160,1504,846)
                    clip=re.reformat(frame,width=1504,height=846,format='yuv420p',interpolation='BICUBIC',dst_colorspace=1)
                    for plane,d in zip(clip.planes,box):d[:]=np.frombuffer(plane,dtype=np.uint8).reshape(plane.height,-1)[:,:plane.width]
                    ticker(a,j,n,True);push(a,j in cuts);total+=1
                assert total==n,(total,n)
        else:
            strips=[]
            for k,z in enumerate(row.get('scroll',[])):
                strip=load(str(id)+'s'+str(k));assert strip.shape==(z['H']*3//2,z['w']),(id,strip.shape)
                strips.append((z,strip,block(a,z['x'],z['y'],z['w'],z['h'])))
            intro=0 if prev is None else (29 if row.get('chapter') else 16)
            delay=round(min((n-105)/max(1,len(reveal)),32 if len(reveal)<8 else 13))
            if row.get('parts'):delay=8
            for j in range(n):
                if j<intro+len(reveal)*delay+30:a[:]=base
                for z,strip,box in strips:
                    gap=z['H']-z['h']
                    u=min(1,max(0,(j-135)/(n-235)))
                    # soft acceleration at the head and tail, constant-rate reading in the middle
                    edge=.075
                    y=(u*u/(2*edge) if u<edge else (1-edge-(1-u)**2/(2*edge) if u>1-edge else u-edge/2))/(1-edge)
                    offset=round(gap*y)
                    for sp,d,m in zip(planes(strip),box,(1,2,2)):d[:]=sp[offset//m:offset//m+len(d)]
                if j<intro+len(reveal)*delay+30:
                    for l,(x,y,w,h) in enumerate(reveal):
                        u=(j-intro-l*delay)/20
                        if u>=1:continue
                        ww=2*round(w*ease(u)/2)
                        rect(a,x+ww,y,w-ww,h,white)
                        if 0<u<1 and ww>4:rect(a,x+ww-4,y,4,h,violet)
                if j<intro:wipe(a,prev,j,intro,row.get('chapter'))
                if id=='credit' and j>=n-36:
                    v=1-ease((j-n+37)/36)
                    for d0,c0 in zip(planes(a),ink):
                        lut=np.rint((np.arange(256)-c0)*v+c0).astype(np.uint8)
                        d0[:]=lut[d0]
                else:ticker(a,j,n)
                push(a,j==0)
        prev=a
        print(num,id,count,round(count/(time.time()-start),1),'fps',flush=True)
    for pkt in s.encode():o.mux(pkt)
    o.close()
    with av.open(tmp) as i:
        st=i.streams.video[0];assert st.frames==count and st.average_rate==60,(st.frames,count,st.average_rate)
    os.replace(tmp,target)
group={}
for row in D:
    k=info['pages'][row['idx']]['c']
    group.setdefault(k,[]).append(row)
if __name__=='__main__':
    group[41],group[42]=group[4][:2],group[4][2:]
    del group[4]
    for k,rows in group.items():
        if len(sys.argv)>1 and str(k) not in sys.argv[1:]:continue
        if len(sys.argv)==1 and Path('clips/%02d.mp4'%k).exists():continue
        runclip(k,rows)
