import sys, numpy as np, cv2
from PIL import Image
def stitch(top, bot, H):
    t = Image.open(top); b = Image.open(bot); S = Image.new('RGB', (1568, H)); S.paste(b, (0, H - b.height)); S.paste(t.crop((0, 0, 1568, 500)), (0, 0)); return np.asarray(S)
def align(B, ref_path, out):
    A0 = np.asarray(Image.open(ref_path).convert('RGB'))
    g1 = cv2.cvtColor(B, cv2.COLOR_RGB2GRAY); g0 = cv2.cvtColor(A0, cv2.COLOR_RGB2GRAY)
    sf = cv2.SIFT_create(5000); k1, d1 = sf.detectAndCompute(g1, None); k0, d0 = sf.detectAndCompute(g0, None)
    mt = cv2.BFMatcher().knnMatch(d1, d0, k=2); good = [x for x, y in mt if x.distance < .72 * y.distance]
    p1 = np.float32([k1[m.queryIdx].pt for m in good]); p0 = np.float32([k0[m.trainIdx].pt for m in good])
    M, inl = cv2.estimateAffinePartial2D(p1, p0, ransacReprojThreshold=4); print(out, len(good), int(inl.sum()), M.round(3).tolist())
    Wp = cv2.warpAffine(B, M, (A0.shape[1], A0.shape[0]), borderMode=cv2.BORDER_REPLICATE).astype(float)
    top = int(max(0, M[1, 2]) + 6); a = np.clip((np.arange(A0.shape[0]) - top) / 14, 0, 1)[:, None, None]
    Wp = A0 * (1 - a) + Wp * a   # patch the stretched top rows from the reference
    Image.fromarray(Wp.astype('uint8')).save(out, quality=92); return Wp
if __name__ == '__main__':
    B = stitch(sys.argv[1], sys.argv[2], int(sys.argv[3])); align(B, sys.argv[4], sys.argv[5])
