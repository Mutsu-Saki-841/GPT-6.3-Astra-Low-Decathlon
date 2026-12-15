#include <cstdio>
#include <chrono>
#include <memory>
#include <cstdint>
#include <vector>
#include <algorithm>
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
// Match carry = (x & y) | ((x ^ y) & z), sum = (x ^ y) ^ z.
// Verify row connectivity and the operand of every partial product.
// Each cell keeps six signal positions so intermediate taps remain accessible.
struct Blocks {
    struct Group{vector<int> inputs,seq;int cursor=0;};
    vector<Group> groups;
    vector<int> owner;

    Blocks(const Circuit& c){
        int base=c.F+c.I+2, n=base+c.G;
        if(c.G<10000)return;

        auto op=[&](int x){return x<base?-1:int(c.type[x-base]);};
        auto a=[&](int x){return c.in0[x-base];};
        auto b=[&](int x){return c.in1[x-base];};
        vector<int> sum(n),prev(n),child(n);
        #pragma omp parallel for num_threads(16) schedule(static)
        for(int i=base;i<n;i++)if(op(i)==2){
            __atomic_store_n(&sum[a(i)],i,__ATOMIC_RELAXED);
        }else if(op(i)==1){
            int u=a(i),v=b(i);
            if(op(u)!=0||op(v)!=0)continue;
            int h=a(v),z=b(v);
            if(op(h)!=2||a(u)!=a(h)||b(u)!=b(h)||op(b(u))!=0)continue;
            prev[i]=z;
            __atomic_store_n(&child[z],i,__ATOMIC_RELAXED);
        }
        vector<int> tops;
        for(int i=base;i<n;i++)if(prev[i]&&!child[i]){
            int x=a(a(i));
            if(x&& !prev[x])continue;
            if(x)child[x]=i;
            tops.push_back(i);
        }
        owner.resize(n);
        vector<Group> found(tops.size());
        groups.reserve(tops.size()/5);
        #pragma omp parallel for num_threads(16) schedule(static)
        for(int jtop=0;jtop<(int)tops.size();jtop++){
            int top=tops[jtop];
            if(child[top])continue;
            int rows=0;
            int cr[33][33],w=0;
            int idx=top;
            bool good=true;
            while(idx&&rows<32){
                int j=0,x=idx;
                while(prev[x]&&j<32){cr[rows][j++]=x;x=prev[x];}
                if(j<3||j>=32||op(x)!=0||(w&&w!=j+1)){good=false;break;}
                cr[rows][j]=x;
                w=j+1;
                idx=a(a(idx));
                if(idx&&!prev[idx]){good=false;break;}
                rows++;
            }
            if(!good||rows!=w-1||idx)continue;
            Group group;
            auto& seq=group.seq;
            seq.resize(w*w*6);
            int A[32]={},B[32]={};
            auto pp=[&](int x,int k,int j){
                if(op(x)!=0){good=false;return;}
                if(!j||(!k&&j==1))A[k]=a(x);
                if(!k||(!j&&k==1))B[j]=b(x);
                if(A[k]!=a(x)||B[j]!=b(x))good=false;
            };
            int first=cr[rows-1][w-1];
            pp(b(first),0,1);
            for(int k=1;k<w;k++){
                int x=cr[rows-1][w-k];
                int y=k==1?a(x):a(a(x));
                pp(y,k,0);seq[6*k]=y;
            }
            for(int j=1;j<w&&good;j++){
                for(int k=0;k<w;k++){
                    int x=cr[rows-j][w-1-k];
                    int p=k?b(a(x)):b(x);
                    pp(p,k,j);
                    if(j>1&&k<w-1){
                        int up=cr[rows-j+1][w-2-k];
                        int s=k?a(a(x)):a(x);
                        if(op(s)!=2||a(s)!=a(b(up))||b(s)!=b(b(up)))good=false;
                        seq[6*((j-1)*w+k+1)+3]=s;
                    }
                }
            }
            if(!good)continue;
            group.inputs.reserve(w*2);
            for(int i=0;i<w;i++){group.inputs.push_back(A[i]);group.inputs.push_back(B[i]);}
            for(int j=1;j<w;j++)for(int k=0;k<w;k++){
                int x=cr[rows-j][w-1-k],q=6*(j*w+k);
                seq[q+5]=x;
                if(!k){seq[q]=b(x);continue;}
                int u=a(x),v=b(x),h=a(v),s=sum[h];
                seq[q]=b(u);seq[q+1]=h;seq[q+2]=u;
                if(!seq[q+3]&&s&&a(s)==h&&b(s)==b(v))seq[q+3]=s;
                seq[q+4]=v;
            }
            found[jtop]=std::move(group);
        }
        for(auto& group:found)if(!group.inputs.empty()){
            bool good=true;
            for(int x:group.seq)if(x&&owner[x])good=false;
            if(!good)continue;

            groups.push_back(std::move(group));
            for(int x:groups.back().seq)if(x)owner[x]=groups.size();
        }
        if(groups.empty())owner.clear();
    }
};
struct Macro{
    int lo,hi,w;
    vector<int> inputs;
};
struct Graph {
    vector<Macro> macros;
    int base;
    vector<Node> nodes;
    vector<int> roots;
    Graph(const Circuit& c,bool group=true):base(2+c.I+c.F),nodes(base){
        nodes.reserve(base+c.G+c.G/4);
        // In a postorder walk, replace the packed source tuple with its
        // literal as soon as all operands are known. Bit 63 marks completion.
        if(c.G>10000 && c.G+base<(1<<20) && (count(c.type.begin(),c.type.end(),0)<c.G/3||
                          count(c.type.begin(),c.type.end(),1)<c.G/8)){
            constexpr U done=U(1)<<63,mask=(1<<20)-1;
            unique_ptr<U[]> raw(new U[c.G+base]);
            for(int i=0;i<base;i++)raw[i]=done|(i<2?i:2*i);
            #pragma omp parallel for num_threads(16)
            for(int i=0;i<c.G;i++){
                int t=c.type[i];
                raw[i+base]=U(c.in0[i])|(U(max(0,c.in1[i]))<<20)|
                    (U(max(0,c.in2[i]))<<40)|(U(t)<<60);
            }
            vector<int> todo;
            todo.reserve(c.G+256);
            auto visit=[&](int x){
                todo.push_back(x);
                while(!todo.empty()){
                    int v=todo.back();
                    U r=raw[v];
                    if(r&done){todo.pop_back();continue;}
                    int i=r&mask,j=(r>>20)&mask,k=(r>>40)&mask;
                    U a=raw[i],b=raw[j],s=raw[k];
                    if(!(a&b&s&done)){
                        if(!(s&done))todo.push_back(k);
                        if(!(b&done))todo.push_back(j);
                        if(!(a&done))todo.push_back(i);
                        continue;
                    }
                    todo.pop_back();
                    int t=r>>60;
                    raw[v]=done|U(t==6?(int(a)^1):t==7?make(int(b),int(s),int(a),t):make(int(a),int(b),0,t));
                }
                roots.push_back(int(raw[x]));
            };
            for(int x:c.d)visit(x);
            for(int x:c.out)visit(x);
            return;
        }
        vector<int> lit(base+c.G,-1);
        lit[0]=0;lit[1]=1;
        for(int j=2;j<base;++j) lit[j]=2*j;
        vector<int> stack;
        stack.reserve(c.G+4);
        Circuit empty{}; Blocks plan(group?c:empty);
        bool failed=false;
        auto visit=[&](int x){
            stack.push_back(x);
            while(!stack.empty()){
                int v=stack.back();
                if(lit[v]>=0){stack.pop_back();continue;}
                if(!plan.owner.empty()&&plan.owner[v]){
                    auto& block=plan.groups[plan.owner[v]-1];
                    if(block.cursor<0){failed=true;return;}
                    if(block.cursor<(int)block.inputs.size()){
                        int x=block.inputs[block.cursor++];
                        if(lit[x]<0)stack.push_back(x);
                        continue;
                    }
                    block.cursor=-1;
                    int lo=nodes.size(),hi=lo+block.seq.size();
                    Macro m{lo,hi,(int)block.inputs.size()/2,{}};
                    m.inputs.reserve(block.inputs.size());
                    for(int x:block.inputs){
                        if(lit[x]<0){failed=true;return;}
                        m.inputs.push_back(lit[x]);
                    }
                    macros.push_back(std::move(m));
                    nodes.resize(hi);
                    for(int k=lo;k<hi;k++){
                        int x=block.seq[k-lo];
                        if(x)lit[x]=2*k;
                    }
                    stack.pop_back();
                    continue;
                }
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
        for(int x:c.d)if(!failed)visit(x);
        for(int x:c.out)if(!failed)visit(x);
        if(failed)*this=Graph(c,false);
    }
    int make(int a,int b,int s,int t){
        // The usual binary gate has two distinct, nonconstant sources.
        // Write OR via De Morgan, and absorb complements into XOR's sign.
        if(t<6&&a>=2&&b>=2&&(a^b)>1){
            int either=(t==1)|(t==4),parity=(t==2)|(t==5);
            int flip=(t>=3)^either^((a^b)&parity);
            int r=2*nodes.size()+flip;
            nodes.push_back({(a^either)&~parity,(b^either)&~parity,0,parity*2});
            return r;
        }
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
    // A second pass catches absorption and local common subexpressions
    // when constant folding has already shortened a large part of the DAG.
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
    alignas(32) U x[64];
    for(int k=0;k<4;k++){
        for(int j=0;j<64;j++){x[j]=mix(state[j]);state[j]+=delta;}
        state+=64;
        auto step=[&]<int d>(){
            constexpr U mask=~U(0)/((U(1)<<d)+1);
            for(int i=0;i<64;i+=2*d)for(int b=0;b<d;b++){
                U v=((x[i+b]>>d)^x[i+b+d])&mask;
                x[i+b]^=v<<d;x[i+b+d]^=v;
            }
        };
        step.template operator()<1>();
        step.template operator()<2>();
        step.template operator()<4>();
        step.template operator()<8>();
        step.template operator()<16>();
        step.template operator()<32>();
        for(int j=0;j<64;j++)p[j].x[k]=x[j];
    }
}
inline void digest(U* ans,const Word* out,int t,int n){
    for(int j=0;j<n;++j){
        __m256i h=_mm256_set1_epi64x(mix(U(t)*n+j));
        __m256i b=_mm256_load_si256((const __m256i*)(out+j));
        for(int k=0;k<64;k++){
            __m256i mask=_mm256_cmpgt_epi64(_mm256_setzero_si256(),b);
            __m256i a=_mm256_loadu_si256((const __m256i*)(ans+4*(63-k)));
            _mm256_storeu_si256((__m256i*)(ans+4*(63-k)),a^(mask&h));
            b=_mm256_add_epi64(b,b);
        }
    }
}

// A key describes the selector sequence of a balanced MUX subtree.
// All its leaves must be consecutive rows in the same register column.
// The vector kernel exports only values used outside recognized subtrees.
struct Reads {
    struct Port {
        int sel[8]={};
    };
    int w=0,depth=0,base=0;
    vector<Port> ports;
    int tile=1;
    vector<int> ends{0};
    vector<int> sources;
    Reads(Graph& g){
        if(!g.macros.empty()||g.base<4162||g.nodes.size()<100000)return;
        int freq[3]={};
        for(auto [a,b,s,t]:g.nodes)if(t==7&&a>=132&&b<8324){
            freq[0]+=b-a==32;freq[1]+=b-a==64;freq[2]+=b-a==128;
        }
        int best=max_element(freq,freq+3)-freq;
        if(freq[best]<50000)return;
        w=16<<best;tile=w==64?2:1;depth=8-best;
        base=g.base;
        struct Key{int prior,sel,level,group;};
        struct Row{int key,start;};
        int n=g.nodes.size();
        vector<Key> keys(2);
        vector<int> hash(8192);
        vector<Row> row(n);
        for(int i=0;i<4096;i++)row[66+i]={1,i};
        for(int i=base;i<n;i++){
            auto [a,b,s,t]=g.nodes[i];
            if(t!=7||(a|b)&1||s/2>=base)continue;
            auto x=row[a/2],y=row[b/2];
            if(!x.key||x.key!=y.key)continue;
            int level=keys[x.key].level;
            if(level>=depth||y.start-x.start!=(w<<level)||(x.start&(w<<level)))continue;
            int h=(x.key*97+s*31)&8191;
            while(hash[h]&&(keys[hash[h]].prior!=x.key||keys[hash[h]].sel!=s/2))h=(h+1)&8191;
            if(!hash[h]){
                if(keys.size()>=4096)return;
                hash[h]=keys.size();keys.push_back({x.key,s/2,level+1,0});
            }
            row[i]={hash[h],x.start};
        }
        for(int i=2;i<(int)keys.size();i++)if(keys[i].level==depth){
            Port p;
            for(int h=i;h>1;h=keys[h].prior){
                keys[h].group=ports.size()+1;
                p.sel[keys[h].level-1]=keys[h].sel;
            }
            ports.push_back(p);
        }
        if(ports.size()>160)ports.clear();
        if(ports.empty())return;
        vector<int> ren(n);
        for(int i=0;i<base;i++)ren[i]=2*i;
        vector<vector<int>> needed(ports.size()*w/tile);
        auto add=[&](int a){
            int k=a/2;
            int q=keys[row[k].key].group;
            if(q&&!ren[k]){needed[(row[k].start&(w-1))/tile*ports.size()+q-1].push_back(k);ren[k]=-1;}
        };
        for(int i=base;i<n;i++)if(!keys[row[i].key].group){
            auto r=g.nodes[i];add(r.a);add(r.b);add(r.s);
        }
        for(int x:g.roots)add(x);
        for(int off=0;off<w;off+=tile)for(int q=0;q<(int)ports.size();q++){
            for(int k:needed[off/tile*ports.size()+q]){
                ren[k]=2*(base+(int)sources.size());
                int l=keys[row[k].key].level;
                int first=row[k].start;
                sources.push_back((4096-(8192>>l)+((first>>l)&-w))/w*tile+(first&(tile-1)));
            }
            ends.push_back(sources.size());
        }
        auto lit=[&](int a){return ren[a/2]^(a&1);};
        vector<Node> nodes(base+sources.size());
        g.base=nodes.size();
        nodes.reserve(n);
        for(int i=base;i<n;i++)if(!keys[row[i].key].group){
            auto [a,b,s,t]=g.nodes[i];
            ren[i]=2*nodes.size();
            nodes.push_back({lit(a),lit(b),lit(s),t});
        }
        g.nodes.swap(nodes);
        for(int &x:g.roots)x=lit(x);
    }
    template<int W,int K> __attribute__((noinline)) void run(Word* __restrict__ data,Word* __restrict__ tmp,Word* __restrict__ state)const{
        using V=__m256i;
        constexpr int N=4096/W*K;
        V* __restrict__ buf=(V*)tmp;
        int ti=0;
        V* address=buf+512;
        int q=0;
        for(auto& port:ports)for(int j=0;j<depth;j++){
            int x=port.sel[j];
            address[q++]=*(const V*)(x<66?data+x:state+x-66);
        }
        for(int off=0;off<W;off+=K){
            V src[N];
            for(int j=0;j<N;j+=2){
                int k=(j/2)%(K),row=(j/2)/K;
                V a=*(V*)(state+off+row*2*W+k);
                V b=*(V*)(state+off+row*2*W+k+W);
                src[j]=a;src[j+1]=a^b;
            }
            V* selp=address;
            for(int p=0;p<(int)ports.size();p++,selp+=depth){
                V u=selp[0];
                V v=selp[1];
                V z=selp[2];
                V fourth=selp[3];
                #pragma GCC unroll 2
                for(int j=0;j<N/16/K;j++){
                    #pragma GCC unroll 2
                    for(int k=0;k<K;k++){
                        auto octet=[&](int r){
                            int x=r*4*K+k;
                            auto first=[&](int i){
                                V a=src[2*i]^(u&src[2*i+1]);buf[i]=a;return a;
                            };
                            V a=first(x),b=first(x+K),c=first(x+2*K),d=first(x+3*K);
                            V e=a^((a^b)&v),f=c^((c^d)&v);
                            buf[N/2+r*2*K+k]=e;buf[N/2+r*2*K+k+K]=f;
                            V result=e^((e^f)&z);
                            buf[3*N/4+r*K+k]=result;
                            return result;
                        };
                        V x=octet(2*j),y=octet(2*j+1);
                        buf[7*N/8+j*K+k]=x^((x^y)&fourth);
                    }
                }
                V* last=buf+7*N/8;
                #pragma GCC unroll 8
                for(int len=N/16,l=4;len>K;len/=2,l++){
                    V sel=selp[l];
                    #pragma GCC unroll 16
                    for(int j=0;j<len;j+=K*2){
                        #pragma GCC unroll 8
                        for(int k=0;k<K;k++){
                            V a=last[j+k],b=last[j+k+K];
                            last[len+j/2+k]=a^((a^b)&sel);
                        }
                    }
                    last+=len;
                }
                int stop=ends[++ti];
                for(int j=ends[ti-1];j<stop;j++)data[base+j]=tmp[sources[j]];
            }
        }
    }
    void reorder(Graph& g)const{
        if(ports.empty()||g.roots.size()<4096)return;
        int n=g.nodes.size();
        vector<int> order;
        vector<int> id(n,-1);
        for(int j=0;j<g.base;j++)id[j]=j;
        int end=0;
        for(int i=0;i<4096;i+=8){
            int x[8];
            for(int j=0;j<8;j++)x[j]=g.roots[i+j]/2;
            int st=order.size();
            while(x[0]>=g.base&&g.nodes[x[0]].op==7){
                for(int j=0;j<8;j++){
                    int a=x[j];
                    if(a<g.base||g.nodes[a].op!=7||id[a]!=-1)return;
                    order.push_back(a);end=max(a,end);
                    id[a]=-2;
                    x[j]=g.nodes[a].a/2;
                }
            }
            reverse(order.begin()+st,order.end());
        }
        if(!end)return;
        vector<Node> result(g.base);
        result.reserve(n);
        auto add=[&](int i){
            auto [a,b,s,t]=g.nodes[i];
            auto lift=[&](int k){return id[k/2]*2+(k&1);};
            if(lift(a)<0||lift(b)<0||lift(s)<0)return false;
            id[i]=result.size();
            result.push_back({lift(a),lift(b),lift(s),t});
            return true;
        };
        for(int i=g.base;i<=end;i++)if(id[i]!=-2&&!add(i))return;
        for(int i:order)if(!add(i))return;
        for(int i=end+1;i<n;i++)if(!add(i))return;
        for(int &r:g.roots)r=id[r/2]*2+(r&1);
        g.nodes.swap(result);
    }
    void eval(Word* data,Word* tmp,Word* state)const{
        if(ports.empty())return;
        if(w==16)run<16,1>(data,tmp,state);
        else if(w==32)run<32,1>(data,tmp,state);
        else run<64,2>(data,tmp,state);
    }
};
// Straight-line AVX2. RCX points to scratch, RDX to next state and
// outputs, R8 initially holds current state (copied to RAX). Each worker
// executes the same immutable program on a private batch of 256 stimuli.
struct Program {
    unsigned char *start=nullptr,*p=nullptr;
    int size=0;
    int ff=0,hot=0;
    // Preserve Win64 nonvolatile registers. Four biased pointers plus
    // scaled indices give short displacements for common spill slots.
    void setup(int offset){
        byte(0x4c);byte(0x89);byte(0xc0);
        int i=0;
        for(int r:{3,5,6,7}){
            byte(0x48);byte(0x89);byte(0x41|(r<<3));byte(32+i*8);
            byte(0x48);byte(0x8d);byte(0x81|(r<<3));dw(32*(offset+4+i*8));
            i++;
        }
        for(int j=0;j<8;j++){
            if(j>=4){byte(0x4c);byte(0x89);byte(0x41|(j<<3));byte(64+(j-4)*8);}
            byte(0x41);byte(0xb8+j);dw((j+1)*1024);
        }
        for(int i=6;i<16;i++)inst(Store,i,0,~i);
        inst(0x76,15,15,15);
    }
    void finish(){
        for(int j=4;j<8;j++){byte(0x4c);byte(0x8b);byte(0x41|(j<<3));byte(64+(j-4)*8);}
        int i=0;
        for(int r:{3,5,6,7}){
            byte(0x48);byte(0x8b);byte(0x41|(r<<3));byte(32+i*8);i++;
        }
    }
    using Fn=void(*)(Word*,Word*,Word*);
    Fn fn=nullptr;
    ~Program(){if(start)VirtualFree(start,0,MEM_RELEASE);}
    void byte(int x){*p++=(unsigned char)x;}
    void dw(int x){__builtin_memcpy(p,&x,4);p+=4;}
    static constexpr int And=0xdb,AndN=0xdf,Or=0xeb,Xor=0xef,Load=0x6f,Store=0x7f;
    void inst(int op,int d,int x,int y,int base=1){
        // Negative operands denote complemented slot indices (memory).
        int v=((d<8)<<7)|((15-x)<<3)|5;
        if(y<0&&base==1&&hot){
            int k=(~y)-hot;
            if(k>=32&&k<288){
                int regs[4]={3,5,6,7};
                byte(0xc4);byte((v&128)|0x21);byte(v&127);
                byte(op);byte(0x44|((d&7)<<3));
                byte(((k/32-1)<<3)|regs[k/8%4]);byte((k%8-4)*32);return;
            }
        }
        if(y<8){byte(0xc5);byte(v);}
        else{byte(0xc4);byte((v&128)|0x41);byte(v&127);}
        byte(op);
        int md=(d&7)<<3;
        if(y>=0)byte(192|md|(y&7));
        else{
            int slot=~y;
            if(base==1&&slot>=82&&slot<82+ff){base=0;slot-=82;}
            if(base==1&&hot>0&&slot>=hot&&slot<hot+32){
                int regs[4]={3,5,6,7};int x=slot-hot;
                byte(64|md|regs[x/8]);byte((x%8-4)*32);return;
            }
            int disp=slot*32;
            if(disp==0)byte(md|base);
            else if(disp>=-128&&disp<=127){byte(64|md|base);byte(disp);}
            else{byte(128|md|base);dw(disp);}
        }
    }
    struct Info{int reg=-1,slot=-1,next=0;};
    struct Uses{int a,b,s;};
    Program()=default;
    struct Meta {int slot=-1,phase=0,root=-1;};
    // Backwards next-use analysis, then forward emission. Evict the
    // register whose next use is farthest away, reusing expired slots.
    void chunk(const Graph& g,int lo,int n,const vector<Meta>& meta){
        vector<Info> info(n-lo);
        vector<Uses> uses(n-lo);
        for(int i=lo;i<n;i++)if(meta[i].slot>=0)info[i-lo].next=n;
        for(int i=n-1;i>=lo;i--){
            if(!info[i-lo].next&&meta[i].root<0)continue;
            auto [a,b,s,t]=g.nodes[i];
            auto prev=[&](int x){
                if(x<lo)return 0;
                int j=info[x-lo].next;
                info[x-lo].next=i;
                return j;
            };
            uses[i-lo]={prev(a/2),prev(b/2),prev(s/2)};
        }
        int owner[13]={};
        int cached=-1;
        int freeRegs=8191;
        unsigned avail=~0u;
        size+=32;
        vector<int> pool;
        auto release=[&](int x){
            auto &f=info[x-lo];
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
                for(int j=1;j<13;j++)if(info[owner[j]-lo].next>info[owner[r]-lo].next)r=j;
                Info& old=info[owner[r]-lo];
                if(old.slot<0){
                    if(meta[owner[r]].slot>=0)old.slot=meta[owner[r]].slot;
                    else if(avail){
                        old.slot=hot+__builtin_ctz(avail);avail&=avail-1;
                    }
                    else if(pool.empty())old.slot=size++;
                    else{old.slot=pool.back();pool.pop_back();}
                    inst(Store,r,0,~old.slot);
                }
                old.reg=-1;
            }
            owner[r]=i;
            info[i-lo].reg=r;
            return r;
        };
        auto operand=[&](int a){if(a<lo)return ~meta[a].slot;auto &f=info[a-lo];return f.reg>=0?f.reg:~f.slot;};
        auto reg=[&](int x,int tmp){
            if(x>=0)return x;
            inst(Load,tmp,0,x);return tmp;
        };
        for(int i=lo;i<n;i++)if(info[i-lo].next||meta[i].root>=0){
            auto [aa,bb,ss,t]=g.nodes[i];
            int a=aa/2,b=bb/2,s=ss/2;
            int x=operand(a),y=operand(b);
            int u=(aa&1)^meta[a].phase,v=(bb&1)^meta[b].phase;
            auto [na,nb,ns]=uses[i-lo];
            if(a>=lo){info[a-lo].next=na;release(a);}
            if(b>=lo){info[b-lo].next=nb;release(b);}
            if(s){
                int z=operand(s),w=meta[s].phase;
                if(s>=lo){info[s-lo].next=ns;release(s);}
                if(w){swap(x,y);swap(u,v);}
                if(u!=v){
                    inst(Xor,14,15,y);y=14;
                }
                if(z>=0){
                    cached=-1;
                    inst(And,14,z,y);int d=allocate(i);
                    inst(AndN,d,z,x);
                    inst(Or,d,14,d);
                }else if(z<0&&(cached==z||(i+1<n&&g.nodes[i+1].s==ss))&&y!=14){
                    if(cached!=z){inst(Load,13,0,z);cached=z;}
                    inst(And,14,13,y);int d=allocate(i);
                    inst(AndN,d,13,x);
                    inst(Or,d,14,d);
                }else{
                cached=-1;
                x=reg(x,13);
                inst(Xor,14,x,y);
                inst(And,14,14,z);
                int d=allocate(i);
                inst(Xor,d,14,x);
                }

            }else{
                cached=-1;int op;
                if(t==2){op=Xor;}
                else if(u==v){op=u?Or:And;}
                else{op=AndN;if(v)swap(x,y);}
                if(y>=0&&(x<0||(x<8&&y>=8))&&op!=AndN)swap(x,y);
                int d=allocate(i);
                inst(op,d,reg(x,13),y);
            }
            if(meta[i].root>=0){
                int d=info[i-lo].reg,r=meta[i].root;
                if(meta[i].phase!=(r&1)){cached=-1;inst(Xor,13,15,d);d=13;}
                inst(Store,d,0,~(r/2),2);
                if(!info[i-lo].next)release(i);
            }
            for(int x:{a,b,s})if(x>=lo&&!info[x-lo].next&&info[x-lo].slot>=0){
                int k=info[x-lo].slot;
                if(k<hot+32)avail|=1u<<(k-hot);else pool.push_back(k);
            }
        }
        for(int r=0;r<13;r++)if(!(freeRegs>>r&1)&&info[owner[r]-lo].slot<0)
            inst(Store,r,0,~meta[owner[r]].slot);
    }
    void multiply(const Macro& m,const vector<Meta>& meta,int tmp){
        auto load=[&](int d,int k){
            int x=m.inputs[k];
            auto f=meta[x/2];
            if(f.phase!=(x&1))inst(Xor,d,15,~f.slot);
            else inst(Load,d,0,~f.slot);
        };
        auto save=[&](int k,int d){
            auto f=meta[k];
            if(f.slot>=0)inst(Store,d,0,~f.slot);
            if(f.root>=0){
                if(f.root&1)inst(Xor,d,15,d);
                inst(Store,d,0,~(f.root/2),2);
                if(f.root&1)inst(Xor,d,15,d);
            }
        };
        int w=m.w;
        auto product=[&](int d,int r,int k){
            int x=m.inputs[2*k];
            auto f=meta[x/2];
            if(f.phase==(x&1))inst(And,d,r,~f.slot);
            else{inst(Xor,d,15,~f.slot);inst(And,d,d,r);}
        };
        if(w<=8){
            load(0,1);
            // Three frequently reused multiplicand bits stay resident.
            for(int k=1;k<=3;k++)load(3+k,2*k);
            for(int k=1;k<w;k++){
                if(k<=3)inst(And,k+6,0,3+k);
                else product(k+6,0,k);
                save(m.lo+6*k,k+6);
            }
            inst(Xor,w+6,w+6,w+6);
            for(int j=1;j<w;j++){
                load(0,2*j+1);
                for(int k=0;k<w;k++){
                    int q=m.lo+6*(j*w+k),x=k+7;
                    if(k>=1&&k<=3)inst(And,1,0,3+k);
                    else product(1,0,k);
                    save(q,1);
                    if(k==0)inst(And,2,x,1);
                    else{
                        inst(Xor,3,x,1);save(q+1,3);
                        inst(And,x,x,1);save(q+2,x);
                        if(j<w-1||meta[q+3].slot>=0||meta[q+3].root>=0){
                            inst(Xor,x-1,3,2);save(q+3,x-1);
                        }
                        inst(And,3,3,2);save(q+4,3);
                        inst(Or,k==w-1?w+6:2,x,3);
                    }
                    save(q+5,k==w-1?w+6:2);
                }
            }
            return;
        }
        // Fuse the first partial products into the first strip, then pass
        // sums directly down each diagonal in alternating registers 5 and 6.
        constexpr int H=4;
        load(3,1);load(7,0);
        for(int j=1;j<w;j+=(j==1?3:H)){
            int h=min(j==1?3:H,w-j);
            for(int l=0;l<h;l++)load(11+l,2*(j+l)+1);
            for(int t=0;t<w+h-1;t++){
                int next=t+(j==1);
                if(next<w)load(7+next%H,2*next);
                for(int l=max(0,t-w+1);l<min(h,t+1);l++){
                    int k=t-l,q=m.lo+6*((j+l)*w+k);
                    inst(And,4,11+l,7+k%H);
                    save(q,4);
                    int x=5+(l&1),r=11-x;
                    if(!l){
                        if(j!=1)inst(Load,x,0,~(tmp+k));
                        else if(k+1<w){
                            inst(And,x,7+(k+1)%H,3);
                            save(m.lo+6*(k+1),x);
                        }else inst(Xor,x,x,x);
                    }
                    int in=l&&k==w-1?l-1:x;
                    if(k==0){
                        inst(And,l,in,4);
                    }else{
                        inst(Xor,r,in,4);
                        inst(And,4,in,4);
                        save(q+1,r);save(q+2,4);
                        inst(And,x,r,l);
                        if(j+l<w-1||meta[q+3].slot>=0||meta[q+3].root>=0){
                            inst(Xor,r,r,l);
                            save(q+3,r);
                            if(l==h-1&&j+h<w)inst(Store,r,0,~(tmp+k-1));
                        }
                        save(q+4,x);
                        inst(Or,l,4,x);
                    }
                    save(q+5,l);
                    if(l==h-1&&j+h<w&&k==w-1)inst(Store,l,0,~(tmp+w-1));
                }
            }
        }
    }
    // Divide into independent compilation units. Cross-unit wires get
    // common slots and polarity before the workers emit their code.
    Program(const Graph& g,int F=0,bool fixed=false){
        int n=g.nodes.size();
        vector<int> rank(F),indices(F);
        for(int k=0;k<F;k++)indices[k]=k;
        if(!fixed)sort(indices.begin(),indices.end(),[&](int a,int b){return g.roots[a]<g.roots[b];});
        for(int k=0;k<F;k++)rank[indices[k]]=k;
        auto dest=[&](int k){return k<F?rank[k]:k;};
        const int B=g.macros.empty()?16384:32768;
        struct Unit {int lo,hi,macro;};
        vector<Unit> units;
        auto regular=[&](int lo,int hi){
            for(int i=lo;i<hi;i+=B)units.push_back({i,min(hi,i+B),-1});
        };
        int cursor=g.base;
        for(int i=0;i<(int)g.macros.size();i++){
            auto &m=g.macros[i];regular(cursor,m.lo);
            units.push_back({m.lo,m.hi,i});cursor=m.hi;
        }
        regular(cursor,n);
        vector<int> split{0};
        for(int i=1;i<(int)units.size();i++){
            if(units[i].hi-units[split.back()].lo>B)split.push_back(i);
        }
        if(!units.empty())split.push_back(units.size());
        int nb=split.size()-1;

        int reserve=B*64+4096;
        start=p=(unsigned char*)VirtualAlloc(nullptr,size_t(nb)*reserve+128ull*(g.roots.size()+32),MEM_RESERVE|MEM_COMMIT,PAGE_READWRITE);
        if(!p)return;
        vector<Meta> meta(n);
        size=g.base+16;

        int count=units.size();
        for(int b=0;b<count;b++){
            auto [lo,hi,idx]=units[b];
            if(idx>=0){
                for(int a:g.macros[idx].inputs)meta[a/2].slot=b;
                continue;
            }
            for(int i=lo;i<hi;i++){
                auto [aa,bb,ss,t]=g.nodes[i];
                int a=aa/2,y=bb/2,s=ss/2;
                int u=(aa&1)^meta[a].phase,v=(bb&1)^meta[y].phase;
                meta[i].phase=s?(meta[s].phase?v:u):t==2?u^v:u&v;
                if(a<lo)meta[a].slot=b;
                if(y<lo)meta[y].slot=b;
                if(s<lo)meta[s].slot=b;
            }
        }
        for(int i=0;i<g.base;i++)meta[i].slot=i+16;
        for(int k=0;k<F;k++)meta[66+k].slot=82+rank[k];
        for(int k=0;k<(int)g.roots.size();k++){
            int r=g.roots[k];
            if(r/2>=g.base){
                auto &f=meta[r/2];
                if(f.root<0)f.root=dest(k)*2+(r&1);
                else f.slot=count;
            }
        }
        vector<vector<int>> expire(count+1);
        vector<int> freed;
        for(int b=0;b<count;b++){
            auto [lo,hi,idx]=units[b];
            for(int i=lo;i<hi;i++)if(meta[i].slot>=0){
                int last=meta[i].slot;
                if(freed.empty())meta[i].slot=size++;
                else{meta[i].slot=freed.back();freed.pop_back();}
                expire[last].push_back(meta[i].slot);
            }
            freed.insert(freed.end(),expire[b].begin(),expire[b].end());
        }
        int initial=size,peak=size;
        #pragma omp parallel for num_threads(16) reduction(max:peak) schedule(dynamic)
        for(int b=0;b<nb;b++){
            Program block;
            block.p=start+b*reserve;
            block.ff=F;
            block.size=initial;
            block.hot=initial;
            if(!b)block.setup(initial);
            for(int u=split[b];u<split[b+1];u++){
                auto [lo,hi,idx]=units[u];
                block.size=initial;
                if(idx<0)block.chunk(g,lo,hi,meta);
                else{block.multiply(g.macros[idx],meta,initial);block.size+=32;}
                peak=max(peak,block.size);
            }
            block.byte(0xe9);block.dw(int(start+(b+1)*reserve-block.p)-4);
        }
        size=peak;
        p=start+nb*reserve;ff=F;
        if(!nb)setup(initial);
        int k=0;
        for(int r:g.roots){
            if(meta[r/2].root/2==dest(k)&&meta[r/2].root>=0){k++;continue;}
            inst(((r&1)^meta[r/2].phase)?Xor:Load,13,((r&1)^meta[r/2].phase)?15:0,~meta[r/2].slot);
            inst(Store,13,0,~dest(k++),2);
        }
        for(int i=6;i<16;i++)inst(Load,i,0,~i);
        finish();byte(0xc5);byte(0xf8);byte(0x77);byte(0xc3);
        DWORD prev;
        if(VirtualProtect(start,p-start,PAGE_EXECUTE_READ,&prev)){
            FlushInstructionCache(GetCurrentProcess(),start,p-start);
            fn=(Fn)start;
        }
    }
};
}
std::vector<uint64_t> simulate(const Circuit& c){
    auto now=[](){return 1e-6*std::chrono::steady_clock::now().time_since_epoch().count();};
    auto start=now();
    Graph g(c,c.M%256==0&&c.I==64);
    if(g.macros.empty()&&g.nodes.size()<0.8*c.G)g.simplify();
    if(c.I!=64||c.M%256||c.G<1024)return generic(c,g);
    auto t1=now();Reads read(g);auto t2=now();
    read.reorder(g);
    Program prog(g,c.F,!read.ports.empty());
    if(!prog.fn)return generic(c,Graph(c,false));
    auto t3=now();
    fprintf(stderr,"graph %.1f read %.1f jit %.1f ports %d taps %d bytes %d slots %d\n",t1-start,t2-t1,t3-t2,int(read.ports.size()),int(read.sources.size()),int(prog.p-prog.start),prog.size);
    std::vector<U> ans(c.M);
    const int span=c.F+c.O;
    const int scratch=read.ports.empty()?0:2048;
    const int step=((prog.size+2*span+scratch+127)&~127)+38;
    std::unique_ptr<Word[]> arena(new Word[(size_t)step*(c.M/256)]);
    #pragma omp parallel for num_threads(16) schedule(static)
    for(int m=0;m<c.M;m+=256){
        Word *mem=arena.get()+(m/256)*step;
        Word *out=mem+prog.size,*cur=out+span,*tmp=cur+span;
        __builtin_memset(mem,0,step*sizeof(Word));
        double readtime=0,jtime=0;U packed[256]={},state[256];
        for(int j=0;j<256;j++)state[j]=mix(c.seed^(m+j));
        for(int t=0;t<c.T;t++){
            inputs(mem+18,state);
            double x=now();read.eval(mem+16,tmp,cur);
            double y=now();readtime+=y-x;prog.fn(mem,out,cur);
            jtime+=now()-y;digest(packed,out+c.F,t,c.O);
            std::swap(cur,out);
        }if(!m)fprintf(stderr,"read %.2f jit %.2f total %.2f\\n",readtime,jtime,now()-t3);
        for(int j=0;j<256;j++)ans[m+j]=packed[(j%64)*4+j/64];
    }
    return ans;
}

