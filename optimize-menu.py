"""Genera miniaturas WebP del catálogo. Requiere Pillow (pip install Pillow)."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent / 'img' / 'menu'
target = root / 'thumbs'
target.mkdir(exist_ok=True)
for source in root.glob('*.webp'):
    with Image.open(source) as image:
        if image.width <= 320:
            continue
        image.thumbnail((320, 320))
        image.save(target / source.name, 'WEBP', quality=75, method=6)
