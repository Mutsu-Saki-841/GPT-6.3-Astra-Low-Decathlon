s=open('scratch/d.cpp').read().replace('sp[N][21],used[N]={}','sp[N][21]').replace('z=max(0,z-used[i]);','').replace('max(0,sp[i][u]-used[i])','sp[i][u]').replace('used[i]+=z;x-=z;', '''x-=z;
   for(int h=u;h<=L;h++)sp[i][h]=max(0,sp[i][h]-z);
   for(int h=u-1;h>=0;h--)sp[i][h]=min(sp[i][h],sp[i][h+1]);''').replace('av[i]=max(0,av[i]-z);','av[i]=min(av[i],sp[i][0]);')
s=s.replace('int cap=0;', 'int cap=0,rein=0;').replace('cap+=sp[i][u];','cap+=sp[i][u];else if(b.a[i][u].p==q)rein+=sp[i][u];').replace('x+=int((cap-x)*.94);','x+=min(int((cap-x)*.91),rein+g[j]*4+12+int(.15*(cap-x)));')
s=s.replace('if(t>5)continue;v*=.38;', 'if(t>4||en>sum*2)continue;v*=.38;').replace('if(def)v*=3.7;', 'if(def)v*=5.7;')
open('bot.cpp','w').write(s)
