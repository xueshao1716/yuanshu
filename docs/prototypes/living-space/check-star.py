"""Offline checks for the first layered scene. Run from the repo with Python + Pillow + numpy."""
from pathlib import Path
from PIL import Image
import numpy as np

assets = Path(__file__).resolve().parents[3] / 'frontend/src/theme/scenes'
def load(name, size, limit, alpha=False):
    path = assets / (name + '.webp')
    assert path.exists(), f'missing scene asset {name}'
    img = Image.open(path)
    assert img.size == size and path.stat().st_size <= limit, (name, img.size, path.stat().st_size)
    assert ('A' in img.getbands()) == alpha
    return np.asarray(img.getchannel('A') if alpha else img).astype(float)

wide = load('star-tide', (1536,1024), 300000)
portrait = load('star-tide-portrait', (880,1200), 230000)
back = load('star-depth-wide', (1536,1024), 30000, True)
mobile = load('star-depth-portrait', (880,1200), 30000, True)
# These locations are measured on the wide star illustration, not transferable to photos.
assert np.mean(back[160:440,1000:1250]) < 3
assert np.mean(back[620:980,1140:1300]) < 3
assert np.mean(back[:,:700]) > 254 and np.min(mobile[:170]) == 255
assert np.array_equal(mobile[176:], back[:,656:])
# Do not reshape the character. Allow WebP quantization, but no geometric shift.
diff = np.abs(wide[:,656:]-portrait[176:])
assert diff.mean() < 4 and diff[130:500,320:610].mean() < 4
assert np.abs(portrait[175]-portrait[176]).mean() < 5
# Optional editing proofs only exist on the machine that prepared the assets.
proof = Path(__file__).resolve().parents[3] / 'tmp/star-layers'
if proof.is_dir():
    for suffix, matte in [('', back), ('-portrait', mobile)]:
        def alpha(name):
            with Image.open(proof / (name + suffix + '.png')) as image:
                return np.asarray(image.getchannel('A'), dtype=np.int16)
        subject = alpha('person')
        assert subject.shape == matte.shape
        assert np.all(subject + alpha('environment') == 255)
        assert matte[subject >= 220].mean() < 1
    print('Editing proofs: complementary alpha on both plates.')
print('Aligned desktop/mobile mattes; mean RGB delta %.2f. Portrait + mask: %d bytes.' % (
    diff.mean(), sum(p.stat().st_size for p in assets.glob('star-*-portrait.webp'))))
