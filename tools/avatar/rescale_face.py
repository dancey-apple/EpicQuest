"""Scale a placed teen face about the top of the head (512, 175).

For faces ChatGPT drew on its own redrawn, smaller-faced head: after
place_base.py, scale by 1.15 so the eyes and mouth land in the teen boxes.

Usage: python rescale_face.py placed.png out.png 1.15
"""
import sys
from PIL import Image
src,out,s=sys.argv[1],sys.argv[2],float(sys.argv[3])
im=Image.open(src).convert("RGBA")
w=round(1024*s); big=im.resize((w,w),Image.LANCZOS)
ox=round(512-512*s); oy=round(175-175*s)
c=Image.new("RGBA",(1024,1024)); c.alpha_composite(big.crop((-ox,-oy,-ox+1024,-oy+1024)) if ox<=0 else big,(0,0))
c.save(out)
