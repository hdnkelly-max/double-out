import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png (writes anchors_raw.json and overlays there)
import cv2, numpy as np, json
def gradmaps(name):
    im = cv2.imread(f'{ART}/{name}.png'); g = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32), (3,3), 0)
    gx = np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)); gy = np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)); return gx, gy
def snap(gx, gy, box, tol=.008):
    H, W = gx.shape; x0, y0, x1, y1 = box
    def best_x(x, ya, yb):
        a, b = int((x-tol)*W), int((x+tol)*W); ya, yb = int(ya*H), int(yb*H)
        s = gx[ya:yb, a:b].mean(axis=0); return (a + int(np.argmax(s))) / W
    def best_y(y, xa, xb):
        a, b = int((y-tol)*H), int((y+tol)*H); xa, xb = int(xa*W), int(xb*W)
        s = gy[a:b, xa:xb].mean(axis=1); return (a + int(np.argmax(s))) / H
    h, w = y1-y0, x1-x0
    return [round(best_x(x0, y0+.2*h, y1-.2*h),4), round(best_y(y0, x0+.2*w, x1-.2*w),4), round(best_x(x1, y0+.2*h, y1-.2*h),4), round(best_y(y1, x0+.2*w, x1-.2*w),4)]
