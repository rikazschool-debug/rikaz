import sys, glob
from PIL import Image, ImageChops
def load(p,w=390):
    im=Image.open(p).convert("RGB"); return im.resize((w,round(im.height*w/im.width)))
def score(mine,mock):
    return min(score1(mine,mock,t) for t in range(0,111,2))
def score1(mine,mock,top=50):
    a=load(mine); b=load(mock); b=b.crop((0,top,390,b.height))
    h=min(a.height,b.height,844)
    a=a.crop((0,0,390,h)); b=b.crop((0,0,390,h))
    d=ImageChops.difference(a,b).convert("L"); px=d.load(); n=0
    for y in range(h):
        for x in range(390):
            if px[x,y]>40: n+=1
    return round(100*n/(390*h),1)
PAIRS=[("s-rooms","39-"),("s-events","40-"),("s-pickup","41-"),("g-eval","rikaz-51"),("t-hw","19-"),("g-circ","rikaz-57a"),("t-tt2","09-"),("t-nhw","17-"),("t-ntest","18-"),("g-vis","rikaz-54"),("g-pickup","rikaz-55"),("g-fam","rikaz-53a"),("t-nchat","12-")]
if __name__=="__main__":
    for s,m in (PAIRS if len(sys.argv)<2 else [tuple(sys.argv[1:3])]):
        mk=sorted(glob.glob("/tmp/mk/"+m+"*"))[0]
        print(s, score("/tmp/s-%s.png"%s, mk))
