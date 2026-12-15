#define PAR_DEPTH 4
#include "bvh.hpp"
using F=V<float>;
using R=Ray<float>;
using H=Hit<float>;
struct Pair {float4 x,y,z;int4 child;};
struct Tri {float4 a,b,c;};
#define D __device__ __forceinline__
D F vec(float4 a){return F(a.x,a.y,a.z);}
D float inv(float x){return __frcp_rn(fabsf(x)<1e-25f?copysignf(1e-25f,x):x);}
D float low(float x,float y,float z){return fminf(fminf(x,y),z);}
D float high(float x,float y,float z){return fmaxf(fmaxf(x,y),z);}
constexpr int tile=2,cap=64;
struct Bin {int count;int farZ;int idx[cap];};
static Bin* bins;
struct Project {
 F a,b,c;
 int nx,ny;
 D F operator()(F p)const{return F(a.dot(p),b.dot(p),c.dot(p));}
};
D F edge(F a,F b){return a.cross(b);}
D float boxRad(F a){return (fabsf(a.x)+fabsf(a.y))*.502f+fabsf(a.z)*.000005f+.00001f;}
constexpr int L=1536;
constexpr float SCALE=32;
static Bin* lightBins;
static float* lz;
D F lightPoint(F a){return F(a.x+L/2,a.y+L/2,1);}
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
    if(nearz>.001f&&(f < -ru||g < -rv||h < -rw))continue;
    Bin& bin=grid[x+y*pr.nx];
    if(nearz>.001f&&f>ru&&g>rv&&h>rw)atomicMax(&bin.farZ,INT_MAX-__float_as_int(farz+.0005f));
    int k=atomicAdd(&bin.count,1);
    if(k<cap)bin.idx[k]=id;
 }
}
__global__ void compact(Bin* bins,float* depth,int n){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=n)return;
 Bin& b=bins[i];int len=b.count;if(len>cap||!b.farZ)return;
 float limit=__int_as_float(INT_MAX-b.farZ);int k=0;
 for(int j=0;j<len;j++){int idx=b.idx[j];if(depth[idx]<=limit)b.idx[k++]=idx;}
 b.count=k;
}
static float* zs;
static int* largeIds;
constexpr int G=256;
constexpr int M=8000000;
struct Grid {int *head;int2* links;int* num;Tri* list;};
static Grid vg;
D int place(int x,int y,int z){return (y*G+z)*G+x;}
D int indexOf(float a){return max(0,min(G-1,__float2int_rd(a)));}
D bool sep(F e,F f,F d){
 F u(e.y,-e.x,0),v(e.z,0,-e.x),w(0,e.z,-e.y);
 F l(u.dot(f),v.dot(f),w.dot(f)),p(u.dot(d),v.dot(d),w.dot(d));
 float x=fabsf(e.x),y=fabsf(e.y),z=fabsf(e.z);
 F h=F(x+y,x+z,y+z)*.501f;
 return (p.x>fmaxf(0,l.x)+h.x)|(p.x<fminf(0,l.x)-h.x)|
        (p.y>fmaxf(0,l.y)+h.y)|(p.y<fminf(0,l.y)-h.y)|
        (p.z>fmaxf(0,l.z)+h.z)|(p.z<fminf(0,l.z)-h.z);
}
__global__ void voxels(const Triangle* ts,Grid g){
 int id=blockIdx.x;
 const Triangle& t=ts[id];F off(G/2,G/2,G/2);
 F a=F(t.v0)*(G/64)+off,b=F(t.v1)*(G/64)+off,c=F(t.v2)*(G/64)+off;
 int x=indexOf(low(a.x,b.x,c.x)-.001f),y=indexOf(low(a.y,b.y,c.y)-.001f),z=indexOf(low(a.z,b.z,c.z)-.001f);
 int w=indexOf(high(a.x,b.x,c.x)+.001f)-x+1,h=indexOf(high(a.y,b.y,c.y)+.001f)-y+1,k=indexOf(high(a.z,b.z,c.z)+.001f)-z+1;
 F e=b-a,f=c-a,n=e.cross(f);
 float r=(fabsf(n.x)+fabsf(n.y)+fabsf(n.z))*.502f;
 if(w*h*k>1000000){if(!threadIdx.x)atomicExch(g.num+1,1);return;}
 for(int j=threadIdx.x;j<w*h*k;j+=blockDim.x){
   int X=x+j%w,Y=y+j/w%h,Z=z+j/(w*h);
   F d=F(X+.5f,Y+.5f,Z+.5f)-a;
   if(fabsf(n.dot(d))>r||sep(e,f,d)||sep(f,e,d)||sep(c-b,a-b,d-e))continue;
   int i=atomicAdd(g.num,1)+1;
   if(i>=M){atomicExch(g.num+1,1);return;}
   int last=atomicExch(g.head+place(X,Y,Z),i);
   g.links[i]=make_int2(id,last);
 }
}

__global__ void flat(Grid g,const Triangle* orig){
 int j=blockIdx.x*blockDim.x+threadIdx.x;
 int i=g.head[j];if(i==0)return;
 int count=0;
 for(int k=i;k;k=g.links[k].y)if(++count>=255){atomicExch(g.num+1,1);return;}
 int off=atomicAdd(g.num+2,count);
 g.head[j]=off<<8|count;
 for(int k=i;k;k=g.links[k].y){
   int id=g.links[k].x;const Triangle& tri=orig[id];F a(tri.v0),b=F(tri.v1)-a,c=F(tri.v2)-a;
   g.list[off++]={{a.x,a.y,a.z,__int_as_float(id)},{b.x,b.y,b.z,0},{c.x,c.y,c.z,0}};
 }
}
struct Q {
 Grid g;
 D bool voxel(R r,float t)const{
    F p=r.o*(G/64)+F(G/2,G/2,G/2);
    int x=__float2int_rd(p.x),y=__float2int_rd(p.y),z=__float2int_rd(p.z);
    F a(fabsf(inv(r.d.x)),fabsf(inv(r.d.y)),fabsf(inv(r.d.z)));
    int dx=r.d.x>0?1:-1,dy=r.d.y>0?1:-1,dz=r.d.z>0?1:-1;
    float X=(dx>0?(x+1)-p.x:p.x-x)*a.x,Y=(dy>0?(y+1)-p.y:p.y-y)*a.y,Z=(dz>0?(z+1)-p.z:p.z-z)*a.z;
    unsigned next=0;
    while(true){
      if(!next){
        do{
          if(unsigned(x|y|z)>=G)return false;
          next=g.head[place(x,y,z)];
          float m=low(X,Y,Z);
          x+=m==X?dx:0;y+=m==Y?dy:0;z+=m==Z?dz:0;
          X+=m==X?a.x:0;Y+=m==Y?a.y:0;Z+=m==Z?a.z:0;
          if(m>t*(G/64))x=G;
        }while(!next);
      }
      int offset=next>>8,end=offset+(next&255);next=0;
      for(;offset<end;++offset){
        Tri m=g.list[offset];
        F b=vec(m.a),e=vec(m.b),f=vec(m.c),u=r.d.cross(f),s=r.o-b,q=s.cross(e);
        float det=e.dot(u),k=__frcp_rn(det),U=s.dot(u)*k,v=r.d.dot(q)*k,d=f.dot(q)*k;
        if((fabsf(det)>=1e-10f)&(U>=0)&(v>=0)&(U+v<=1)&(d>.0002f)&(d<t))return true;
      }

    }
    return false;
 }

 Bin* lightGrid;Project pr;
 Bin* grid;Bin* primary;

 const Pair* nodes; const Tri* ts; const Triangle* orig; int root;
 D const Triangle& triangle(int i)const{return orig[i];}
 template<bool any> D H trace(R r,float limit)const{
    int st[64]; int sp=0;int cur=root;
    F d(inv(r.d.x),inv(r.d.y),inv(r.d.z)),o=r.o*d;
    int id=-1;
    while(true){
     while(cur>=0){
       Pair b=nodes[cur];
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
         Tri m=ts[i++];
         F a=vec(m.a),e=vec(m.b),f=vec(m.c),p=r.d.cross(f),g=r.o-a,q=g.cross(e);
         float det=e.dot(p),k=__frcp_rn(det),u=g.dot(p)*k,v=r.d.dot(q)*k,t=f.dot(q)*k;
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
 D bool occlude(R r,float limit)const{
    int st[64],sp=0,cur=root;
    F d(inv(r.d.x),inv(r.d.y),inv(r.d.z)),o=r.o*d;
    int leaf=0;
    for(;;){
       if(cur<0&&cur!=INT_MIN){leaf=cur;cur=sp?st[--sp]:INT_MIN;}
       while(cur>=0){
       Pair b=nodes[cur];
       float x=b.x.x*d.x-o.x,X=b.x.y*d.x-o.x,y=b.y.x*d.y-o.y,Y=b.y.y*d.y-o.y,z=b.z.x*d.z-o.z,Z=b.z.y*d.z-o.z;
       float u=b.x.z*d.x-o.x,U=b.x.w*d.x-o.x,v=b.y.z*d.y-o.y,Vv=b.y.w*d.y-o.y,w=b.z.z*d.z-o.z,W=b.z.w*d.z-o.z;
       float t=high(fminf(x,X),fminf(y,Y),fminf(z,Z)),s=high(fminf(u,U),fminf(v,Vv),fminf(w,W));
       bool l=fmaxf(t,.0002f)<=fminf(limit,low(fmaxf(x,X),fmaxf(y,Y),fmaxf(z,Z)));
       bool h=fmaxf(s,.0002f)<=fminf(limit,low(fmaxf(u,U),fmaxf(v,Vv),fmaxf(w,W)));

          int next=(l&&(!h||t<=s))?b.child.x:b.child.y;
          if(l&&h)st[sp++]=t<=s?b.child.y:b.child.x;
          if(!l&&!h)next=sp?st[--sp]:INT_MIN;
          cur=next;
          if(cur<0&&cur!=INT_MIN&&!leaf){leaf=cur;cur=sp?st[--sp]:INT_MIN;}
          if(!__any_sync(__activemask(),!leaf))break;
       }
       while(leaf){
          int i=~leaf;
          while(true){
            Tri m=ts[i++];
            F a=vec(m.a),e=vec(m.b),f=vec(m.c),p=r.d.cross(f),g=r.o-a,q=g.cross(e);
            float det=e.dot(p),k=__frcp_rn(det),u=g.dot(p)*k,v=r.d.dot(q)*k,t=f.dot(q)*k;
            if((fabsf(det)>=1e-10f)&(u>=0)&(v>=0)&(u+v<=1)&(t>.0002f)&(t<limit))return true;
            if(m.b.w!=0)break;
          }
          leaf=0;
          if(cur<0&&cur!=INT_MIN){leaf=cur;cur=sp?st[--sp]:INT_MIN;}
       }
       if(cur==INT_MIN)return false;
    }
 }
 D H closest(R r,float t){
    if(primary){
       Bin& b=*primary;primary=nullptr;
       int n=b.count;
       if(n<=cap){
         int id=-1;
         for(int j=0;j<n;j++){
           int i=b.idx[j];const Triangle& m=orig[i];
           F a(m.v0),e=F(m.v1)-a,f=F(m.v2)-a,p=r.d.cross(f),g=r.o-a,q=g.cross(e);
           float det=e.dot(p),k=__frcp_rn(det),u=g.dot(p)*k,v=r.d.dot(q)*k,z=f.dot(q)*k;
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
           int i=b.idx[j];const Triangle& m=orig[i];
           F a(m.v0),e=F(m.v1)-a,f=F(m.v2)-a,p=r.d.cross(f),g=r.o-a,q=g.cross(e);
           float det=e.dot(p),k=__frcp_rn(det),u=g.dot(p)*k,v=r.d.dot(q)*k,z=f.dot(q)*k;
           if((fabsf(det)>=1e-10f)&(u>=0)&(v>=0)&(u+v<=1)&(z>.0002f)&(z<t))return true;
         }
         return false;
       }
     }
   }
   if(g.head&&t<=3&&g.num[1]==0&&high(fabsf(r.o.x),fabsf(r.o.y),fabsf(r.o.z))<32.f)return voxel(r,t);
   return occlude(r,t);
 }
};
__global__ __launch_bounds__(128,6) void run(Scene s,Q q,F* out,int base,int count){
 int i=base+blockIdx.x*blockDim.x+threadIdx.x;
 int px=i/s.spp;if(q.grid)q.primary=q.grid+px%s.width/tile+(px/s.width/tile)*((s.width+tile-1)/tile);
 if(i<count)out[i-base]=radiance<float>(s,i/s.spp,i%s.spp,q);
}
__global__ void reduce(F* buf,float* out,int base,int n,int spp){
 int i=(blockIdx.x*blockDim.x+threadIdx.x)/32;
 if(i>=n)return;
 F a;
 for(int j=threadIdx.x%32;j<spp;j+=32)a=a+buf[i*spp+j];
 for(int j=16;j;j>>=1)a=a+F(__shfl_down_sync(~0,a.x,j),__shfl_down_sync(~0,a.y,j),__shfl_down_sync(~0,a.z,j));
 if(threadIdx.x%32==0){a=a*(1.f/spp);int k=3*(base+i);out[k]=a.x;out[k+1]=a.y;out[k+2]=a.z;}
}
static Pair *dn,*hn;
static Tri *dt,*ht;
static Triangle *orig;
static F* buf;
constexpr int chunk=2097152;
float4 pack(F a,float w){return make_float4(a.x,a.y,a.z,w);}
#include <immintrin.h>
#include <mutex>
#include <condition_variable>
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
static int* ids;
struct Builder {
 const Triangle* t;
 std::mutex mu;
 std::condition_variable cv;
 struct Job {Task a;int* dest;};Job todo[4096];int pending=0,active=0;
 int leaf(int l,int r){
   for(int i=l;i<r;i++){
      int h=ids[i];const Triangle& m=t[h];F a(m.v0);float bits;memcpy(&bits,&h,4);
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
 int build(Task a){
   int l=a.l,r=a.r,n=r-l;
   if(n<=2||a.depth>=60)return leaf(l,r);
   constexpr int K=8;
   int k=axis(a.c),bestAxis=k;float overall=1e35f;int bestCut=1;
   int m=(l+r)/2;
   for(int ii=0;ii<(n<6000?3:1);++ii){
   k=(axis(a.c)+ii)%3;
   float x=a.c.l.m128_f32[k],ext=a.c.h.m128_f32[k]-x;
   if(ext>1e-10f){
     float scale=(K-.0001f)/ext;
     auto index=[&](int id){return int((items[id].c.m128_f32[k]-x)*scale);};
     Box bins[K];int cnt[K]={};for(auto& b:bins)b.clear();
     for(int i=l;i<r;i++){int id=ids[i],j=index(id);bins[j].add(items[id].b);cnt[j]++;}
     Box b;b.clear();float cost[K];int c=0;
     for(int i=K-1;i>0;i--){b.add(bins[i]);c+=cnt[i];cost[i]=b.area()*c;}
     b.clear();c=0;float best=1e35f;int cut=1;
     for(int i=1;i<K;i++){
       b.add(bins[i-1]);c+=cnt[i-1];float v=b.area()*c+cost[i];
       if(v<best){best=v;cut=i;}
     }
     if(best<overall){overall=best;bestAxis=k;bestCut=cut;}
   }}
   k=bestAxis;
   if(n<=6&&overall>=(n-1.f)*a.b.area())return leaf(l,r);
   if(overall<1e35f){
     float x=a.c.l.m128_f32[k],ext=a.c.h.m128_f32[k]-x;
     int cut=bestCut;
     float scale=(K-.0001f)/ext;
     auto index=[&](int id){return int((items[id].c.m128_f32[k]-x)*scale);};
     int p=l,q=r;
     while(p<q){if(index(ids[p])<cut)++p;else std::swap(ids[p],ids[--q]);}
     if(p>l&&p<r)m=p;
   }
   Task left=bounds(l,m,a.depth+1),right=bounds(m,r,a.depth+1);
   int id=m-1;
   auto dim=[&](int i){return make_float4(left.b.l.m128_f32[i]-1e-5f,left.b.h.m128_f32[i]+1e-5f,right.b.l.m128_f32[i]-1e-5f,right.b.h.m128_f32[i]+1e-5f);};
   hn[id]={dim(0),dim(1),dim(2),make_int4(0,0,0,0)};

   if(n>1800){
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
 int run(int n){
   for(int i=0;i<n;i++){
     __m128 a=_mm_loadu_ps(t[i].v0),b=_mm_loadu_ps(t[i].v1),c=_mm_loadu_ps(t[i].v2);
     Box v{_mm_min_ps(a,_mm_min_ps(b,c)),_mm_max_ps(a,_mm_max_ps(b,c))};
     items[i]={v,v.center()};ids[i]=i;
   }
   int root;
   todo[pending++]={bounds(0,n,0),&root};
   std::thread pool[11];int nt=n<4000?0:11;
   for(int i=0;i<nt;i++)pool[i]=std::thread([&]{work();});
   work();for(int i=0;i<nt;i++)pool[i].join();return root;
 }
};
void init(int mt,int mp,int ms){
 mt=std::max(mt,64);items=new Item[mt];ids=new int[mt];
 cudaMalloc(&dn,2*mt*sizeof(Pair));cudaMallocHost(&hn,2*mt*sizeof(Pair));
 cudaMalloc(&dt,mt*sizeof(Tri));cudaMallocHost(&ht,mt*sizeof(Tri));
 cudaMalloc(&lightBins,L*L*sizeof(Bin));cudaMalloc(&lz,mt*4);
 cudaMalloc(&bins,1024*1024*sizeof(Bin));cudaMalloc(&zs,mt*4);cudaMalloc(&largeIds,4097*4);
 cudaMalloc(&vg.head,G*G*G*sizeof(int));cudaMalloc(&vg.links,M*sizeof(int2));cudaMalloc(&vg.num,12);cudaMalloc(&vg.list,sizeof(Tri)*M);
 cudaMalloc(&orig,mt*sizeof(Triangle));cudaMalloc(&buf,chunk*sizeof(F));
}
void render(const Scene& s,float* output){
 int n=s.triangle_count;
 cudaMemcpyAsync(orig,s.triangles,n*sizeof(Triangle),cudaMemcpyHostToDevice);
 F u(s.u),v(s.v),w(s.w);
 float det=u.dot(v.cross(w));
 bool use=s.spp>=8&&fabsf(det)>1e-4f;
 if(use){
   F z=u.cross(v)*(1.f/det);
   Project pr{(v.cross(w)*(1.f/det)+z)*(.5f*s.width/tile),(z-w.cross(u)*(1.f/det))*(.5f*s.height/tile),z,(s.width+tile-1)/tile,(s.height+tile-1)/tile};
   int cells=pr.nx*pr.ny;
   cudaMemsetAsync(bins,0,cells*sizeof(Bin));cudaMemsetAsync(largeIds,0,4);
   raster<1><<<n,32>>>(s,pr,bins,orig,zs,largeIds);
   raster<128><<<4096*128,128>>>(s,pr,bins,orig,zs,largeIds);
   compact<<<(cells+127)/128,128>>>(bins,zs,cells);
 }
 F light=F(s.light).unit(),axis=fabsf(light.z)<.8f?F(0,0,1):F(0,1,0),tx=axis.cross(light).unit();
 Project lp{tx*SCALE,light.cross(tx)*SCALE,light*(-1),L,L};
 bool shadow=s.width*s.height*s.spp>2000000&&s.ao_radius!=1e20f;
 if(shadow){
   cudaMemsetAsync(lightBins,0,L*L*sizeof(Bin));cudaMemsetAsync(largeIds,0,4);
   raster<1,true><<<n,32>>>(s,lp,lightBins,orig,lz,largeIds);
   raster<128,true><<<4096*128,128>>>(s,lp,lightBins,orig,lz,largeIds);
   compact<<<(L*L+127)/128,128>>>(lightBins,lz,L*L);
 }
 bool grid=s.ao&&s.ao_radius<=3&&s.width*s.height*s.spp>3000000;
 if(grid){
   cudaMemsetAsync(vg.head,0,G*G*G*4);cudaMemsetAsync(vg.num,0,12);
   voxels<<<n,64>>>(orig,vg);flat<<<G*G*G/128,128>>>(vg,orig);
 }
 Builder b;b.t=s.triangles;int root=b.run(n);
 cudaMemcpyAsync(dn,hn,n*sizeof(Pair),cudaMemcpyHostToDevice);
 cudaMemcpyAsync(dt,ht,n*sizeof(Tri),cudaMemcpyHostToDevice);
 Q q{grid?vg:Grid{},shadow?lightBins:nullptr,lp,use?bins:nullptr,nullptr,dn,dt,orig,root};
 int pixels=s.width*s.height;
 for(int i=0;i<pixels;){
   int len=std::min(pixels-i,chunk/std::max(1,s.ao)/s.spp);
   run<<<(len*s.spp+127)/128,128>>>(s,q,buf,i*s.spp,(i+len)*s.spp);
   reduce<<<(len+3)/4,128>>>(buf,output,i,len,s.spp);i+=len;
 }
}
