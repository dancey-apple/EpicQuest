"""Clean parts from mj_transplant.py: drop rim-light colour (keeping reflections
inside eye whites as eye white), outline slivers and specks.

Usage: python mj_clean.py partsdir/
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
d=sys.argv[1]
for name in ["eyes","brows","mouth"]:
    p=f"{d}/{name}.png"; a=np.array(Image.open(p)).astype(int); m=a[...,3]>0
    r,g,b=a[...,0],a[...,1],a[...,2]
    rim=((g>r+35)&(b>r+25)|(r>g+60)&(b>g+40))&m
    if name=="eyes":
        L=a[...,:3].mean(-1); white=m&(L>150)&~rim
        opening=ndimage.binary_fill_holes(ndimage.binary_closing(white|(rim&ndimage.binary_dilation(white,iterations=6)),iterations=2))
        inside=rim&opening&ndimage.binary_dilation(white,iterations=8)
        if white.any(): a[inside,:3]=np.median(a[white][:,:3],0)
        rim&=~inside
    a[rim,3]=0
    m=a[...,3]>0; lab,n=ndimage.label(m,structure=np.ones((3,3)))
    mins={"eyes":80,"brows":150,"mouth":400}[name]
    for i,sl in enumerate(ndimage.find_objects(lab),1):
        comp=lab==i; cy,cx=ndimage.center_of_mass(comp)
        if comp.sum()<mins or (name=="eyes" and 480<cx<545): a[comp,3]=0
    a[a[...,3]==0,:3]=0
    Image.fromarray(a.astype(np.uint8)).save(p)
