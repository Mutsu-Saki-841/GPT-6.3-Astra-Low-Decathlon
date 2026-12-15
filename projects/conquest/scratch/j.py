s=open('scratch/h.cpp').read().replace('Plan cand[16]', 'Plan cand[24]')
s=s.replace(' Plan opp[3]', ''' // Intercept exposed colonies, or reinforce a contested foothold before
 // it falls. All sources commit simultaneously in this alternative.
 for(int j=0;j<n&&count<24;j++){
  if(w.a[j].p||!b.a[j][20].p)continue;
  int t=1;
  while(!b.a[j][t].p)t++;
  int side=b.a[j][t].p;
  if(side==1&&b.dist[2][j]>t+3)continue;
  int amt=0;
  bool use[N]={};
  for(int i=0;i<n;i++)if(w.a[i].p==1&&d[i][j]<=t+5&&b.spare[i]){
   int k=d[i][j];
   if(side==2&&(k<=t||b.a[j][k].p!=2))continue;
   if(side==1&&k<t)continue;
   use[i]=true;amt+=b.spare[i];
  }
  if(amt<7)continue;
  Plan m;
  for(int h=0;h<ans.m;h++){
   auto o=ans.o[h];
   if(!use[o.from])m.add(o.from,o.to,o.troops);
  }
  for(int i=0;i<n;i++)if(use[i])m.add(i,j,b.spare[i]);
  cand[count++]=m;
 }
 Plan opp[3]''').replace('count()>15','count()>18')
open('bot.cpp','w').write(s)
