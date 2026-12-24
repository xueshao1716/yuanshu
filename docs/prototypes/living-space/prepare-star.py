"""Derive a mobile plate and two light mattes from the existing illustration, entirely offline.
Run: python docs/prototypes/living-space/prepare-star.py PATH_TO_LOCAL_U2NET_ONNX
Requires Pillow, numpy and onnxruntime. The application ships only the WebPs.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageOps
from scene_matte import extract, load_model, write_mask

root = Path(__file__).resolve().parents[3]
assets = root / 'frontend/src/theme/scenes'
plate = Image.open(assets / 'star-tide.webp').convert('RGB')
assert plate.size == (1536,1024)
x0, margin = 656, 176
crop = (x0, 0, plate.width, plate.height)
mobile = Image.new('RGB', (plate.width-x0, plate.height+margin))
# Use genuine unoccupied sky from the left. Match the colour at the join, leaving
# the entire original face, flyaways, and shoulder area at original resolution.
sky = plate.crop((0,0,800,margin)).resize((mobile.width,margin), Image.Resampling.LANCZOS)
edge = plate.crop((x0,0,plate.width,1)).resize(sky.size)
ramp = np.linspace(0,1,margin)[:,None,None]
pixels = np.asarray(sky, float) * (0.70 + 0.13*ramp)
blend = np.clip((ramp-.58)/.42,0,1)
blend = blend**2*(3-2*blend)
mobile.paste(Image.fromarray((pixels*(1-blend) + np.asarray(edge)*blend).astype('uint8')))
mobile.paste(plate.crop(crop), (0,margin))

subject, back = extract(load_model(sys.argv[1]), plate)
portrait_back = Image.new('L', mobile.size, 255)
portrait_back.paste(back.crop(crop),(0,margin))

mobile.save(assets/'star-tide-portrait.webp',quality=89,method=6)
write_mask(assets/'star-depth-portrait.webp',portrait_back)
write_mask(assets/'star-depth-wide.webp',back)
# Local editing proofs, not runtime dependencies. The landscape under the
# silhouette is unknown, so retain the hole rather than invent hidden pixels.
proof = root/'tmp/star-layers'
proof.mkdir(parents=True,exist_ok=True)
for name,alpha in [('person',subject),('environment',ImageOps.invert(subject))]:
    layer = plate.copy()
    layer.putalpha(alpha)
    layer.save(proof/(name+'.png'))
    portrait = mobile.copy()
    portrait_alpha = Image.new('L',mobile.size,0 if name=='person' else 255)
    portrait_alpha.paste(alpha.crop(crop),(0,margin))
    portrait.putalpha(portrait_alpha)
    portrait.save(proof/(name+'-portrait.png'))
