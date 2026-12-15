s=open('scratch/f.cpp').read()
s=s.replace('if(mode==2&&!def)v*=.4;', '''if(mode==2&&!def)v*=.4;
     if(mode==5&&!def&&(sum<x+en||t>6))continue;
     if(mode==6&&!def&&t>4)continue;''').replace('mode==2?22:', 'mode==6?26:mode==2?22:').replace('if(type==1&&mode==3)', 'if(type==1&&mode==6)x+=min(cap-x,3*g[j]+4);else if(type==1&&mode==3)')
s=s.replace('Plan cand[6]', 'Plan cand[16]').replace('policy(w,b,1,0),Plan{}};', '''policy(w,b,1,0),Plan{},tactical(w,b,1,5),tactical(w,b,1,6)};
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
 }''').replace('i<6;i++','i<count;i++').replace('i==5?42:i==4?24:i?7:0','i==5?42:i==4?24:i>=8?32:i?7:0')
open('bot.cpp','w').write(s)
