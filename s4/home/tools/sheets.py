from PIL import Image,ImageDraw,ImageFont
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda s:ImageFont.truetype(F,s)
N=['Run-down shack','Rented flat (No. 12)','Do-up villa','Renovated bungalow','Lifestyle block','Beach house','Mansion']
K=['shack','flat','villa','bungalow','lifestyle','beach','mansion']
W,H=1340,1000
def grid(title,tiles,bg,cellh,cols=4):
  o=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(o);d.text((16,10),title,fill='#f4efe6',font=f(24))
  cw=(W-16*(cols+1))//cols;y0=52
  for i,(im,lab) in enumerate(tiles):
    r,c=divmod(i,cols);x=16+c*(cw+16);y=y0+r*(cellh+44)
    im=im.copy();im.thumbnail((cw,cellh));px=x+(cw-im.width)//2;py=y+(cellh-im.height)
    if im.mode=='RGBA':o.paste(im,(px,py),im)
    else:o.paste(im,(px,py))
    d.text((x,y+cellh+6),lab,fill='#f4efe6',font=f(17))
  return o
ext=[(Image.open(f'out/{k}.png'),f'{i+1}  {N[i]}') for i,k in enumerate(K)]
grid('YOUR HOME: 7 exteriors, r2: empty drives, new villa',ext,'#5d6b74',268,cols=3).save('rv_ext.jpg',quality=88)
it=[(Image.open(f'int2/i{i+1}.png'),f'{i+1}  {N[i]}') for i in range(7)]
grid('YOUR HOME: 7 interiors, r2: empty trophy shelves, correct boards, grander villa',it,'#24262c',268,cols=3).save('rv_int.jpg',quality=88)
tw=[(Image.open(f'../town2/k{i+1}_golden.png').crop((150,330,780,1250)),f'{i+1}  {N[i]}') for i in range(7)]
grid('In the street, r2: tier default car in the drive, home camera pose',tw,'#1d1f24',400).save('rv_town.jpg',quality=88)
P=[('board_nail','Nailed board'),('board_cabinet','Cabinet'),('board_ring','LED surround'),('board_stage','Pro stage'),
   ('cab_plank','Plank + bricks'),('cab_shelf','Flat-pack'),('cab_glass','Lit cabinet'),('cab_wall','Trophy wall'),
   ('light_bulb','Bare bulb'),('light_clamp','Work light'),('light_arm','LED arm'),('light_truss','Stage truss'),
   ('car_ute','Old ute'),('car_wagon','Wagon'),('car_dualcab','Dual-cab'),('car_4wd','4WD'),('car_ev','EV SUV'),('car_sports','GT')]
src=lambda n:('props/out/' if n.startswith(('board','cab')) else 'props/outB/')+n+'.png'
o=Image.new('RGB',(W,H),'#5d6b74');d=ImageDraw.Draw(o);d.text((16,10),'Upgrade props: boards, trophy cabinets, lights, car in the drive',fill='#f4efe6',font=f(24))
rows=[P[0:4],P[4:8],P[8:12],P[12:18]];hs=[200,230,130,190];y=52
for row,hh in zip(rows,hs):
  cw=(W-16*(len(row)+1))//len(row)
  for j,(n,lab) in enumerate(row):
    im=Image.open(src(n));im.thumbnail((cw,hh));x=16+j*(cw+16);o.paste(im,(x+(cw-im.width)//2,y+hh-im.height),im);d.text((x,y+hh+4),lab,fill='#f4efe6',font=f(15))
  y+=hh+30
o.save('rv_props.jpg',quality=88)
