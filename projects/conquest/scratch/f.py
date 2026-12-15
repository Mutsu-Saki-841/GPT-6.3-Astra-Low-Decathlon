s=open('scratch/e.cpp').read()
s=s.replace('if(A[u].p==0&&!neu)continue;', 'if(!mode&&A[u].p==0&&!neu)continue;').replace('if(!def&&A[L].p==p)continue;', '''if(!def&&A[L].p==p)continue;
    if(mode&&!neu&&!A[t-1].p)continue;''').replace('if(def)v*=5.7;', '''if(def)v*=5.7;
     if(mode==2&&!def)v*=.4;
     if(mode==3&&!def)v*=1.6;''').replace('mode?20:16','mode==2?22:mode==3?10:16').replace('if(type==1)x+=min','if(type==1&&mode==3)x+=int(.95*(cap-x));else if(type==1)x+=min')
r=open('scratch/search').read().split('Plan search')[0].replace('13),limit=min(w.left,24)','11),limit=min(w.left,20)').replace('Plan a=policy(w,b,1,0),c=policy(w,b,2,mode);','Plan a=tactical(w,b,1,1),c=mode==4?policy(w,b,2,0):tactical(w,b,2,mode);').replace('limit<24','limit<20')
r+="""
Plan selectPlan(const World&w,const Forecast&b){
 Plan ans=tactical(w,b,1,1);
 Plan cand[6]={ans,tactical(w,b,1,0),tactical(w,b,1,2),tactical(w,b,1,3),policy(w,b,1,0),Plan{}};
 Plan opp[3]={tactical(w,b,2,1),tactical(w,b,2,3),policy(w,b,2,0)};
 double best=-1e20;
 auto start=chrono::steady_clock::now();
 for(int i=0;i<6;i++){
  bool dup=false;
  for(int j=0;j<i;j++)if(cand[i].m==cand[j].m&&!memcmp(cand[i].o,cand[j].o,sizeof(Order)*cand[i].m))dup=true;
  if(dup)continue;
  double sum=0,low=1e20;
  for(int k=0;k<3;k++){
   if(chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()>15)return ans;
   double v=rollout(w,cand[i],opp[k],k==0?1:k==1?3:4);
   sum+=v;low=min(low,v);
  }
  double val=sum+.7*low-(i==5?42:i==4?24:i?7:0);
  if(val>best){best=val;ans=cand[i];}
 }
 return ans;
}
"""
s=s.replace('}\nvector<Order> decide',r+'}\nvector<Order> decide').replace('Plan r=tactical(w,b,1,0);','Plan r=selectPlan(w,b);')
open('bot.cpp','w').write(s)
