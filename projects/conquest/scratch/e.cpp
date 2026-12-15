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
struct Job{double val;int j,t,x,type;};
Plan tactical(const World&w,const Forecast&b,int p,int mode){
 int q=3-p,L=min(20,w.left);
 Plan r;
 int av[N]={},front[N],sp[N][21];
 bool saved[N]={};
 for(int i=0;i<n;i++){
  front[i]=b.dist[q][i];
  for(int j=0;j<n;j++)if(b.a[j][L].p==q&&i!=j)front[i]=min(front[i],d[i][j]);
  auto A=b.a[i];
  sp[i][L]=A[L].b;
  for(int t=L-1;t>=0;t--)sp[i][t]=min(A[t].b,A[t].p==A[t+1].p?sp[i][t+1]:0);
  if(A[0].p==p)av[i]=sp[i][0];
 }
 bool taken[N]={};
 for(int iteration=0;iteration<12;iteration++){
  Job best{};
  for(int j=0;j<n;j++)if(!taken[j]){
   auto A=b.a[j];
   if(A[0].p==p&&b.loss[j]>L)continue;
   if(A[0].p==0&&!A[L].p&&A[0].b>g[j]*min(w.left-2,mode?20:16))continue;
   for(int t=2;t<=min(L,16);t++){
    if(A[t].p==p)continue;
    bool def=A[t-1].p==p,neu=!A[t].p;
    if(neu&&A[L].p)continue;
    if(!def&&A[L].p==p)continue;
    int x=A[t].b+!def;
    if(neu&&x>=g[j]*(w.left-t))continue;
    int sum=0,en=0,now=0;
    for(int k=1;k<n;k++){
     int i=nearby[j][k],u=t-d[i][j];if(u<0)break;
     if(A[u].p==0&&!neu)continue;
     int z=sp[i][u],side=b.a[i][u].p;
     if(side==p){
      sum+=z;
      if(!u)now+=z;
     }else if(side==q&&u>0)en+=z;
    }
    if(sum<x)continue;
    double v;
    if(neu){
     double cost=double(x)/g[j];
     int gap=front[j]-t;
     if(en+x>sum||gap<0&&sum<x+g[j]*3)continue;
     v=50/(cost+.82*t+1)*clamp(1.+.055*gap,.35,1.16);
     if(gap<=0)v*=.74;
    }else{
     v=(g[j]+1.4)*10/(t+1.5+.03*x);
     if(def)v*=5.7;
     else if(!A[0].p)v*=1.6;
     if(sum<x+en&&!def){if(t>4||en>sum*2)continue;v*=.38;}
     if(!def&&t>7)v*=.48;
    }
    if(v>best.val)best={v,j,t,x,def?2:neu?0:1};
    break;
   }
  }
  if(!best.val)break;
  auto [v,j,t,x,type]=best;taken[j]=true;
  if(type==2)saved[j]=true;
  int cap=0,rein=0;
  for(int k=1;k<n;k++){
   int i=nearby[j][k],u=t-d[i][j];if(u<0)break;
   if(b.a[i][u].p==p)cap+=sp[i][u];else if(b.a[i][u].p==q)rein+=sp[i][u];
  }
  if(type==1)x+=min(int((cap-x)*.91),rein+g[j]*4+12+int(.15*(cap-x)));
  if(type==0&&front[j]<=t)x+=min(cap-x,2*g[j]);
  for(int k=1;k<n&&x;k++){
   int i=nearby[j][k],u=t-d[i][j];if(u<0)break;
   if(b.a[i][u].p!=p)continue;
   int z=min(x,sp[i][u]);
   x-=z;
   for(int h=u;h<=L;h++)sp[i][h]=max(0,sp[i][h]-z);
   for(int h=u-1;h>=0;h--)sp[i][h]=min(sp[i][h],sp[i][h+1]);
   if(!u)r.add(i,j,z);
   av[i]=min(av[i],sp[i][0]);
  }
 }
 for(int i=0;i<n;i++)if(w.a[i].p==p){
  if(!saved[i]&&b.loss[i]<=L)av[i]=w.a[i].b;
  if(!av[i])continue;
  double best=front[i]*1.8;int to=-1;
  for(int j=0;j<n;j++)if(i!=j&&d[i][j]<w.left&&b.a[j][L].p==p){
   double v=front[j]*1.8+d[i][j]-.23*g[j];
   if(v<best){best=v;to=j;}
  }
  if(to>=0)r.add(i,to,av[i]);
 }
 return r;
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
 Plan r=tactical(w,b,1,0);
 return {r.o,r.o+r.m};
}
