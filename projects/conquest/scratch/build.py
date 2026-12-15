s=open('scratch/b.cpp').read().replace('}\nvector<Order> decide',open('scratch/search').read()+'}\nvector<Order> decide').replace('Plan r=policy(w,b,1,0);','Plan r=search(w,b);')
open('bot.cpp','w').write(s)
