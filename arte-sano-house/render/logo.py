"""Rebuilds the round brand mark as a clean vector. usage: logo.py barlow-600.woff2 out_dir"""
import sys,math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f=TTFont(sys.argv[1]);gs=f.getGlyphSet();cm=f.getBestCmap();U=f['head'].unitsPerEm
def arc(txt,R,center,size,track,flip=False):
    s=size/U;adv=[(gs[cm[ord(c)]].width*s+track) if c!=' ' else size*.42 for c in txt];tot=sum(adv)-track;out='';p=-tot/2
    for c,a in zip(txt,adv):
        if c!=' ':
            w=gs[cm[ord(c)]].width*s;th=(p+w/2)/R
            ang=center+(-th if flip else th)   # clockwise from top
            x=500+R*math.sin(ang);y=500-R*math.cos(ang);rot=ang+(math.pi if flip else 0)
            co,si=math.cos(rot),math.sin(rot);pen=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}')
            # glyph space -> centre, y flip, rotate, translate
            t=(co*s,si*s,si*s,-co*s,x-co*w/2,y-si*w/2)
            gs[cm[ord(c)]].draw(TransformPen(pen,t));out+=pen.getCommands()
        p+=a
    return out
def line(txt,cx,y,size):
    s=size/U;w=sum(gs[cm[ord(c)]].width*s+2 for c in txt);x=cx-w/2;out=''
    for c in txt:
        pen=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}');gs[cm[ord(c)]].draw(TransformPen(pen,(s,0,0,-s,x,y)));out+=pen.getCommands();x+=gs[cm[ord(c)]].width*s+2
    return out
T=arc('ARTE SANO',352,0,122,13)+arc('HOUSE',434,math.pi,122,17,True)+line('EST.',118,512,38)+line('2024',882,512,38)
FLAME='M500 218C508 262 548 282 560 326C566 316 568 306 567 294C590 324 588 372 560 398C548 409 532 416 522 418C536 400 536 380 520 362C514 374 508 378 504 380C506 366 500 350 490 342C492 362 470 372 470 394C470 404 474 412 480 418C448 412 424 388 424 354C424 328 438 314 444 292C452 300 456 308 458 318C482 292 498 262 500 218Z'
BEAN='<g transform="rotate(24 500 690)"><path d="M494 612C446 622 440 742 484 768C516 722 464 680 494 612Z"/><path d="M512 611C566 624 564 756 502 770C540 716 486 676 512 611Z"/></g>'
FORK='<g transform="translate(690 505) rotate(17)"><path d="M-37 -108v62c0 22 12 34 27 38l-5 104c0 18 30 18 30 0l-5-104c15-4 27-16 27-38v-62h-10v56h-11v-56h-10v56h-12v-56h-10v56h-11v-56z"/></g>'
WHEAT='<g fill="none" stroke="currentColor" stroke-width="13"><path d="M318 400V662"/><path d="M262 404V446Q262 476 292 480H318M374 404V446Q374 476 344 480H318"/><path d="M262 462V506Q262 540 294 542H318M374 462V506Q374 540 344 542H318"/><path d="M262 524V566Q262 600 294 602H318M374 524V566Q374 600 344 602H318"/><path d="M318 398Q286 434 318 470Q350 434 318 398Z"/></g>'
body=f'''<g fill="currentColor"><g fill="none" stroke="currentColor"><circle cx="500" cy="500" r="484" stroke-width="13"/><circle cx="500" cy="500" r="316" stroke-width="9"/><path d="M302 302L698 698M698 302L302 698" stroke-width="8"/><path d="M72 456h92M72 544h92M836 456h92M836 544h92" stroke-width="7"/></g><path d="{T}"/><path d="{FLAME}"/>{BEAN}{FORK}{WHEAT}</g>'''
out=sys.argv[2]
for n,c in(('logo-crema','#E9CFA9'),('logo-negro','#111111'),('logo-blanco','#ffffff')):
    open(f'{out}/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" color="{c}">{body}</svg>')
