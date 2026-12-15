import sys
s=open('scratch/'+sys.argv[1]+'.cpp').read()
s=s.replace('constexpr int N=24,H=20;', '''// Forecast time zero is the start of the current turn. Fleets use
// absolute offsets in the simulation so advancing never shifts an array.
constexpr int N=24;''').replace('struct Forecast{','''// Baseline trajectories with no new orders. The minimum friendly
// balance before the next ownership change bounds safe withdrawals.
struct Forecast{''').replace('struct Task{','''// A second opponent model commits current garrisons directly instead
// of scheduling future production. It also supplies a candidate plan.
struct Task{''').replace('struct Job{','''// Jobs compete for the same production. For an arrival at t, a source
// at distance d launches at u=t-d. Only u=0 orders leave this turn.
// Job types: 0 expansion, 1 attack, 2 defense (ties suffice).
struct Job{''').replace('int sum=0,en=0,now=0;', 'int sum=0,en=0;').replace('      if(!u)now+=z;\n','').replace('   for(int h=u;h<=L;h++)','''   // Spending at u reduces all later balances and can also constrain
   // earlier withdrawals. Restore the suffix minimum invariant.
   for(int h=u;h<=L;h++)''').replace('Plan selectPlan(','''// Rank full order lists against several reactions. The worst result
// receives extra weight. Prefer the baseline when scores are close.
Plan selectPlan(''').replace('w.left=201-s.turn;', 'w.left=s.max_turns+1-s.turn;')
s=s.replace('Plan policy(const World&w,const Forecast&b,int p,int mode)', 'Plan policy(const World&w,const Forecast&b,int p)').replace('policy(w,b,1,0)','policy(w,b,1)').replace('policy(w,b,2,0)','policy(w,b,2)').replace('(mode==1?22:15)','15').replace('&&mode!=1','').replace('mode==2?.85:.46','.46').replace('&&mode!=2','').replace('(mode==1?.38:.91)','.91')
s=s.replace('   if(cost>=w.left-t||cost>15&&w.t+w.left<193)', '   if(cost>=w.left-t||(cost>15&&w.t+w.left<193))').replace('en+x>sum||gap<0&&sum<x+g[j]*3','en+x>sum||(gap<0&&sum<x+g[j]*3)')
open('bot.cpp','w').write(s)
