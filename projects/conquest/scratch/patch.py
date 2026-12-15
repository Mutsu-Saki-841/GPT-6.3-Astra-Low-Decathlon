p='bot.cpp'
s=open('scratch/a.cpp').read().replace('int av[N]={},','bool saved[N]={};int av[N]={},').replace('  front[i]=b.dist[q][i];\n  if','  if').replace('  else if(b.a[i][L].p==p)for(int j=0;j<n;j++)front[j]=0; // updated below','').replace('if(b.loss[i]<=L)','if(!saved[i]&&b.loss[i]<=L)').replace('if(total<x)continue;', '''if(total<x)continue;
  if(type==2)saved[j]=true;''').replace('if(own==q&&t>10)v*=.4;', '''if(!def&&own==q&&t>6&&mode!=2&&enemy+need>sum*.8)continue;
    if(!def&&own==q&&t>8)v*=.2;''').replace('if(enemy>sum-need&&gap<=0)v*=.22;', '''if(gap<=0&&enemy>sum-need&&mode!=1)continue;
    if(gap<0&&t>7&&mode!=1)continue;''').replace('if(type==0||d[i][j]==t||b.a[j][d[i][j]].p!=0)','if(type==0||d[i][j]==t||b.a[j][d[i][j]].p!=0)').replace('if(need>sum)continue;', '''if(need>sum)continue;
   if(!def&&!neutral&&!own&&A[t-1].p==0)continue;''')
open(p,'w').write(s)
