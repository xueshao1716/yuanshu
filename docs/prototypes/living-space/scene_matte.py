"""Local-only subject extraction and environment alpha for the home scenes."""
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter, ImageOps


def load_model(path):
    # U2-Net saliency inference. No rembg model resolver: never download on a missing file.
    conf = ort.SessionOptions()
    conf.intra_op_num_threads = 3
    session = ort.InferenceSession(str(Path(path).resolve(strict=True)),conf,providers=['CPUExecutionProvider'])
    return session


def extract(session, plate):
    rgb = np.asarray(plate.resize((320,320),Image.Resampling.LANCZOS))/255
    x = (rgb-[.485,.456,.406])/[.229,.224,.225]
    m = session.run(None,{session.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[0][0,0]
    m = (m-m.min())/(m.max()-m.min())
    subject = Image.fromarray((255*m).astype('uint8')).resize(plate.size,Image.Resampling.LANCZOS)
    # A soft guard band protects wisps of hair from bright streaks. Use this mask only
    # on the light plane: cutting and re-encoding the actual face adds visible seams.
    guard = subject.point(lambda p: 255 if p>55 else 0).filter(ImageFilter.MaxFilter(9))
    back = ImageOps.invert(guard.filter(ImageFilter.GaussianBlur(4))).point(lambda v: round(v/17)*17)
    return subject, back


def write_mask(name, alpha):
    plane = Image.new('RGBA',alpha.size,'white')
    plane.putalpha(alpha)
    plane.save(name,lossless=True,method=6)
