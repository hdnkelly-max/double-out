import sys,cv2,numpy as np
orig=cv2.imread(sys.argv[1]); edit=cv2.imread(sys.argv[2]); out=sys.argv[3]
h,w=orig.shape[:2]; edit=cv2.resize(edit,(w,h))
g1=cv2.cvtColor(orig,cv2.COLOR_BGR2GRAY); g2=cv2.cvtColor(edit,cv2.COLOR_BGR2GRAY)
# feature homography
orb=cv2.SIFT_create(6000); k1,d1=orb.detectAndCompute(g1,None); k2,d2=orb.detectAndCompute(g2,None)
m=cv2.BFMatcher().knnMatch(d2,d1,k=2); good=[a for a,b in m if a.distance<.7*b.distance]
src=np.float32([k2[a.queryIdx].pt for a in good]); dst=np.float32([k1[a.trainIdx].pt for a in good])
H,inl=cv2.findHomography(src,dst,cv2.RANSAC,3.0)
print('matches',len(good),'inliers',int(inl.sum())); print(np.round(H,4))
al=cv2.warpPerspective(edit,H,(w,h),borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(out,al)
d=cv2.absdiff(cv2.GaussianBlur(orig,(9,9),0),cv2.GaussianBlur(al,(9,9),0)).max(2)
cv2.imwrite(out.replace('.png','_diff.jpg'),d*3)
print('median diff',np.median(d))
