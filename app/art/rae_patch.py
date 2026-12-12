"""Original Mercer workshop back panel. Pillow + NumPy, DejaVu Sans Bold."""
import sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np, math
rng=np.random.default_rng(193)
# Small repeated denim and leather swatches, with a woven grain and worn seams.
if len(sys.argv)>1:
    key=sys.argv[1]
    rng=np.random.default_rng(875)
    v,u=np.mgrid[:384,:256]
    if key=="hair":
        t=u*1.3 + np.sin(v/56 + u/30)*.60 + v*.031
        noise=11*np.sin(t*.67)+7*np.sin(t*1.55)+7*np.cos(t*.24)+5*np.cos(3*t)+rng.normal(0,2,t.shape)
        rgb=[43,22,21]
    else:
        noise=6*np.sin((u+v)*1.6)+rng.normal(0,6,u.shape)
        noise-=9*np.cos(u*4*np.pi/256)
        noise+=rng.normal(0,3,(384,1))
        if key=="jean":
            rgb=[49,56,70]
            noise+=12*np.cos(u*6*np.pi/256)*np.sin(v*.016)
        else: rgb=[31,75,78]
    im=Image.fromarray(np.clip(np.array(rgb)+noise[:,:,None],0,255).astype('uint8'))
    d=ImageDraw.Draw(im)
    if key!="hair":
        for x in [64,192]:
            d.line([(x,0),(x,384)],fill='#1a202a',width=5)
            for y in range(0,384,7):d.line([(x+3,y),(x+3,y+4)],fill='#907968' if key=='jean' else '#749399',width=1)
    im.save(sys.stdout.buffer,'JPEG',quality=86)
    sys.exit()
W=1024; H=512
fabric=Image.new('RGB',(W,H),'#24565a')
draw=ImageDraw.Draw(fabric)
ink='#191526'
# Contrast yoke and side seams
for x in (288,334,690,736):
    draw.line((x,0,x,H),fill='#0e323c',width=6)
    for i in range(0,H,9): draw.line((x+4,i,x+4,i+4),fill='#80a49b',width=1)
draw.polygon([(0,0),(1024,0),(1024,83),(710,83),(512,116),(312,83),(0,83)],fill='#17363d')
for v,w,c in ((0,6,'#10252a'),(5,2,'#69989c')):
    draw.line([(0,83+v),(312,83+v),(512,116+v),(710,83+v),(1024,83+v)],fill=c,width=w)
for x in (0,1023):
    draw.line((x,0,x,H),fill='#10292a',width=44)
    for j in range(0,H,6):draw.line((x-5,j,x+5,j),fill='#a38569',width=3)
for i in range(11):
    draw.line((0,424+8*i,1024,424+8*i),fill='#123139',width=3)
# Distressed palm sunset, inlaid into coat UVs to follow its silhouette.
s=320
p=Image.new('RGB',(s,s),ink);d=ImageDraw.Draw(p)
for y in range(18,296,15):
    if y<204:
        d.rectangle((0,y,s,y+12),fill=(255,round(208-y*.81),round(89-y*.24)))
    else:d.rectangle((0,y,s,y+9),fill=(25,112,122))
for i in range(23):
    x=i*15
    y=204-rng.integers(15,45)
    d.rectangle((x,y,x+14,203),fill=ink)
    for j in range(y+3,200,8):
        if rng.random()<.5:d.rectangle((x+2,j,x+6,j+3),fill='#ffc274')
for x,y,b,scale in [(140,87,65,1.),(224,149,170,.62)]:
    for i in range(y,320):
        a=(i-y)/(320-y);u=x+(b-x)*a*a
        d.line((u-6-5*a,i,u+5+3*a,i),fill=ink)
    for i in range(9):
        a=math.pi*2*i/9
        w=math.cos(a);h=math.sin(a)
        f=lambda q,j:(x+(w*q-h*j)*scale,y+(h*q+w*j)*scale)
        d.polygon([f(0,0),f(19,-10),f(51,-10),f(84,9),f(44,1),f(28,6)],fill=ink)
        for j in range(13,76,7):d.line((f(j,-4+9*(j/76)**3),f(j-7,12)),fill=ink,width=3)
for rr,color,b in [(1,'#0a2430',18),(6,'#fcbb6e',4),(12,ink,4)]:
    d.ellipse((rr,rr,s-rr,s-rr),outline=color,width=b)
mask=Image.new('L',(s,s));ImageDraw.Draw(mask).ellipse((0,0,s,s),fill=255)
fabric.paste(p.resize((236,256),Image.Resampling.LANCZOS),(394,108),mask.resize((236,256)))
font=ImageFont.truetype('DejaVuSans-Bold.ttf',21)
draw.text((512,386),'M E R C E R',font=font,anchor='mm',fill='#f0bf82')
for k in (392,600):
    for v in (383,390):draw.line((k,v,k+32,v),fill='#ef8559',width=3)
noise=rng.normal(0,6,(H,W))
noise[1::3]-=4
noise-=rng.exponential(.85,(H,W))**2
im=Image.fromarray(np.clip(np.float32(fabric)+noise[:,:,None],0,255).astype('uint8'))
im.save(sys.stdout.buffer,'JPEG',quality=89)
