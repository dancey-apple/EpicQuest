"""Find the two pupils in a Midjourney face (for mj_transplant.py anchors).

Usage: python mj_pupils.py in.png y0 y1   (rows to search for the eyes)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
a=np.array(Image.open(sys.argv[1]).convert("RGB")).astype(int); L=a.mean(-1); sat=a.max(-1)-a.min(-1)
y0,y1=int(sys.argv[2]),int(sys.argv[3])
white=(L>170)&(sat<90); reg=np.zeros_like(white); reg[y0:y1,280:740]=True; white&=reg
lab,n=ndimage.label(white); sz=ndimage.sum(white,lab,range(1,n+1))
res=[]
for i in np.argsort(sz)[-2:]+1:
    m=ndimage.binary_fill_holes(ndimage.binary_closing(lab==i,iterations=6))
    dark=m&(L<70); ys,xs=np.where(dark)
    res.append((round(xs.mean()),round(ys.mean())))
res.sort(); print(res, "centre",((res[0][0]+res[1][0])/2,(res[0][1]+res[1][1])/2),"dist",res[1][0]-res[0][0])
