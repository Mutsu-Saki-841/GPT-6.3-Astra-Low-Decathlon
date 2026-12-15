#include <chrono>
#include <cstdio>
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
struct Q {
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
void init(int mt,int mp,int ms){
 mt=std::max(mt,64);
 cudaMalloc(&dn,2*mt*sizeof(Pair));cudaMallocHost(&hn,2*mt*sizeof(Pair));
 cudaMalloc(&dt,mt*sizeof(Tri));cudaMallocHost(&ht,mt*sizeof(Tri));
 cudaMalloc(&orig,mt*sizeof(Triangle));cudaMalloc(&buf,chunk*sizeof(F));
}
float4 pack(F a,float w){return make_float4(a.x,a.y,a.z,w);}
void render(const Scene& s,float* output){
 auto start=std::chrono::steady_clock::now();
 auto stamp=[&](){cudaDeviceSynchronize();auto end=std::chrono::steady_clock::now();fprintf(stderr,"%f ms\n",std::chrono::duration<double,std::milli>(end-start).count());start=end;};
 int n=s.triangle_count;
 cudaMemcpyAsync(orig,s.triangles,n*sizeof(Triangle),cudaMemcpyHostToDevice);
 SahBuilder b(s); stamp();
 auto code=[&](int i){return b.nodes[i].count?~b.nodes[i].start:i;};
 for(int i=0;i<int(b.nodes.size());i++){
   Node& m=b.nodes[i];
   if(m.count){
     for(int j=m.start;j<m.start+m.count;j++){
       int h=b.order[j];auto &t=s.triangles[h];F a(t.v0);
       float bits;memcpy(&bits,&h,4);
       ht[j]={pack(a,bits),pack(F(t.v1)-a,j==m.start+m.count-1),pack(F(t.v2)-a,0)};
     }
   }else{
     Node &l=b.nodes[m.left],&r=b.nodes[m.right];
     auto bounds=[&](int k){return make_float4(l.lo[k]-1e-5f,l.hi[k]+1e-5f,r.lo[k]-1e-5f,r.hi[k]+1e-5f);};
     hn[i]={bounds(0),bounds(1),bounds(2),make_int4(code(m.left),code(m.right),0,0)};
   }
 }
 cudaMemcpyAsync(dn,hn,b.nodes.size()*sizeof(Pair),cudaMemcpyHostToDevice);
 cudaMemcpyAsync(dt,ht,n*sizeof(Tri),cudaMemcpyHostToDevice);
 Q q{dn,dt,orig,code(0)};
 int pixels=s.width*s.height;
stamp();
 for(int phase=0;phase<4;phase++){
 Scene a=s;
 if(phase<2)a.max_depth=1;
 if(phase<3)a.ao=0;
 if(phase==0)a.light[0]=a.light[1]=a.light[2]=0;
 for(int i=0;i<pixels;){
   int len=std::min(pixels-i,chunk/std::max(1,s.ao)/s.spp);
   run<<<(len*s.spp+127)/128,128>>>(a,q,buf,i*s.spp,(i+len)*s.spp);
   reduce<<<(len+3)/4,128>>>(buf,output,i,len,s.spp);i+=len;
 }
stamp();}}
