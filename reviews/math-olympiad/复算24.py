"""Evaluate the submitted finite sum independently after the exam."""
from itertools import combinations,permutations
from fractions import Fraction
from math import comb
from collections import Counter
def count():
 I=set(range(6))
 V=[('E',i) for i in sorted(I)]+[('Q',i) for i in sorted(I)]+[('L',frozenset(t)) for t in combinations(sorted(I),2)]
 def D(v,w):
  a,i=v;b,j=w
  if a=='L' and b=='L':return i.isdisjoint(j)
  if a=='L':return j in i
  if b=='L':return i in j
  return a!=b and i!=j
 marks=[{j for j,y in enumerate(V) if D(x,y)} for x in V]
 sixes=[V[:6],V[6:12]]
 for a in 'EQ':
  for S in combinations(range(6),3):
   sixes.append([(a,i) for i in S]+[('L',frozenset(t)) for t in combinations(I-set(S),2)])
 for i,j in permutations(range(6),2):
  sixes.append([('E',i),('Q',i)]+[('L',frozenset([j,h])) for h in I-{i,j}])
 assert len(set(map(frozenset,sixes)))==72
 patterns=[tuple(sorted(m & I)) for m in marks[6:]]
 counts=Counter()
 for S in sixes:
  T=[V.index(v) for v in S]
  assert all(not marks[j].intersection(T) for j in T)
  loc={j:i for i,j in enumerate(T)}
  remain={tuple(sorted(loc[k] for k in marks[j] if k in loc)):j for j in range(27) if j not in loc}
  assert set(remain)==set(patterns) and len(remain)==21
  for perm in permutations(range(6)):
   sig=[T[i] for i in perm]+[remain[tuple(sorted(perm[i] for i in pat))] for pat in patterns]
   first=any(i==j for i,j in enumerate(sig))
   second=any(i==sig[j] for i,j in enumerate(sig))
   counts[first,second]+=1
 assert sum(counts.values())==51840 and not counts[True,False]
 print(dict(counts))
 print(Fraction(counts[False,True],counts[True,True]+counts[False,True]))
if __name__=='__main__':count()
