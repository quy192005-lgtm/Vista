from PIL import Image, ImageOps, ImageDraw
from pathlib import Path

files=sorted(Path('tmp/pdfs').glob('enw-page-*.png'))
thumbs=[]
for i,f in enumerate(files,1):
    im=Image.open(f).convert('RGB')
    im.thumbnail((420,594))
    canvas=Image.new('RGB',(440,630),'white')
    canvas.paste(im,((440-im.width)//2,22))
    ImageDraw.Draw(canvas).text((12,6),f'Page {i}',fill='#172554')
    thumbs.append(canvas)
sheet=Image.new('RGB',(880,630*((len(thumbs)+1)//2)),'#d9e2f0')
for i,im in enumerate(thumbs): sheet.paste(im,((i%2)*440,(i//2)*630))
sheet.save('tmp/pdfs/enw-contact-sheet.jpg',quality=88)
