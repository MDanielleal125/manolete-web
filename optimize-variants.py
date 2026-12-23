from pathlib import Path
from PIL import Image
from fontTools.ttLib import TTFont
from concurrent.futures import ThreadPoolExecutor

font = TTFont('assets/b.ttf')
font.flavor = 'woff2'
font.save('assets/b.woff2')
with Image.open('img/album/manolete-20-anos.webp') as im:
    im.thumbnail((144,144),Image.Resampling.LANCZOS)
    im.save('img/album/mini.webp',quality=88,method=6)

def encode(src):
    with Image.open(src) as im:
        def save(image,target):
            image.save(target, quality=68, speed=5, subsampling='4:4:4',max_threads=2)
            if target.stat().st_size >= src.stat().st_size:
                target.unlink()
        save(im,src.with_suffix('.avif'))
        if 'hero_section' in src.parts:
            im.thumbnail((960,960),Image.Resampling.LANCZOS)
            save(im,src.with_suffix('.mobile.avif'))

with ThreadPoolExecutor(3) as pool:
    list(pool.map(encode,Path('img').rglob('*.webp')))

