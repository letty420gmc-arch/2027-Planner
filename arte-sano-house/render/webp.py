"""png renders to webp. usage: webp.py full_dir site/img"""
import sys,glob,os;from PIL import Image
i,o=sys.argv[1:3];os.makedirs(o+'/spin',exist_ok=True)
for f in glob.glob(i+'/*.png'):
    n=os.path.basename(f)[:-4];sp=n[-3:-2]=='_' and n[-2:].isdigit();m=Image.open(f);d=f'{o}/{"spin/" if sp else ""}{n}.webp'
    if not os.path.exists(d) or os.path.getmtime(d)<os.path.getmtime(f): m.save(d,quality=80 if sp else 86,method=6)
