s=open('scratch/g.cpp').read()
idx=s.index('Plan selectPlan')
s=s[:idx]+"""
// Search subsets of economical openings, including reserving for a counter.
Plan opening(const World&w,const Forecast&b){
 int home=w.a[0].p==1?0:1;
 int other=1-home;
 int ids[N],cnt=0;
 for(int j=2;j<n;j++){
  int t=d[home][j];
  if(t<=d[other][j]&&w.a[j].b<=g[j]*17)ids[cnt++]=j;
 }
 Plan enemy[]={tactical(w,b,2,1),tactical(w,b,2,0),policy(w,b,2,0),Plan{},tactical(w,b,2,2)};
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
"""+s[idx:]
s=s.replace('Plan r=selectPlan(w,b);','Plan r=s.turn==1?opening(w,b):selectPlan(w,b);')
open('bot.cpp','w').write(s)
