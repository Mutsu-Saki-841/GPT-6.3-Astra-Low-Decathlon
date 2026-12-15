#include "engine.hpp"
#include <cstring>
#include <chrono>
using namespace std;
namespace {
// Forecast time zero is the start of the current turn. Fleets use
// absolute offsets in the simulation so advancing never shifts an array.
constexpr int N=24;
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
// Baseline trajectories with no new orders. The minimum friendly
// balance before the next ownership change bounds safe withdrawals.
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
// A second opponent model commits current garrisons directly instead
// of scheduling future production. It also supplies a candidate plan.
struct Task{double value;int j,t,need,type;};
Plan policy(const World&w,const Forecast&b,int p){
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
    if(cost>=w.left-t||(cost>15&&w.t+w.left<193))continue;
    int gap=front[j]-t;
    v=35/(cost+.86*t+1.5)*clamp(1.+.09*gap,.17,1.22);
    if(gap<=0&&enemy>sum-need)continue;
    if(gap<0&&t>7)continue;
   }else{
    v=(g[j]+1.5)*12/(t+2.+.045*need);
    if(def)v*=3;
    else if(own==0)v*=1.65;
    if(enemy>sum-need&&!def)v*=.46;
    if(!def&&own==q&&t>6&&enemy+need>sum*.8)continue;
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
  if(type==1)x+=int((total-x)*.91);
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
// Jobs compete for the same production. For an arrival at t, a source
// at distance d launches at u=t-d. Only u=0 orders leave this turn.
// Job types: 0 expansion, 1 attack, 2 defense (ties suffice).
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
   if(A[0].p==0&&!A[L].p&&A[0].b>g[j]*min(w.left-2,mode==6?26:mode==2?22:mode==3?10:16))continue;
   for(int t=2;t<=min(L,16);t++){
    if(A[t].p==p)continue;
    bool def=A[t-1].p==p,neu=!A[t].p;
    if(neu&&A[L].p)continue;
    if(!def&&A[L].p==p)continue;
    if(mode&&!neu&&!A[t-1].p)continue;
    int x=A[t].b+!def;
    if(neu&&x>=g[j]*(w.left-t))continue;
    int sum=0,en=0;
    for(int k=1;k<n;k++){
     int i=nearby[j][k],u=t-d[i][j];if(u<0)break;
     if(!mode&&A[u].p==0&&!neu)continue;
     int z=sp[i][u],side=b.a[i][u].p;
     if(side==p){
      sum+=z;
     }else if(side==q&&u>0)en+=z;
    }
    if(sum<x)continue;
    double v;
    if(neu){
     double cost=double(x)/g[j];
     int gap=front[j]-t;
     if(en+x>sum||(gap<0&&sum<x+g[j]*3))continue;
     v=50/(cost+.82*t+1)*clamp(1.+.055*gap,.35,1.16);
     if(gap<=0)v*=.74;
    }else{
     v=(g[j]+1.4)*10/(t+1.5+.03*x);
     if(def)v*=5.7;
     if(mode==2&&!def)v*=.4;
     if(mode==5&&!def&&(sum<x+en||t>6))continue;
     if(mode==6&&!def&&t>4)continue;
     if(mode==3&&!def)v*=1.6;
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
  if(type==1&&mode==6)x+=min(cap-x,3*g[j]+4);else if(type==1&&mode==3)x+=int(.95*(cap-x));else if(type==1)x+=min(int((cap-x)*.91),rein+g[j]*4+12+int(.15*(cap-x)));
  if(type==0&&front[j]<=t)x+=min(cap-x,2*g[j]);
  for(int k=1;k<n&&x;k++){
   int i=nearby[j][k],u=t-d[i][j];if(u<0)break;
   if(b.a[i][u].p!=p)continue;
   int z=min(x,sp[i][u]);
   x-=z;
   // Spending at u reduces all later balances and can also constrain
   // earlier withdrawals. Restore the suffix minimum invariant.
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
// Material changes only by production and by fights involving a neutral.
double rollout(World w,const Plan&us,const Plan&them,int mode){
 int steps=min(w.left,11),limit=min(w.left,20);
 double score=0;
 for(int t=0;t<limit;t++){
  if(t==0){us.apply(w);them.apply(w);}
  else if(t<steps){
   Forecast b;b.init(w);
   Plan a=tactical(w,b,1,1),c=mode==4?policy(w,b,2):tactical(w,b,2,mode);
   a.apply(w);c.apply(w);
  }
  int growth=0,cost=0;
  for(int i=0;i<n;i++){
   Site x=w.a[i];auto f=w.f[t+1][i];
   Site y=w.a[i]=tick(x,i,f);
   if(x.p)growth+=x.p==1?g[i]:-g[i];
   else cost+=f[0]-f[1]-(y.p==1?y.b:y.p==2?-y.b:0);
  }
  score+=(growth-cost)*(limit<20?1.:1.-.024*t);
  w.t++;w.left--;
 }
 return score;
}


// Search subsets of economical openings, including reserving for a counter.
Plan opening(const World&w,const Forecast&b){
 int home=w.a[0].p==1?0:1;
 int other=1-home;
 int ids[N],cnt=0;
 for(int j=2;j<n;j++){
  int t=d[home][j];
  if(t<=d[other][j]&&w.a[j].b<=g[j]*17)ids[cnt++]=j;
 }
 Plan enemy[]={tactical(w,b,2,1),tactical(w,b,2,0),policy(w,b,2),Plan{},tactical(w,b,2,2)};
 double best=-1e30;Plan ans;
 auto start=chrono::steady_clock::now();
 auto check=[&](const Plan&m){
  double val=0,lo=1e20;
  for(int i=0;i<5;i++){
   double score=rollout(w,m,enemy[i],i==2?4:i==3?1:i==4?3:i);
   val+=score;lo=min(lo,score);
  }
  if(val+lo>best){best=val+lo;ans=m;}
 };
 check(tactical(w,b,1,1));
 Plan a;
 auto visit=[&](auto&& self,int k,int left)->void{
  if(chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()>180)return;
  check(a);
  for(int h=k;h<cnt;h++){
   int j=ids[h],x=w.a[j].b+1;
   if(left<x)continue;
   a.add(home,j,x);self(self,h+1,left-x);--a.m;
  }
 };
 visit(visit,0,w.a[home].b);
 return ans;
}
// Rank full order lists against several reactions. The worst result
// receives extra weight. Prefer the baseline when scores are close.
Plan selectPlan(const World&w,const Forecast&b){
 Plan ans=tactical(w,b,1,1);
 Plan cand[16]={ans,tactical(w,b,1,0),tactical(w,b,1,2),tactical(w,b,1,3),policy(w,b,1),Plan{},tactical(w,b,1,5),tactical(w,b,1,6)};
 int count=8;
 // Keep a reserve or split the main army to threaten another front.
 int src=-1;
 for(int i=0;i<n;i++)if(w.a[i].p==1&&b.spare[i]>=18&&(src<0||b.spare[i]>b.spare[src]))src=i;
 if(src>=0&&w.left<197){
  Plan hold;
  for(int l=0;l<ans.m;l++){
   auto o=ans.o[l];
   if(o.from!=src)hold.add(o.from,o.to,o.troops);
  }
  cand[count++]=hold;
  for(int h=1;h<n&&count<16;h++){
   int j=nearby[src][h],t=d[src][j];
   if(t>=w.left||t>10)break;
   auto a=b.a[j][t];
   int cap=b.spare[src],x=0;
   if(!a.p&&a.b<g[j]*min(23,w.left-t)&&!b.a[j][20].p)x=a.b+1;
   if(a.p==2)x=max(a.b+1+g[j]*2,cap/3);
   if(a.p==1&&b.dist[2][j]<=5&&t<=6)x=cap/2;
   if(x<=0||x>cap)continue;
   Plan m=hold;m.add(src,j,x);cand[count++]=m;
  }
 }
 Plan opp[3]={tactical(w,b,2,1),tactical(w,b,2,3),policy(w,b,2)};
 double best=-1e20;
 auto start=chrono::steady_clock::now();
 for(int i=0;i<count;i++){
  bool dup=false;
  for(int j=0;j<i;j++)if(cand[i].m==cand[j].m&&!memcmp(cand[i].o,cand[j].o,sizeof(Order)*cand[i].m))dup=true;
  if(dup)continue;
  double sum=0,low=1e20;
  for(int k=0;k<3;k++){
   if(chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()>15)return ans;
   double v=rollout(w,cand[i],opp[k],k==0?1:k==1?3:4);
   sum+=v;low=min(low,v);
  }
  double val=sum+.7*low-(i==5?42:i==4?24:i>=8?32:i?7:0);
  if(val>best){best=val;ans=cand[i];}
 }
 return ans;
}
}
vector<Order> decide(const State&s){
 n=s.nodes.size();World w{};w.left=s.max_turns+1-s.turn;
 for(int i=0;i<n;i++){
  auto a=s.nodes[i];w.a[i]={a.owner,a.troops};g[i]=a.growth;
  for(int j=0;j<n;j++){d[i][j]=s.dist[i][j];nearby[i][j]=j;}
  sort(nearby[i],nearby[i]+n,[i](int x,int y){return d[i][x]<d[i][y];});
 }
 for(auto f:s.fleets)w.f[f.turns_left][f.to][f.owner-1]+=f.troops;
 Forecast b;b.init(w);
 Plan r=s.turn==1?opening(w,b):selectPlan(w,b);
 return {r.o,r.o+r.m};
}
