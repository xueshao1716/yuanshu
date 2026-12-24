"""Offline companion to check-star.py. Requires Pillow and numpy."""
from pathlib import Path
from PIL import Image
import numpy as np

assets = Path(__file__).resolve().parents[3] / 'frontend/src/theme/scenes'
for name, x, cx, cy in [('window-reading',610,1053,391), ('coast-photo',550,990,340), ('reading-photo',570,1008,375)]:
    def plane(suffix, alpha=False):
        path = assets / (name + suffix + '.webp')
        img = Image.open(path)
        assert ('A' in img.getbands()) == alpha
        assert img.size == (880 if suffix.endswith('portrait') else 1536,1024)
        if alpha:
            assert path.stat().st_size < 35000
        return np.array(img.getchannel('A') if alpha else img, dtype=float)
    wide, phone = plane(''), plane('-portrait')
    mask, vertical = plane('-depth-wide',True), plane('-depth-portrait',True)
    assert np.array_equal(mask[:,x:x+880], vertical)
    assert mask[cy-70:cy+70,cx-65:cx+65].mean() < 2, name
    assert mask[:300,:480].mean() > 220, name
    delta = np.abs(wide[:,x:x+880] - phone)
    assert delta.mean() < 4 and delta[cy-100:cy+100,cx-x-95:cx-x+95].mean() < 4
    size = sum((assets/(name+s+'.webp')).stat().st_size for s in ['-portrait','-depth-portrait'])
    assert size < (assets/(name+'.webp')).stat().st_size
    print(name, 'RGB delta', round(delta.mean(),2), 'portrait + mask bytes',size)
