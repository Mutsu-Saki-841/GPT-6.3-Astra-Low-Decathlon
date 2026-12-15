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
D int as(float v){return __float_as_int(v);}
D int mx3(int a,int b,int c){return __vimax3_s32(a,b,c);}
D int mn3(int a,int b,int c){return __vimin3_s32(a,b,c);}
D int entry(float a,float b,float c,float d,float e,float f){
 return mx3(max(min(as(a),as(b)),as(.0002f)),min(as(c),as(d)),min(as(e),as(f)));
}
D int leave(float a,float b,float c,float d,float e,float f,float t){
 return mn3(min(max(as(a),as(b)),as(t)),max(as(c),as(d)),max(as(e),as(f)));
}
struct Q {
 const Pair* nodes; const Tri* ts; const Triangle* orig; int root;
 D const Triangle& triangle(int i)const{return orig[i];}
 template<bool any> D H trace(R r,float limit)const{
    int st[64]; int sp=0;int cur=root,top=INT_MIN;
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
       if(l&&h){st[sp++]=top;top=first?b.child.y:b.child.x;}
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
     cur=top;top=st[--sp];
    }
    return {limit,id};
 }
 D H closest(R r,float t)const{return trace<false>(r,t);}
 D bool blocked(R r,float t)const{return trace<true>(r,t).id>=0;}
};
__global__ void run(Scene s,Q q,F* out,int base,int count){
 int i=base+blockIdx.x*blockDim.x+threadIdx.x;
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
   if(n<=3||a.depth>=60)return leaf(l,r);
   constexpr int K=8;
   int k=axis(a.c);
   float x=a.c.l.m128_f32[k],ext=a.c.h.m128_f32[k]-x;
   int m=(l+r)/2;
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
     if(n<=8&&best>=(n-1.3f)*a.b.area())return leaf(l,r);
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
 cudaMalloc(&orig,mt*sizeof(Triangle));cudaMalloc(&buf,chunk*sizeof(F));
}
void render(const Scene& s,float* output){
 int n=s.triangle_count;
 cudaMemcpyAsync(orig,s.triangles,n*sizeof(Triangle),cudaMemcpyHostToDevice);
 Builder b;b.t=s.triangles;int root=b.run(n);
 cudaMemcpyAsync(dn,hn,n*sizeof(Pair),cudaMemcpyHostToDevice);
 cudaMemcpyAsync(dt,ht,n*sizeof(Tri),cudaMemcpyHostToDevice);
 Q q{dn,dt,orig,root};
 int pixels=s.width*s.height;
 for(int i=0;i<pixels;){
   int len=std::min(pixels-i,chunk/std::max(1,s.ao)/s.spp);
   run<<<(len*s.spp+127)/128,128>>>(s,q,buf,i*s.spp,(i+len)*s.spp);
   reduce<<<(len+3)/4,128>>>(buf,output,i,len,s.spp);i+=len;
 }
}
