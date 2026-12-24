"""python docs/prototypes/living-space/prepare-plates.py PATH_TO_LOCAL_U2NET_ONNX"""
from pathlib import Path
import sys
from PIL import Image, ImageOps
from scene_matte import extract, load_model, write_mask

root = Path(__file__).resolve().parents[3]
assets = root / 'frontend/src/theme/scenes'
session = load_model(sys.argv[1])
# Keep the original pixel scale. Each frame centres its own face, not the star illustration's.
for name, x in [('window-reading',610), ('coast-photo',550), ('reading-photo',570)]:
    plate = Image.open(assets / (name+'.webp')).convert('RGB')
    assert plate.size == (1536,1024)
    subject, back = extract(session, plate)
    crop = (x,0,x+880,1024)
    plate.crop(crop).save(assets/(name+'-portrait.webp'), quality=85, method=6)
    write_mask(assets/(name+'-depth-wide.webp'), back)
    write_mask(assets/(name+'-depth-portrait.webp'), back.crop(crop))
    proof = root / 'tmp' / (name+'-layers')
    proof.mkdir(parents=True,exist_ok=True)
    for kind,alpha in [('person',subject), ('environment',ImageOps.invert(subject))]:
        layer = plate.copy()
        layer.putalpha(alpha)
        layer.save(proof/(kind+'.png'))
        layer.crop(crop).save(proof/(kind+'-portrait.png'))
