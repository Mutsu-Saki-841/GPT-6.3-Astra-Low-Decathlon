from render import *
from PIL import ImageDraw,ImageFont
base=load('lock')
root=Path('../../projects/luban')
puz=json.loads((root/'鲁班锁拆解/07.json').read_text('utf8'))
ans=json.loads((root/'答案/第07题.json').read_text('utf8'))
parts={a['id']:a['voxels'] for a in puz['pieces']}
coords={a['id']:np.array(a['position'],dtype=float) for a in puz['pieces']}
m=ans['plan'];moves=[]
while m:
    assert not m['removed']
    moves.extend(m['moves']);m=m['remaining']
assert len(moves)==52
cmap={'A':(200,201,216),'B':(138,89,242),'C':(107,212,166),'D':(255,168,70),'E':(99,182,249)}
dark=(23,21,38);purple=(100,46,203)
def font(n):return ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',n)
big,sm,med=font(104),font(32),font(48)
def rgb(im):return av.VideoFrame.from_image(im).reformat(format='yuv420p',dst_colorspace=1).to_ndarray()
def panel(i,m,done,final):
    im=Image.new('RGB',(540,484),(244,244,250));dr=ImageDraw.Draw(im)
    dr.text((0,0),f'{i:02}',font=big,fill=dark)
    dr.text((168,63),'/ 52',font=med,fill=purple)
    dr.rectangle((0,135,539,143),fill=(220,215,232));dr.rectangle((0,135,int(539*i/52),143),fill=purple)
    delta=m.get('delta',m.get('out'))
    a=next(k for k in range(3) if delta[k])
    s=''.join(m['pieces'])+'   '+('+' if delta[a]>0 else '−')+'XYZ'[a]+('  移出' if 'out' in m else '  × '+str(abs(delta[a])))
    dr.text((0,179),'全部分离' if final else s,font=med,fill=dark)
    for n,k in enumerate('BEDC'):
        x=n*133
        dr.rectangle((x,377,x+105,463),fill=cmap[k] if k in done else (221,219,232))
        dr.text((x+53,417),k if k in done else '·',font=med,fill=dark,anchor='mm')
    return rgb(im)
# Fixed isometric camera with a translucent cage rendered as a rear silhouette.
def proj(x,y,z):
    return (540+43*(x-y),300+18*(x+y-5)-40*(z-2.5))
def cube(d,o,col,alpha):
    X,Y=proj(*o)
    A=(X,Y-38);B=(X+42,Y-20);C=(X,Y-2);D=(X-42,Y-20);E=(X-42,Y+20);F=(X,Y+38);G=(X+42,Y+20)
    for face,k in [((D,C,F,E),.78),((C,B,G,F),.58),((A,B,C,D),1)]:
        fill=tuple(int(w*k*alpha+v*(1-alpha)) for w,v in zip(col,(244,244,250)))
        d.polygon(face,fill=fill,outline=tuple(int(w*.94) for w in fill))
def cells(k,pos):
    x,y,z=pos
    return [((x+a+y+b+z+c),k,(x+a,y+b,z+c)) for a,b,c in parts[k]]
def paint3(d,pts,al=1):
    for _,k,v in sorted(pts):cube(d,v,cmap[k],al)
bg=Image.new('RGB',(1080,590),(244,244,250));d=ImageDraw.Draw(bg)
for i in range(-3,10):
    for ends in [((i,-3,-.5),(i,9,-.5)),((-3,i,-.5),(9,i,-.5))]:d.line([proj(*x) for x in ends],(228,226,237),1)
paint3(d,cells('A',coords['A']),.32)
o=av.open('clips/replay.mp4','w',options={'video_track_timescale':'60000'})
st=o.add_stream('h264_nvenc',rate=60);c=st.codec_context;c.width=1920;c.height=1080;c.pix_fmt='yuv420p';c.colorspace=1;c.color_primaries=1;c.color_trc=1;c.color_range=1;c.bit_rate=0;c.max_b_frames=0;c.gop_size=120;c.options={'preset':'p4','rc':'vbr','cq':'16','profile':'high','bf':'0','g':'120','b':'0'}
done=[];n=0
def shot(i,m,pts,final=False,repeat=1):
    global n
    a=base.copy()
    pn=panel(i,m,done,final)
    for y,start,h in [(375,0,150),(636,168,116),(804,372,112)]:
        put(block(a,1260,y//2*2,540,h),block(pn,0,start,540,h))
    im=bg.copy();d=ImageDraw.Draw(im)
    paint3(d,pts)
    for k,key in enumerate('BCDE'):
        d.rectangle((18,24+k*58,65,71+k*58),fill=cmap[key] if key not in done else (221,219,232))
        d.text((42,45+k*58),key,font=sm,anchor='mm',fill=dark)
    put(block(a,124,328,1080,590),planes(rgb(im)))
    for j in range(repeat):
        ticker(a,n,1680);frame=av.VideoFrame.from_ndarray(a,format='yuv420p');frame.pts=n
        for packet in st.encode(frame):o.mux(packet)
        n+=1
for i,m in enumerate(moves):
    delta=np.array(m['delta'] if 'delta' in m else m['out'])* (1 if 'delta' in m else 15)
    still=sum([cells(k,v) for k,v in coords.items() if k not in m['pieces'] and k!='A'],[])
    for j in range(30):
        if j==29 and 'out' in m:done.extend(m['pieces'])
        pos=ease(j/29) if 'out' in m else ease(j/24)
        pts=still+sum([cells(k,coords[k]+delta*pos) for k in m['pieces']],[])
        shot(i+1,m,pts,repeat=61 if not i and not j else 1)
    for k in m['pieces']:
        if 'out' in m:del coords[k]
        else:coords[k]+=delta
    if i%10==0:print(i,flush=True)
shot(52,moves[-1],[],True,60)
assert n==1680 and list(coords)==['A']
for packet in st.encode():o.mux(packet)
o.close()
