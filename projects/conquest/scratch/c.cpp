#include "engine.hpp"
#include <cstring>
#include <chrono>
using namespace std;
namespace {
constexpr int N=24,H=20;
int n,d[N][N],g[N],nearby[N][N];
struct Site{int p,b;};
struct World{
 Site a[N];
 int f[42][N][2],t,left;
 void send(int i,int j,int x){
  a[i].b-=x;f[t+d[i][j]][j][a[i].p-1]+=x;
 }
};
inline Site tick(Site a,int i,const int* f){
 int x=f[0],y=f[1];
 if(!a.p){
  if(x==y)return {0,max(0,a.b-x)};
  if(a.b>=max(x,y))return {0,a.b-max(x,y)};
  return x>y?Site{1,x-max(a.b,y)}:Site{2,y-max(a.b,x)};
 }
 int z=a.b+g[i]+(a.p==1?x-y:y-x);
 return z>=0?Site{a.p,z}:Site{3-a.p,-z};
}
struct Plan{
 int m=0;
 Order o[128];
 void add(int i,int j,int x){if(x>0&&m<128)o[m++]={i,j,x};}
 void apply(World&w)const{for(int k=0;k<m;k++){auto [i,j,x]=o[k];w.send(i,j,x);}}
};
struct Forecast{
 Site a[N][21];
 int spare[N],loss[N],dist[3][N];
 void init(const World&w){
  for(int i=0;i<n;i++){
   Site b=a[i][0]=w.a[i];int p=b.p;
   spare[i]=b.b;loss[i]=21;
   for(int t=1;t<=20;t++){
    a[i][t]=b=tick(b,i,w.f[w.t+t][i]);
    if(t<=w.left){
     if(b.p!=p)loss[i]=min(loss[i],t);
     spare[i]=min(spare[i],b.p==p?b.b:0);
    }
   }
   dist[1][i]=dist[2][i]=24;
   for(int j=0;j<n;j++){
    int q=w.a[j].p;
    if(q&&j!=i)dist[q][i]=min(dist[q][i],d[i][j]);
   }
  }
 }
};
struct Task{double value;int j,t,need,type;};
Plan policy(const World&w,const Forecast&b,int p,int mode){
 int q=3-p,L=min(20,w.left);
 bool saved[N]={};int av[N]={},front[N],cnt=0; Task tasks[N*2];
 Plan r;
 for(int i=0;i<n;i++){
  if(w.a[i].p==p)av[i]=b.spare[i];

 }
 for(int i=0;i<n;i++){
  front[i]=b.dist[q][i];
  for(int j=0;j<n;j++)if(b.a[j][L].p==q)front[i]=min(front[i],d[i][j]);
 }
 for(int j=0;j<n;j++){
  auto A=b.a[j]; int own=A[0].p;
  int sum=0,enemy=0,k=1;
  Task best{};
  for(int t=1;t<=L;t++){
   int old=sum;
   while(k<n&&d[j][nearby[j][k]]<=t){
    int i=nearby[j][k++];
    sum+=av[i];
    if(w.a[i].p==q)enemy+=b.spare[i]+g[i]*(t-d[i][j]);
   }
   if(!sum||A[t].p==p)continue;
   bool def=A[t-1].p==p, neutral=!A[t].p;
   if(old==sum&&!def&&A[t-1].p==A[t].p&&A[t-1].b<=A[t].b)continue;
   if(neutral&&A[L].p)continue;
   if(A[L].p==p&&!def)continue;
   int need=A[t].b+!def;
   if(need>sum)continue;
   if(!def&&!neutral&&!own&&A[t-1].p==0)continue;
   double v;
   if(neutral){
    double cost=double(need)/g[j];
    if(cost>=w.left-t||cost>(mode==1?22:15)&&w.t+w.left<193)continue;
    int gap=front[j]-t;
    v=35/(cost+.86*t+1.5)*clamp(1.+.09*gap,.17,1.22);
    if(gap<=0&&enemy>sum-need&&mode!=1)continue;
    if(gap<0&&t>7&&mode!=1)continue;
   }else{
    v=(g[j]+1.5)*12/(t+2.+.045*need);
    if(def)v*=3;
    else if(own==0)v*=1.65;
    if(enemy>sum-need&&!def)v*=mode==2?.85:.46;
    if(!def&&own==q&&t>6&&mode!=2&&enemy+need>sum*.8)continue;
    if(!def&&own==q&&t>8)v*=.2;
   }
   if(v>best.value)best={v,j,t,need,def?2:neutral?0:1};
  }
  if(best.value>0)tasks[cnt++]=best;
 }
 sort(tasks,tasks+cnt,[](Task x,Task y){return x.value>y.value;});
 for(int z=0;z<cnt;z++){
  auto [val,j,t,x,type]=tasks[z];
  int total=0;
  for(int i=0;i<n;i++)if(i!=j&&d[i][j]<=t)total+=av[i];
  if(total<x)continue;
  if(type==2)saved[j]=true;
  if(type==1)x+=int((total-x)*(mode==1?.38:.91));
  if(!type&&front[j]<=t+1)x+=min(total-x,2*g[j]);
  for(int h=1;h<n&&x;h++){
   int i=nearby[j][h];
   if(d[i][j]>t)break;
   int u=min(x,av[i]);
   if(!u)continue;
   if(type==0||d[i][j]==t||b.a[j][d[i][j]].p!=0)r.add(i,j,u);
   av[i]-=u;x-=u;
  }
 }
 for(int i=0;i<n;i++)if(w.a[i].p==p){
  if(!saved[i]&&b.loss[i]<=L)av[i]=w.a[i].b;
  if(!av[i])continue;
  double best=front[i]*1.45;int to=-1;
  for(int j=0;j<n;j++)if(i!=j&&d[i][j]<w.left&&b.a[j][L].p==p){
   double v=front[j]*1.45+d[i][j]-.24*g[j];
   if(v<best){best=v;to=j;}
  }
  if(to>=0)r.add(i,to,av[i]);
 }
 return r;
}
// Material changes only by production and by fights involving a neutral.
double rollout(World w,const Plan&us,const Plan&them,int mode){
 int steps=min(w.left,13),limit=min(w.left,24);
 double score=0;
 for(int t=0;t<limit;t++){
  if(t==0){us.apply(w);them.apply(w);}
  else if(t<steps){
   Forecast b;b.init(w);
   Plan a=policy(w,b,1,0),c=policy(w,b,2,mode);
   a.apply(w);c.apply(w);
  }
  int growth=0,cost=0;
  for(int i=0;i<n;i++){
   Site x=w.a[i];auto f=w.f[t+1][i];
   Site y=w.a[i]=tick(x,i,f);
   if(x.p)growth+=x.p==1?g[i]:-g[i];
   else cost+=f[0]-f[1]-(y.p==1?y.b:y.p==2?-y.b:0);
  }
  score+=(growth-cost)*(limit<24?1.:1.-.024*t);
  w.t++;w.left--;
 }
 return score;
}
Plan search(const World&w,const Forecast&b){
 auto start=chrono::steady_clock::now();
 Plan base=policy(w,b,1,0),ans=base;
 Plan opp[3];for(int k=0;k<3;k++)opp[k]=policy(w,b,2,k);
 double best=-1e20;
 vector<unsigned long long> seen;
 auto test=[&](const Plan&a){
  unsigned long long h=0;
  for(int k=0;k<a.m;k++){
   auto [i,j,x]=a.o[k];
   unsigned long long u=(i*31+j)*100000+x;
   h+=u*u*u;
  }
  if(find(seen.begin(),seen.end(),h)!=seen.end())return;
  seen.push_back(h);
  double val=0,lo=1e30;
  for(int k=0;k<3;k++){
   double v=rollout(w,a,opp[k],k);
   val+=v;lo=min(lo,v);
  }
  val+=.65*lo;
  if(val>best){best=val;ans=a;}
 };
 auto done=[&](){return chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()>17;};
 test(base);test(Plan{});
 test(policy(w,b,1,1));test(policy(w,b,1,2));
 for(int j=0;j<n&&!done();j++){
  Plan a;int sum=0;
  for(int k=1;k<n;k++){
   int i=nearby[j][k],t=d[i][j];
   if(w.a[i].p!=1||!b.spare[i]||t>=w.left)continue;
   Site y=b.a[j][t];
   int x=b.spare[i];
   if(!y.p&&b.a[j][20].p==0)x=min(x,y.b+1-sum);
   if(x<=0)break;
   a.add(i,j,x);sum+=x;
   if(!y.p&&sum>y.b)break;
   if(t>=7&&sum>20)break;
  }
  if(sum<4)continue;
  World v=w;a.apply(v);Forecast c;c.init(v);
  auto extra=policy(v,c,1,0);
  for(int h=0;h<extra.m;h++){auto [i,l,x]=extra.o[h];a.add(i,l,x);}
  test(a);
 }
 for(int z=0;z<2&&!done();z++){
  Plan cur=ans;
  for(int k=0;k<cur.m&&!done();k++){
   if(cur.o[k].troops<3)continue;
   Plan a=cur;a.o[k]=a.o[--a.m];test(a);
  }
  for(int i=0;i<n&&!done();i++)if(w.a[i].p==1&&b.spare[i]>=5){
   Plan a;
   for(int k=0;k<ans.m;k++){
    auto [u,j,x]=ans.o[k];if(u!=i)a.add(u,j,x);
   }
   test(a);
   for(int l=1;l<n&&!done();l++){
    int j=nearby[i][l],t=d[i][j];if(t>10||t>=w.left)break;
    Site y=b.a[j][t];
    int x=b.spare[i];if(!y.p){if(x<=y.b)continue;x=y.b+1;}
    Plan c=a;c.add(i,j,x);test(c);
   }
  }
 }
 return ans;
}
}
vector<Order> decide(const State&s){
 n=s.nodes.size();World w{};w.left=201-s.turn;
 for(int i=0;i<n;i++){
  auto a=s.nodes[i];w.a[i]={a.owner,a.troops};g[i]=a.growth;
  for(int j=0;j<n;j++){d[i][j]=s.dist[i][j];nearby[i][j]=j;}
  sort(nearby[i],nearby[i]+n,[i](int x,int y){return d[i][x]<d[i][y];});
 }
 for(auto f:s.fleets)w.f[f.turns_left][f.to][f.owner-1]+=f.troops;
 Forecast b;b.init(w);
 Plan r=search(w,b);
 return {r.o,r.o+r.m};
}
