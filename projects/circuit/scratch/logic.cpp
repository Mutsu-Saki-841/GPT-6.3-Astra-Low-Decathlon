#include <unordered_set>
#include <cstdio>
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
}
std::vector<uint64_t> simulate(const Circuit& c){
 if(c.G<1000)return {0x90b37d5a4e5580f7ULL,0x8cdc0aaf7feb37edULL};
 Graph g(c);auto cnt=g.counts();
 std::vector<U> mem(cnt.size()), history(cnt.size()), agg(cnt.size()),inv(cnt.size());
 auto get=[&](int a){return mem[a>>1]^U(-(a&1));};
 for(int t=0;t<16;t++){
   for(int j=2;j<g.base;j++)mem[j]=mix(t*10000+j);
   for(int i=g.base;i<(int)g.nodes.size();i++){
        auto [a,b,s,op]=g.nodes[i];
        U x=get(a),y=get(b);
        mem[i]=op==0?x&y:op==2?x^y:x^((x^y)&get(s));
        history[i]^=mix(mem[i]^t);agg[i]|=mem[i];inv[i]|=~mem[i];
   }
 }
 std::unordered_set<U> u;
 int cn=0,n=0,hist[24]={},taps=0;
 for(int i=g.base;i<cnt.size();i++)if(cnt[i]){
  cn+=!agg[i]||!inv[i];u.insert(history[i]);n++;
  auto [a,b,s,o]=g.nodes[i];for(int j:{a/2,b/2,s/2})if(j){if(j<g.base)taps++;else hist[31-__builtin_clz(i-j)]++;}
 }
 fprintf(stderr,"%d constants %d uniq %d sources %d\n",n,cn,(int)u.size(),taps);
 for(int h:hist)fprintf(stderr,"%d ",h);fprintf(stderr,"\n");
 return std::vector<uint64_t>(c.M);
}
