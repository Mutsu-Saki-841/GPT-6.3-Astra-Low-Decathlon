#include "render_math.cuh"
#include <algorithm>
#include <thread>
#include <cstring>
#include <climits>
#include <immintrin.h>
#include <mutex>
#include <condition_variable>
using F=V<float>;
using R=Ray<float>;
using H=Hit<float>;
// Each internal node contains both padded boxes. Negative children encode leaf offsets.
struct Pair {float4 x,y,z;int4 child;};
struct Tri {float4 a,b,c;};
#define D __device__ __forceinline__
D F vec(float4 a){return F(a.x,a.y,a.z);}
D float inv(float x){return copysignf(__frcp_rn(fmaxf(fabsf(x),1e-25f)),x);}
D float low(float x,float y,float z){return fminf(fminf(x,y),z);}
D float high(float x,float y,float z){return fmaxf(fmaxf(x,y),z);}
constexpr int tile=2,cap=46;
struct Bin {int count;int farZ;int idx[cap];};
static Bin* bins;
struct Project {
 F a,b,c;
 int nx,ny;
 D F operator()(F p)const{return F(a.dot(p),b.dot(p),c.dot(p));}
};
D F edge(F a,F b){return a.cross(b);}
D float boxRad(F a){return (fabsf(a.x)+fabsf(a.y))*.502f+fabsf(a.z)*.000005f+.00001f;}
constexpr int L=1472;
constexpr float SCALE=32;
static Bin* lightBins;
static float* lz;
D F lightPoint(F a){return F(a.x+L/2,a.y+L/2,1);}
// Conservative homogeneous edge tests work even for triangles crossing the eye plane.
// A tile covered in full supplies an upper depth bound for candidate filtering.
template<int parts,bool light=false> __global__ void raster(Scene s,Project pr,Bin* grid,const Triangle* ts,float* depth,int* big){
 int id=blockIdx.x/parts;
 if(parts>1){if(id>=min(big[0],4096))return;id=big[id+1];}
 const Triangle& m=ts[id];F eye=light?F():F(s.eye);
 F a=pr(F(m.v0)-eye),b=pr(F(m.v1)-eye),c=pr(F(m.v2)-eye);
 float nearz=low(a.z,b.z,c.z),farz=high(a.z,b.z,c.z);
 if(light){
    nearz+=64;farz+=64;
    a=lightPoint(a);b=lightPoint(b);c=lightPoint(c);
 }
 if(farz<-.0001f)return;
 if(!light){
   if(high(a.x,b.x,c.x)<-.01f||high(a.y,b.y,c.y)<-.01f||
      low(a.x-pr.nx*a.z,b.x-pr.nx*b.z,c.x-pr.nx*c.z)>.01f||
      low(a.y-pr.ny*a.z,b.y-pr.ny*b.z,c.y-pr.ny*c.z)>.01f)return;
 }
 int x0=0,y0=0,x1=pr.nx-1,y1=pr.ny-1;
 if(nearz>.001f){
   float ax=a.x/a.z,bx=b.x/b.z,cx=c.x/c.z,ay=a.y/a.z,by=b.y/b.z,cy=c.y/c.z;
   x0=int(fmaxf(0,fminf(pr.nx,low(ax,bx,cx)-.02f)));
   x1=int(fminf(pr.nx-1,fmaxf(-1,high(ax,bx,cx)+.02f)));
   y0=int(fmaxf(0,fminf(pr.ny,low(ay,by,cy)-.02f)));
   y1=int(fminf(pr.ny-1,fmaxf(-1,high(ay,by,cy)+.02f)));
 }
 if(x0>x1||y0>y1)return;
 int w=x1-x0+1,n=w*(y1-y0+1);
 if(parts==1&&n>2048){
    int i=0;if(threadIdx.x==0)i=atomicAdd(big,1);
    i=__shfl_sync(~0,i,0);
    if(i<4096){if(threadIdx.x==0)big[i+1]=id;return;}
 }
 if(threadIdx.x==0&&blockIdx.x%parts==0)depth[id]=nearz-.0005f;
 F u=edge(b,c-b),v=edge(c,a-c),w0=edge(a,b-a);
 float sign=u.dot(a)<0?-1:1;
 u=u*sign;v=v*sign;w0=w0*sign;
 float ru=boxRad(u),rv=boxRad(v),rw=boxRad(w0);
 for(int j=blockIdx.x%parts*blockDim.x+threadIdx.x;j<n;j+=blockDim.x*parts){
    int x=x0+j%w,y=y0+j/w;
    F p(x+.5f,y+.5f,1);
    float f=u.dot(p),g=v.dot(p),h=w0.dot(p);
    if(f < -ru||g < -rv||h < -rw)continue;
    Bin& bin=grid[x+y*pr.nx];
    if(nearz>.001f&&f>ru&&g>rv&&h>rw)atomicMax(&bin.farZ,INT_MAX-__float_as_int(farz+.0005f));
    int k=atomicAdd(&bin.count,1);
    if(k<cap)bin.idx[k]=id;
 }
}
__global__ void clearBins(Bin* b,int n){
 int i=blockIdx.x*blockDim.x+threadIdx.x;
 if(i<n){b[i].count=0;b[i].farZ=0;}
}
template<bool ordered> __global__ void compact(Bin* bins,float* depth,int n){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=n)return;
 Bin& b=bins[i];int len=b.count;if(len>cap||len<2)return;
 float limit=b.farZ?__int_as_float(INT_MAX-b.farZ):1e30f;int k=0;
 for(int j=0;j<len;j++){int idx=b.idx[j];if(depth[idx]<=limit){
     int at=k++;
     if(ordered)while(at>0&&b.idx[at-1]>idx){b.idx[at]=b.idx[at-1];--at;}
     b.idx[at]=idx;
   }}
 b.count=k;
}
static float* zs;
static int* largeIds;
constexpr int W=64, MAXN=18;
static int *starts;
D int overlap(Pair a,F c,float h){
 int l=(c.x+h>=a.x.x)&(c.x-h<=a.x.y)&(c.y+h>=a.y.x)&(c.y-h<=a.y.y)&(c.z+h>=a.z.x)&(c.z-h<=a.z.y);
 int r=(c.x+h>=a.x.z)&(c.x-h<=a.x.w)&(c.y+h>=a.y.z)&(c.y-h<=a.y.w)&(c.z+h>=a.z.z)&(c.z-h<=a.z.w);
 return l+2*r;
}
__global__ void localize(int* roots,Pair* nodes,int n,int root,float radius){
 int i=blockIdx.x*blockDim.x+threadIdx.x;
 F c((i%W+.5f)*(64.f/W)-32,(i/W%W+.5f)*(64.f/W)-32,(i/(W*W)+.5f)*(64.f/W)-32);
 float h=32.f/W+1.0001f*radius+.0001f;
 int top=0,next=0;
 int stack[32],dest[32],depth[32];stack[0]=root;dest[0]=-1;depth[0]=0;
 int base=n+i*MAXN,result=root;
 while(top>=0){
    int id=stack[top],out=dest[top],d=depth[top--];
    while(id>=0&&d<10&&next<MAXN){
      Pair a=nodes[id];int mask=overlap(a,c,h);
      if(!mask)break;
      ++d;
      if(mask!=3){id=mask==1?a.child.x:a.child.y;continue;}
      id=base+next++;nodes[id]=a;
      ++top;stack[top]=a.child.x;dest[top]=id*2;depth[top]=d;
      ++top;stack[top]=a.child.y;dest[top]=id*2+1;depth[top]=d;
      break;
    }
    if(out<0)result=id;
    else if(out%2)nodes[out/2].child.y=id;else nodes[out/2].child.x=id;
 }
 roots[i]=result;
}
struct Material{float4 normal,albedo;};
static Tri *cams,*shads;
static Material* mat;
__global__ void prepare(const Triangle* orig,Material* m,int n,Tri* cam,Tri* sun,Scene s){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=n)return;
 const Triangle& t=orig[i];
 F a(t.v0),b=F(t.v1)-a,c=F(t.v2)-a;
 F d=b.cross(c).unit();
 F g=F(s.eye)-a,q=g.cross(b),normal=c.cross(b),w=c.cross(g);
 cam[i]={{normal.x,normal.y,normal.z,c.dot(q)},{w.x,w.y,w.z,0},{q.x,q.y,q.z,0}};
 F light=F(s.light).unit(),p=light.cross(c);
 float det=b.dot(p);
 F sv=b.cross(light),sn=b.cross(c);
 float h=fabsf(det)<1e-10f?0:__fdividef(1.f,det);
 p=p*h;sv=sv*h;sn=sn*h;
 sun[i]={{a.x,a.y,a.z,sn.x},{p.x,p.y,p.z,sn.y},{sv.x,sv.y,sv.z,sn.z}};
 m[i]={{d.x,d.y,d.z,t.mirror},{t.color[0],t.color[1],t.color[2],0}};
}
struct Q {
 const Tri *cam,*sun;

 const Material* materials;
 const int* roots;
 Bin* lightGrid;Project pr;
 Bin* grid;Bin* primary;

 const Pair* nodes; const Tri* ts; const Triangle* orig; int root;
 D const Triangle& triangle(int i)const{return orig[i];}
 template<bool any> D H trace(R r,float limit)const{
    int st[64]; int sp=0;int cur=root;
    if(any&&roots&&limit<4){
       F c=r.o;
       int x=__float2int_rd((c.x+32)*(W/64.f)),y=__float2int_rd((c.y+32)*(W/64.f)),z=__float2int_rd((c.z+32)*(W/64.f));
       if(unsigned(x|y|z)<W)cur=roots[x+W*(y+W*z)];
    }
    F d(inv(r.d.x),inv(r.d.y),inv(r.d.z)),o=r.o*d;
    int id=-1;
    while(true){
     while(cur>=0){
       const Pair* n=nodes+cur;Pair b={__ldg(&n->x),__ldg(&n->y),__ldg(&n->z),__ldg(&n->child)};
       float x=b.x.x*d.x-o.x,X=b.x.y*d.x-o.x,y=b.y.x*d.y-o.y,Y=b.y.y*d.y-o.y,z=b.z.x*d.z-o.z,Z=b.z.y*d.z-o.z;
       float u=b.x.z*d.x-o.x,U=b.x.w*d.x-o.x,v=b.y.z*d.y-o.y,Vv=b.y.w*d.y-o.y,w=b.z.z*d.z-o.z,W=b.z.w*d.z-o.z;
       float t=high(fminf(x,X),fminf(y,Y),fminf(z,Z)),s=high(fminf(u,U),fminf(v,Vv),fminf(w,W));
       bool l=fmaxf(t,.0002f)<=fminf(limit,low(fmaxf(x,X),fmaxf(y,Y),fmaxf(z,Z)));
       bool h=fmaxf(s,.0002f)<=fminf(limit,low(fmaxf(u,U),fmaxf(v,Vv),fmaxf(w,W)));
       if(!(l||h)){cur=INT_MIN;break;}
       bool first=l&&(!h||t<=s);
       cur=first?b.child.x:b.child.y;
       if(l&&h)st[sp++]=first?b.child.y:b.child.x;
     }
     if(cur!=INT_MIN){
       int i=~cur;
       while(true){
         const Tri* tptr=ts+i++;Tri m={__ldg(&tptr->a),__ldg(&tptr->b),__ldg(&tptr->c)};
         F a=vec(m.a),e=vec(m.b),f=vec(m.c),p=r.d.cross(f),g=r.o-a,q=g.cross(e);
         float det=e.dot(p),k=__fdividef(1.f,det),u=g.dot(p)*k,v=r.d.dot(q)*k,t=f.dot(q)*k;
         if((fabsf(det)>=1e-10f)&(u>=0)&(v>=0)&(u+v<=1)&(t>.0002f)&(t<limit)){
            id=__float_as_int(m.a.w);limit=t;if(any)return {t,id};
         }
         if(m.b.w!=0)break;
       }
     }
     if(!sp)break;
     cur=st[--sp];
    }
    return {limit,id};
 }
 D H closest(R r,float t){
    if(primary){
       Bin& b=*primary;primary=nullptr;
       int n=b.count;
       if(n<=cap){
         int id=-1;
         for(int j=0;j<n;j++){
           int i=b.idx[j];Tri m=cam[i];
           float det=r.d.dot(vec(m.a)),k=__fdividef(1.f,det),u=r.d.dot(vec(m.b))*k,v=r.d.dot(vec(m.c))*k,z=m.a.w*k;
           if((fabsf(det)>=1e-10f)&(u>=0)&(v>=0)&(u+v<=1)&(z>.0002f)&(z<t)){id=i;t=z;}
         }
         return {t,id};
       }
    }
    return trace<false>(r,t);
 }
 D bool blocked(R r,float t)const{
   if(t==1e20f&&lightGrid){
     F pt=lightPoint(pr(r.o));
     int x=__float2int_rd(pt.x),y=__float2int_rd(pt.y);
     if(unsigned(x)<L&&unsigned(y)<L){
       Bin& b=lightGrid[y*L+x];
       int n=b.count;
       if(n<=cap){
         for(int j=0;j<n;j++){
           int i=b.idx[j];Tri m=sun[i];F g=r.o-vec(m.a);
           float u=g.dot(vec(m.b)),v=g.dot(vec(m.c)),z=g.dot(F(m.a.w,m.b.w,m.c.w));
           if((u>=0)&(v>=0)&(u+v<=1)&(z>.0002f)&(z<t))return true;
         }
         return false;
       }
     }
   }
   return trace<true>(r,t).id>=0;
 }
};
__global__ __launch_bounds__(128,6) void run(Scene s,Q q,F* out,int base,int count){
 int i=base+blockIdx.x*blockDim.x+threadIdx.x;
 int px=i/s.spp;if(q.grid)q.primary=q.grid+px%s.width/tile+(px/s.width/tile)*((s.width+tile-1)/tile);
 if(i<count)out[i-base]=radiance<float>(s,i/s.spp,i%s.spp,q);
}
// One ambient ray per hit, with scalar reflection throughput.
D F shade(Scene s,Q q,int px,int sid){
 R r=camera<float>(s,px,sid);
 F result;
 float through=1;
 F l=F(s.light).unit();
 unsigned key=s.seed+unsigned(px)*0x9e3779b9u+unsigned(sid)*0x85ebca6bu;
 for(int depth=0;depth<s.max_depth;depth++,key+=0xc2b2ae35u){
   H hit=q.closest(r,1e20f);
   if(hit.id<0)return result+sky(r.d)*through;
   Material t=q.materials[hit.id];
   F n=vec(t.normal);
   if(n.dot(r.d)>0)n=n*(-1.f);
   F p=r.o+r.d*hit.t+n*.001f;
   float c=n.dot(l);
   float direct=c>0&&!q.blocked({p,l},1e20f)?.72f*c:0;
   F tx=(fabsf(n.z)<.8f?F(-n.y,n.x,0):F(n.z,0,-n.x)).unit();
   F ty=n.cross(tx);
   float x=2*sample<float>(key^0x68bc21ebu)-1,y=2*sample<float>(key^0x02e5be93u)-1;
   float z=.25f+.75f*sample<float>(key^0x967a889bu);
   F dir=(tx*x+ty*y+n*z).unit();
   float v=(q.trace<true>({p,dir},s.ao_radius).id>=0?.08f:.28f)+direct;
   float mirror=t.normal.w;
   result=result+vec(t.albedo)*(through*v*(1-mirror));
   if(mirror==0)break;
   through*=mirror;
   r={p,(r.d-n*(2*r.d.dot(n))).unit()};
 }
 return result;
}
__global__ __launch_bounds__(64,18) void fast(Scene s,Q q,F* out,int base,int count){
 int i=base+blockIdx.x*blockDim.x+threadIdx.x;
 int px=i/s.spp;
 if(q.grid)q.primary=q.grid+px%s.width/tile+(px/s.width/tile)*((s.width+tile-1)/tile);
 F c;
 if(i<count)c=shade(s,q,px,i%s.spp);
 #pragma unroll
 for(int j=4;j;j>>=1)c=c+F(__shfl_down_sync(~0,c.x,j),__shfl_down_sync(~0,c.y,j),__shfl_down_sync(~0,c.z,j));
 if(threadIdx.x%8==0&&i<count)out[(i-base)/8]=c;
}
__global__ void reduce(F* buf,float* out,int base,int n,int spp,int total){
 int i=(blockIdx.x*blockDim.x+threadIdx.x)/32;
 if(i>=n)return;
 F a;
 for(int j=threadIdx.x%32;j<spp;j+=32)a=a+buf[i*spp+j];
 for(int j=16;j;j>>=1)a=a+F(__shfl_down_sync(~0,a.x,j),__shfl_down_sync(~0,a.y,j),__shfl_down_sync(~0,a.z,j));
 if(threadIdx.x%32==0){a=a*(1.f/total);int k=3*(base+i);out[k]=a.x;out[k+1]=a.y;out[k+2]=a.z;}
}
static Pair *dn,*hn;
static Tri *dt,*ht;
static Triangle *orig;
static F* buf;
constexpr int chunk=4194304;
float4 pack(F a,float w){return make_float4(a.x,a.y,a.z,w);}
struct Box {
 __m128 l,h;
 void clear(){l=_mm_set1_ps(1e30f);h=_mm_set1_ps(-1e30f);}
 void add(Box b){l=_mm_min_ps(l,b.l);h=_mm_max_ps(h,b.h);}
 __m128 center()const{return _mm_add_ps(l,h);}
 float area()const{__m128 d=_mm_sub_ps(h,l);float x=d.m128_f32[0],y=d.m128_f32[1],z=d.m128_f32[2];return x*y+y*z+z*x;}
};
struct Item {Box b;__m128 c;};
struct Task {int l,r,depth;Box b,c;};
static Item *items;
static int* ids,*src,*temp;
struct Builder {
 const Triangle* t;
 std::mutex mu;
 std::condition_variable cv;
 struct Job {Task a;int* dest;};Job todo[4096];int pending=0,active=0;
 int leaf(int l,int r){
   for(int i=l;i<r;i++){
      int h=src[ids[i]];const Triangle& m=t[h];F a(m.v0);float bits;memcpy(&bits,&h,4);
      ht[i]={pack(a,bits),pack(F(m.v1)-a,i+1==r),pack(F(m.v2)-a,0)};
   }
   return ~l;
 }
 static int axis(Box c){
   __m128 d=_mm_sub_ps(c.h,c.l);
   float x=d.m128_f32[0],y=d.m128_f32[1],z=d.m128_f32[2];
   return y>x?(y>z?1:2):(x>z?0:2);
 }
 static Task bounds(int l,int r,int depth){
   Box b,c;b.clear();c.clear();
   for(int i=l;i<r;i++){const Item& v=items[ids[i]];b.add(v.b);c.add({v.c,v.c});}
   return {l,r,depth,b,c};
 }
 // Top levels use midpoint partitioning and smaller subtrees use binned SAH.
 int build(Task a){
   int l=a.l,r=a.r,n=r-l;
   if(n<=2||a.depth>=60)return leaf(l,r);
   constexpr int K=6;
   int k=axis(a.c),bestAxis=k;float overall=1e35f;int bestCut=1;
   int m=(l+r)/2;Task left{},right{};bool have=false;
   if(n>12500){
     left.b.clear();left.c.clear();right.b.clear();right.c.clear();
     int p=l,q=r;
     float split=(a.c.l.m128_f32[k]+a.c.h.m128_f32[k])*.5f;
     for(int i=l;i<r;i++){
       int index=ids[i];const Item& h=items[index];
       if(h.c.m128_f32[k]<split){
         temp[p++]=index;left.b.add(h.b);left.c.add({h.c,h.c});
       }else{
         temp[--q]=index;right.b.add(h.b);right.c.add({h.c,h.c});
       }
     }
     if(p>l&&p<r){
       m=p;have=true;memcpy(ids+l,temp+l,n*sizeof(int));
     }
   }
   for(int ii=0;!have&&ii<(n<2000?3:1);++ii){
   k=(axis(a.c)+ii)%3;
   float x=a.c.l.m128_f32[k],ext=a.c.h.m128_f32[k]-x;
   if(ext>1e-10f){
     float scale=(K-.0001f)/ext;
     auto index=[&](int id){return int((items[id].c.m128_f32[k]-x)*scale);};
     Box cent[K];if(n>=6000)for(auto& cb:cent)cb.clear();
     Box bins[K];int cnt[K]={};for(auto& b:bins)b.clear();
     if(n>=6000){
       for(int i=l;i<r;i++){int id=ids[i],j=index(id);bins[j].add(items[id].b);cent[j].add({items[id].c,items[id].c});cnt[j]++;}
     }else for(int i=l;i<r;i++){int id=ids[i],j=index(id);bins[j].add(items[id].b);cnt[j]++;}
     Box b;b.clear();float cost[K];int c=0;
     for(int i=K-1;i>0;i--){b.add(bins[i]);c+=cnt[i];cost[i]=b.area()*c;}
     b.clear();c=0;float best=1e35f;int cut=1;
     for(int i=1;i<K;i++){
       b.add(bins[i-1]);c+=cnt[i-1];float v=b.area()*c+cost[i];
       if(v<best){best=v;cut=i;}
     }
     if(n>=6000&&best<overall){
       left.b.clear();left.c.clear();right.b.clear();right.c.clear();
       for(int i=0;i<K;i++){auto& v=i<cut?left:right;v.b.add(bins[i]);v.c.add(cent[i]);}
       have=true;
     }
     if(best<overall){overall=best;bestAxis=k;bestCut=cut;}
   }}
   k=bestAxis;
   if(n<=4&&overall>=(n-.75f)*a.b.area())return leaf(l,r);
   if(overall<1e35f){
     float x=a.c.l.m128_f32[k],ext=a.c.h.m128_f32[k]-x;
     int cut=bestCut;
     float scale=(K-.0001f)/ext;
     auto index=[&](int id){return int((items[id].c.m128_f32[k]-x)*scale);};
     int p=l,q=r;
     while(p<q){if(index(ids[p])<cut)++p;else std::swap(ids[p],ids[--q]);}
     if(p>l&&p<r)m=p;else have=false;
   }
   if(have){left.l=l;left.r=right.l=m;right.r=r;left.depth=right.depth=a.depth+1;}
   else {left=bounds(l,m,a.depth+1);right=bounds(m,r,a.depth+1);}
   int id=m-1;
   auto dim=[&](int i){return make_float4(left.b.l.m128_f32[i]-1e-5f,left.b.h.m128_f32[i]+1e-5f,right.b.l.m128_f32[i]-1e-5f,right.b.h.m128_f32[i]+1e-5f);};
   hn[id]={dim(0),dim(1),dim(2),make_int4(0,0,0,0)};

   if(n>950){
     if(m-l<r-m){
       {std::lock_guard<std::mutex> guard(mu);todo[pending++]={right,&hn[id].child.y};}
       cv.notify_one();hn[id].child.x=build(left);
     }else{
       {std::lock_guard<std::mutex> guard(mu);todo[pending++]={left,&hn[id].child.x};}
       cv.notify_one();hn[id].child.y=build(right);
     }
   }else{
     hn[id].child.x=build(left);hn[id].child.y=build(right);
   }
   return id;
 }
 void work(){
   std::unique_lock<std::mutex> lock(mu);
   while(true){
     if(pending){
       Job j=todo[--pending];++active;lock.unlock();
       *j.dest=build(j.a);
       lock.lock();--active;
     }else if(!active){cv.notify_all();return;}
     else cv.wait(lock);
   }
 }
 Task ranges[4];int tally[4];
 void setup(int l,int n,int k=0){
   int cnt=l;
   Box bb,cc;bb.clear();cc.clear();
   for(int i=l;i<n;i++){
     __m128 a=_mm_loadu_ps(t[i].v0),b=_mm_loadu_ps(t[i].v1),c=_mm_loadu_ps(t[i].v2);
     Box v{_mm_min_ps(a,_mm_min_ps(b,c)),_mm_max_ps(a,_mm_max_ps(b,c))};
     __m128 c0=v.center();
     items[i]={v,c0};ids[i]=src[i]=i;
     bb.add(v);cc.add({c0,c0});
     if(_mm_movemask_ps(_mm_cmpgt_ps(_mm_sub_ps(v.h,v.l),_mm_set1_ps(1.87f)))&7)temp[cnt++]=i;
   }
   tally[k]=cnt;ranges[k]={l,n,0,bb,cc};
 }
 int extra,budget;
 // Split only the construction bounds. Leaf tests still use the original triangle.
 void subdivide(int k,int id,F a,F b,F c,int d){
   F ab=b-a,ac=c-a,bc=c-b;
   float x=ab.dot(ab),y=ac.dot(ac),z=bc.dot(bc);
   if(std::max(x,std::max(y,z))>10.5625f&&d<15&&extra<budget){
     int o=extra++;
     if(y>x&&y>=z)std::swap(b,c);
     else if(z>x&&z>=y)std::swap(a,c);
     F m=(a+b)*.5f;
     subdivide(k,id,a,m,c,d+1);
     subdivide(o,id,m,b,c,d+1);
     return;
   }
   __m128 p=_mm_set_ps(0,a.z,a.y,a.x),q=_mm_set_ps(0,b.z,b.y,b.x),r=_mm_set_ps(0,c.z,c.y,c.x);
   Box v{_mm_min_ps(p,_mm_min_ps(q,r)),_mm_max_ps(p,_mm_max_ps(q,r))};
   items[k]={v,v.center()};ids[k]=k;src[k]=id;
 }
 int run(int& n){
   if(n>=64000){
     std::thread a([&]{setup(0,n/4);}),b([&]{setup(n/4,n/2,1);}),c([&]{setup(n/2,n*3/4,2);});
     setup(n*3/4,n,3);a.join();b.join();c.join();
   }else setup(0,n);
   extra=n;budget=n+n/4;
   Task whole=ranges[0];
   for(int k=0;k<(n>=64000?4:1);k++){
     whole.b.add(ranges[k].b);whole.c.add(ranges[k].c);
     for(int j=ranges[k].l;j<tally[k]&&extra<budget;j++){
       int i=temp[j];subdivide(i,i,F(t[i].v0),F(t[i].v1),F(t[i].v2),0);
       whole.c.add({items[i].c,items[i].c});
     }
   }
   for(int i=n;i<extra;i++)whole.c.add({items[i].c,items[i].c});
   n=extra;whole.r=n;
   int root;
   todo[pending++]={whole,&root};
   std::thread pool[11];int nt=n<4000?0:11;
   for(int i=0;i<nt;i++)pool[i]=std::thread([&]{work();});
   work();for(int i=0;i<nt;i++)pool[i].join();return root;
 }
};
void init(int mt,int mp,int ms){
 mt=std::max(mt+mt/4,64);temp=new int[mt];src=new int[mt];items=new Item[mt];ids=new int[mt];
 cudaMalloc(&starts,W*W*W*4);cudaMalloc(&dn,(2*mt+W*W*W*MAXN)*sizeof(Pair));cudaMallocHost(&hn,2*mt*sizeof(Pair));
 cudaMalloc(&dt,mt*sizeof(Tri));cudaMallocHost(&ht,mt*sizeof(Tri));
 cudaMalloc(&lightBins,L*L*sizeof(Bin));cudaMalloc(&lz,mt*4);
 cudaMalloc(&bins,1024*1024*sizeof(Bin));cudaMalloc(&zs,mt*4);cudaMalloc(&largeIds,4097*4);
 cudaMalloc(&cams,mt*sizeof(Tri));cudaMalloc(&shads,mt*sizeof(Tri));
cudaMalloc(&mat,mt*sizeof(Material));
 cudaMalloc(&orig,mt*sizeof(Triangle));cudaMalloc(&buf,chunk*sizeof(F));
}
void render(const Scene& s,float* output){
 int n=s.triangle_count;
 cudaMemcpyAsync(orig,s.triangles,n*sizeof(Triangle),cudaMemcpyHostToDevice);
 prepare<<<(n+127)/128,128>>>(orig,mat,n,cams,shads,s);
 F u(s.u),v(s.v),w(s.w);
 float det=u.dot(v.cross(w));
 bool use=s.spp>=16&&s.width*s.height*s.spp>5000000&&fabsf(det)>1e-4f;
 if(use){
   F z=u.cross(v)*(1.f/det);
   Project pr{(v.cross(w)*(1.f/det)+z)*(.5f*s.width/tile),(z-w.cross(u)*(1.f/det))*(.5f*s.height/tile),z,(s.width+tile-1)/tile,(s.height+tile-1)/tile};
   int cells=pr.nx*pr.ny;
   clearBins<<<(cells+127)/128,128>>>(bins,cells);cudaMemsetAsync(largeIds,0,4);
   raster<1><<<n,32>>>(s,pr,bins,orig,zs,largeIds);
   raster<64><<<4096*64,128>>>(s,pr,bins,orig,zs,largeIds);
   compact<true><<<(cells+127)/128,128>>>(bins,zs,cells);
 }
 F light=F(s.light).unit(),axis=fabsf(light.z)<.8f?F(0,0,1):F(0,1,0),tx=axis.cross(light).unit();
 Project lp{tx*SCALE,light.cross(tx)*SCALE,light*(-1),L,L};
 bool shadow=s.width*s.height*s.spp>5000000&&s.ao_radius!=1e20f;
 if(shadow){
   clearBins<<<L*L/128,128>>>(lightBins,L*L);cudaMemsetAsync(largeIds,0,4);
   raster<1,true><<<n,32>>>(s,lp,lightBins,orig,lz,largeIds);
   raster<64,true><<<4096*64,128>>>(s,lp,lightBins,orig,lz,largeIds);
   compact<false><<<(L*L+127)/128,128>>>(lightBins,lz,L*L);
 }
 Builder b;b.t=s.triangles;int root=b.run(n);
 cudaMemcpyAsync(dn,hn,n*sizeof(Pair),cudaMemcpyHostToDevice);
 cudaMemcpyAsync(dt,ht,n*sizeof(Tri),cudaMemcpyHostToDevice);
 bool useLocal=s.ao&&s.ao_radius<4&&s.width*s.height*s.spp>5000000;
 // Cells prune subtrees outside the AO radius. Unexpanded branches retain their original roots.
 if(useLocal)localize<<<W*W*W/128,128>>>(starts,dn,n,root,s.ao_radius);
 Q q{cams,shads,mat,useLocal?starts:nullptr,shadow?lightBins:nullptr,lp,use?bins:nullptr,nullptr,dn,dt,orig,root};
 int pixels=s.width*s.height;
 for(int i=0;i<pixels;){
   int len=std::min(pixels-i,chunk/std::max(1,s.ao)/s.spp);
   bool single=s.spp%8==0&&s.ao==1;
   if(single)fast<<<(len*s.spp+63)/64,64>>>(s,q,buf,i*s.spp,(i+len)*s.spp);
   else run<<<(len*s.spp+127)/128,128>>>(s,q,buf,i*s.spp,(i+len)*s.spp);
   reduce<<<(len+3)/4,128>>>(buf,output,i,len,single?s.spp/8:s.spp,s.spp);i+=len;
 }
}
