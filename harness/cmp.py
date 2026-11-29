import sys
from PIL import Image
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB')
b=b.resize((390,int(b.size[1]*390/b.size[0]))); h=max(a.size[1],b.size[1])
o=Image.new('RGB',(790,h),'white'); o.paste(a,(0,0)); o.paste(b,(400,0)); o.save(sys.argv[3])
