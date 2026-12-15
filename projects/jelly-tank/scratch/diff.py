from PIL import Image,ImageChops
for j in [3,0]:
 for t in range(3):
  a,b=[Image.open(f'scratch/D{j}-{f}-{t}.png').convert('RGB') for f in (3,5)]
  d=ImageChops.difference(a,b)
  print(j,t,d.getbbox(),d.getextrema(),921600-d.convert('L').histogram()[0])
  d.point(lambda x:x*20).resize((640,360)).save(f'scratch/d{j}{t}.jpg')
