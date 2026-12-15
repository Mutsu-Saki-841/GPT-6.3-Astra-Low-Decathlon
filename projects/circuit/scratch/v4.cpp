#include <cstdint>
#include <vector>
#include <algorithm>
#include <array>
#include <immintrin.h>
#include <omp.h>
#define WIN32_LEAN_AND_MEAN
#include <windows.h>

struct Circuit {
    int I, F, G, O, M, T;
    uint64_t seed;
    std::vector<int> d;
    std::vector<uint8_t> type;
    std::vector<int> in0, in1, in2;
    std::vector<int> out;
};
namespace {
using namespace std;
using U=uint64_t;
constexpr U delta=0x9E3779B97F4A7C15ULL;
inline U mix(U x){
    U z=x+delta;
    z=(z^(z>>30))*0xBF58476D1CE4E5B9ULL;
    z=(z^(z>>27))*0x94D049BB133111EBULL;
    return z^(z>>31);
}
// A literal is twice a node index plus its complement bit.
struct Node {int a,b,s,op;};
struct Graph {
    int base;
    vector<Node> nodes;
    vector<int> roots;
    Graph(const Circuit& c):base(2+c.I+c.F),nodes(base){
        nodes.reserve(base+c.G);
        vector<int> lit(base+c.G,-1);
        lit[0]=0;lit[1]=1;
        for(int j=2;j<base;++j) lit[j]=2*j;
        vector<int> stack;
        stack.reserve(c.G+4);
        auto visit=[&](int x){
            stack.push_back(x);
            while(!stack.empty()){
                int v=stack.back();
                if(lit[v]>=0){stack.pop_back();continue;}
                int k=v-base,t=c.type[k];
                int a=lit[c.in0[k]];
                if(a<0){stack.push_back(c.in0[k]);continue;}
                if(t==6){lit[v]=a^1;stack.pop_back();continue;}
                int b=lit[c.in1[k]];
                if(b<0){stack.push_back(c.in1[k]);continue;}
                int s=0;
                if(t==7){
                    int r=lit[c.in2[k]];
                    if(r<0){stack.push_back(c.in2[k]);continue;}
                    s=a;a=b;b=r;
                }
                stack.pop_back();
                lit[v]=make(a,b,s,t);
            }
            roots.push_back(lit[x]);
        };
        for(int x:c.d)visit(x);
        for(int x:c.out)visit(x);
    }
    int make(int a,int b,int s,int t){
        int inv=0;
        if(t==7){
            if(s&1){swap(a,b);s^=1;}
            if(!s||a==b)return a;
            if((a^b)==1){b=s;t=2;}
            else if(a<2||a/2==s/2){
                if((a&1)==0){a=s;t=0;}else{a=s^1;t=1;}
            }else if(b<2||b/2==s/2){
                if((b<2?b:1^(b&1))==0){b=s^1;t=0;}else{b=s;t=1;}
            }else{inv=a&1;a^=inv;b^=inv;}
        }
        if(t!=7){
            s=0;
            if(t>=3){inv=1;t-=3;}
            if(t==1){t=0;a^=1;b^=1;inv^=1;}
            if(t==2){inv^=(a^b)&1;a&=~1;b&=~1;}
            if(a>b)swap(a,b);
            if(t==2){
                if(!a)return b^inv;
                if(a==b)return inv;
            }else{
                if(!a||(a^b)==1)return inv;
                if(a==1||a==b)return b^inv;
            }
        }
        int id=nodes.size();
        nodes.push_back({a,b,s,t});
        return 2*id+inv;
    }
    void simplify(){
        int n=nodes.size();
        vector<int> rename(n),table(32768);
        for(int j=0;j<base;j++)rename[j]=2*j;
        auto lit=[&](int a){return rename[a>>1]^(a&1);};
        int top=base;
        for(int i=base;i<n;i++){
            auto [aa,bb,ss,t]=nodes[i];
            int a=lit(aa),b=lit(bb),s=lit(ss);
            int inv=0;
            if(t==7){
                if(s&1){swap(a,b);s^=1;}
                if(!s||a==b){rename[i]=a;continue;}
                if((a^b)==1){b=s;t=2;}
                else if(a<2||a/2==s/2){
                    if(a&1){a=s;b^=1;inv=1;}else a=s;
                    t=0;
                }else if(b<2||b/2==s/2){
                    if(b<2?b:1^(b&1)){b=s^1;a^=1;inv=1;}else b=s^1;
                    t=0;
                }else{inv=a&1;a^=inv;b^=inv;}
            }
            if(t!=7){
                s=0;
                if(t==2){inv^=(a^b)&1;a&=~1;b&=~1;}
                if(a>b)swap(a,b);
                if(t==2){
                    if(!a){rename[i]=b^inv;continue;}
                    if(a==b){rename[i]=inv;continue;}
                    if(b/2>=base&&nodes[b/2].op==2){
                        auto r=nodes[b/2];
                        if(r.a==a||r.b==a){rename[i]=r.a^r.b^a^inv;continue;}
                    }
                }else{
                    if(!a||(a^b)==1){rename[i]=inv;continue;}
                    if(a==1||a==b){rename[i]=b^inv;continue;}
                    if(b/2>=base&&nodes[b/2].op==0){
                        auto r=nodes[b/2];
                        if(r.a==a||r.b==a){
                            if(!(b&1)){rename[i]=b^inv;continue;}
                            b=r.a^r.b^a^1;
                        }else if(r.a==(a^1)||r.b==(a^1)){
                            rename[i]=((b&1)?a:0)^inv;continue;
                        }
                    }
                }
            }
            unsigned h=(unsigned(a)*27644437u+unsigned(b)*123456789u+unsigned(s)*98571u+t*13245u)>>17;
            int j=table[h];
            if(!j||nodes[j].a!=a||nodes[j].b!=b||nodes[j].s!=s||nodes[j].op!=t){
                j=top++;
                nodes[j]={a,b,s,t};
                table[h]=j;
            }
            rename[i]=2*j+inv;
        }
        nodes.resize(top);
        for(int &r:roots)r=lit(r);
    }
    vector<int> counts()const{
        vector<int> cnt(nodes.size());
        for(int r:roots)cnt[r/2]++;
        for(int i=(int)nodes.size()-1;i>=base;i--)if(cnt[i]){
            auto [a,b,s,t]=nodes[i];
            cnt[a/2]++;cnt[b/2]++;if(s)cnt[s/2]++;
        }
        return cnt;
    }
};

// Portable bit-parallel evaluator, also used for small inputs.
vector<U> generic(const Circuit& c,const Graph& g){
    vector<U> ans(c.M);
    #pragma omp parallel for num_threads(16) if(c.M>256)
    for(int l=0;l<c.M;l+=64){
        int n=min(c.M-l,64);
        vector<U> mem(g.nodes.size()),next(c.F);
        U state[64];
        for(int j=0;j<n;++j)state[j]=mix(c.seed^(l+j));
        auto get=[&](int a){return mem[a>>1]^U(-(a&1));};
        for(int t=0;t<c.T;++t){
            fill_n(mem.data()+2,c.I,0);
            for(int j=0;j<n;++j){
                U r=mix(state[j]);state[j]+=delta;
                for(int i=0;i<c.I;++i)mem[2+i]|=((r>>i)&1)<<j;
            }
            for(int i=g.base;i<(int)g.nodes.size();i++){
                auto [a,b,s,op]=g.nodes[i];
                U x=get(a),y=get(b);
                mem[i]=op==0?x&y:op==2?x^y:x^((x^y)&get(s));
            }
            for(int j=0;j<c.O;j++){
                U h=mix(U(t)*c.O+j),x=get(g.roots[c.F+j]);
                for(int i=0;i<n;i++)if(x>>i&1)ans[l+i]^=h;
            }
            for(int i=0;i<c.F;i++)next[i]=get(g.roots[i]);
            copy(next.begin(),next.end(),mem.begin()+2+c.I);
        }
    }
    return ans;
}
struct alignas(32) Word{U x[4];};
inline void inputs(Word* p,U* state){
    for(int k=0;k<4;k++){
        U x[64];
        for(int j=0;j<64;j++){x[j]=mix(state[j]);state[j]+=delta;}
        state+=64;
        U mask=0x5555555555555555ULL;
        for(int d=1;d<64;d*=2){
            for(int i=0;i<64;i=(i+d+1)&~d){
                U v=((x[i]>>d)^x[i+d])&mask;
                x[i]^=v<<d;x[i+d]^=v;
            }
            if(d<32)mask=~U(0)/((U(1)<<(2*d))+1);
        }
        for(int j=0;j<64;j++)p[j].x[k]=x[j];
    }
}
inline void digest(U* ans,const Word* out,int t,int n){
    for(int j=0;j<n;j++){
        U h=mix(U(t)*n+j);
        for(int k=0;k<4;k++){
            U x=out[j].x[k];
            for(int b=0;b<64;b++)ans[64*k+b]^=(-(x>>b&1))&h;
        }
    }
}

// Emit straight-line AVX2 code. RCX holds the signal array, RDX the next
// state and output array. YMM13,14 are scratch and YMM15 is all ones.
struct Program {
    unsigned char *start=nullptr,*p=nullptr;
    int size=0;
    using Fn=void(*)(Word*,Word*);
    Fn fn=nullptr;
    ~Program(){if(start)VirtualFree(start,0,MEM_RELEASE);}
    void byte(int x){*p++=(unsigned char)x;}
    void dw(int x){__builtin_memcpy(p,&x,4);p+=4;}
    static constexpr int And=0xdb,AndN=0xdf,Or=0xeb,Xor=0xef,Load=0x6f,Store=0x7f;
    void inst(int op,int d,int x,int y,int base=1){
        // Negative operands denote complemented slot indices (memory).
        int v=((d<8)<<7)|((15-x)<<3)|5;
        if(y<8){byte(0xc5);byte(v);}
        else{byte(0xc4);byte((v&128)|0x41);byte(v&127);}
        byte(op);
        int md=(d&7)<<3;
        if(y>=0)byte(192|md|(y&7));
        else{
            int disp=(~y)*32;
            if(disp==0)byte(md|base);
            else if(disp>=-128&&disp<=127){byte(64|md|base);byte(disp);}
            else{byte(128|md|base);dw(disp);}
        }
    }
    struct Info{int reg=-1,slot=-1,phase=0,next=0;};
    struct Uses{int a,b,s;};
    Program(const Graph& g){
        int n=g.nodes.size();
        start=p=(unsigned char*)VirtualAlloc(nullptr,128ull*(n+g.roots.size()+32),MEM_RESERVE|MEM_COMMIT,PAGE_READWRITE);
        if(!p)return;
        for(int i=6;i<16;i++)inst(Store,i,0,~i);
        inst(0x76,15,15,15);
        vector<Info> info(n);
        vector<Uses> uses(n);
        for(int i=0;i<g.base;i++)info[i].slot=i+16;
        size=g.base+16;
        for(int r:g.roots)info[r/2].next=n;
        for(int i=n-1;i>=g.base;i--)if(info[i].next){
            auto [a,b,s,t]=g.nodes[i];
            uses[i]={info[a/2].next,info[b/2].next,info[s/2].next};
            info[a/2].next=info[b/2].next=i;
            if(s)info[s/2].next=i;
        }
        int owner[13]={};
        int freeRegs=8191;
        vector<int> pool;
        auto release=[&](int x){
            auto &f=info[x];
            if(!f.next){
                if(f.reg>=0)freeRegs|=1<<f.reg;
                
            }
        };
        auto allocate=[&](int i){
            int r;
            if(freeRegs){
                r=__builtin_ctz(freeRegs);freeRegs^=1<<r;
            }else{
                r=0;
                for(int j=1;j<13;j++)if(info[owner[j]].next>info[owner[r]].next)r=j;
                Info& old=info[owner[r]];
                if(old.slot<0){
                    if(pool.empty())old.slot=size++;
                    else{old.slot=pool.back();pool.pop_back();}
                    inst(Store,r,0,~old.slot);
                }
                old.reg=-1;
            }
            owner[r]=i;
            info[i].reg=r;
            return r;
        };
        auto operand=[&](int a){auto &f=info[a];return f.reg>=0?f.reg:~f.slot;};
        auto reg=[&](int x,int tmp){
            if(x>=0)return x;
            inst(Load,tmp,0,x);return tmp;
        };
        for(int i=g.base;i<n;i++)if(info[i].next){
            auto [aa,bb,ss,t]=g.nodes[i];
            int a=aa/2,b=bb/2,s=ss/2;
            int x=operand(a),y=operand(b);
            int u=(aa&1)^info[a].phase,v=(bb&1)^info[b].phase;
            auto [na,nb,ns]=uses[i];
            info[a].next=na;info[b].next=nb;
            release(a);release(b);
            if(s){
                int z=operand(s),w=info[s].phase;
                info[s].next=ns;release(s);
                if(w){swap(x,y);swap(u,v);}
                if(u!=v){
                    inst(Xor,14,15,y);y=14;
                }
                x=reg(x,13);
                inst(Xor,14,x,y);
                inst(And,14,14,z);
                int d=allocate(i);
                inst(Xor,d,x,14);
                info[i].phase=u;
            }else{
                int op;
                if(t==2){op=Xor;info[i].phase=u^v;}
                else if(u==v){op=u?Or:And;info[i].phase=u;}
                else{op=AndN;if(v)swap(x,y);}
                if(x<0&&y>=0&&op!=AndN)swap(x,y);
                int d=allocate(i);
                inst(op,d,reg(x,13),y);
            }
            for(int x:{a,b,s})if(x>=g.base&&!info[x].next&&info[x].slot>=0)pool.push_back(info[x].slot);
        }
        int k=0;
        for(int r:g.roots){
            int x=operand(r/2);
            if((r&1)^info[r/2].phase){inst(Xor,13,15,x);x=13;}
            inst(Store,reg(x,13),0,~k++,2);
        }
        for(int i=6;i<16;i++)inst(Load,i,0,~i);
        byte(0xc5);byte(0xf8);byte(0x77);byte(0xc3);
        DWORD prev;
        if(VirtualProtect(start,p-start,PAGE_EXECUTE_READ,&prev)){
            FlushInstructionCache(GetCurrentProcess(),start,p-start);
            fn=(Fn)start;
        }
    }
};
}
std::vector<uint64_t> simulate(const Circuit& c){
    Graph g(c);if(g.nodes.size()<0.8*c.G)g.simplify();
    if(c.I!=64||c.M%256||c.G<1024)return generic(c,g);
    Program prog(g);
    if(!prog.fn)return generic(c,g);
    std::vector<U> ans(c.M);
    #pragma omp parallel for num_threads(16) schedule(static)
    for(int m=0;m<c.M;m+=256){
        std::vector<Word> mem(prog.size),out(c.F+c.O);
        U state[256];
        for(int j=0;j<256;j++)state[j]=mix(c.seed^(m+j));
        for(int t=0;t<c.T;t++){
            inputs(mem.data()+18,state);
            prog.fn(mem.data(),out.data());
            digest(ans.data()+m,out.data()+c.F,t,c.O);
            __builtin_memcpy(mem.data()+82,out.data(),c.F*sizeof(Word));
        }
    }
    return ans;
}

