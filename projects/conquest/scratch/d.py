s=open('scratch/b.cpp').read().replace('}\nvector<Order> decide',open('scratch/tac').read()+'}\nvector<Order> decide').replace('Plan r=policy(w,b,1,0);','Plan r=tactical(w,b,1,0);')
open('bot.cpp','w').write(s)
