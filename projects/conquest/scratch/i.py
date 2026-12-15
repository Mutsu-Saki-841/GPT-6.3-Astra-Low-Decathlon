s=open('scratch/h.cpp').read().replace('score+=(growth-cost)*(limit<20?1.:1.-.024*t);','''double weight=w.left+t<=20?1.:1.-.021*t;
  double investment=min(1.,max(0.,(w.left+t-20)*.05));
  score+=weight*(growth-cost*(1.-investment*.32));
  if(t>=15)score+=investment*.42*growth;''')
s=s.replace('mode==6?26:', 'mode==7?24:mode==6?26:').replace('if(gap<=0)v*=.74;', '''if(gap<=0)v*=.74;
     if(mode==7)v*=2.8;''').replace('if(mode==5&&!def','if(mode==7&&!def&&(t>4||sum<x+en))continue;\n     if(mode==5&&!def')
s=s.replace('tactical(w,b,1,6)};', 'tactical(w,b,1,6),tactical(w,b,1,7)};').replace('int count=8;', 'int count=9;').replace('i>=8?32','i>=9?32')
s=s.replace('tactical(w,b,2,3),policy(w,b,2,0)','tactical(w,b,2,7),policy(w,b,2,0)').replace('k==1?3:4','k==1?7:4')
open('bot.cpp','w').write(s)
