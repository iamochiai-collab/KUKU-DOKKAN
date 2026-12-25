import cv2,os,numpy as np
for k in range(4):
    b=cv2.imread(f'test/q{k}.png');f=f'test/f{k}.png'
    b=cv2.resize(b,(3072,1536),interpolation=cv2.INTER_CUBIC)
    if os.path.exists(f):
        a=cv2.imread(f,cv2.IMREAD_UNCHANGED);y0,y1,x0,x1=int(.10*1536)+2,int(.60*1536)-2,2,1534
        m=np.zeros((1536,3072),np.float32);m[y0+30:y1-30,x0+50:x1-50]=1;m=cv2.blur(m,(61,61))[...,None]
        b=(b*(1-m)+a[...,:3]*m).astype(np.uint8)
    b=cv2.GaussianBlur(b,(0,0),3.2)
    f=b.astype(np.float32)/255;f=f**[.62,.72,.66,.62][k];h=cv2.cvtColor(f,cv2.COLOR_BGR2HSV);h[...,1]=np.clip(h[...,1]*[1.45,1.25,1.15,1.0][k],0,1);f=cv2.cvtColor(h,cv2.COLOR_HSV2BGR)
    if k==0: # 空をもっと青く
        y=np.linspace(0,1,1536)[:,None,None];m=np.clip((.52-y)/.12,0,1)*.35;f=f*(1-m)+np.array([1,.86,.62],np.float32)*m
    b=(np.clip(f,0,1)*255).astype(np.uint8)
    cv2.imwrite(f'./bg{k}.jpg',b,[1,86])
    g=f'test/g{k}.png'
    if os.path.exists(g):cv2.imwrite(f'./ground{k}.jpg',cv2.imread(g),[1,86])
