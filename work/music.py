import numpy as n,subprocess
R=24000
for j,bpm in enumerate([92,122,108,76,65,96]):
 beat=60/bpm
 y=n.zeros(int(R*beat*128))
 rng=n.random.default_rng(j)
 def add(start,d,p,amp,k=0):
  a=int(R*beat*start);w=y[a:a+int(R*d*beat)];t=n.arange(len(w))/R
  x=6.283*t*220*2**((p+j-3)/12)
  s=n.sin(x+.45*n.sin(2*x)*n.exp(-5*t))+.22*n.sin(x*1.003)+.13*n.sin(x*3)
  if k==1:s=n.sin(310*t+19*(1-n.exp(-43*t)))
  if k==2:s=rng.normal(size=len(t))
  w+=amp*s*n.minimum(1,t*(500 if k else 35))*n.exp(-4*t/(d*beat))
 for m in range(32):
  r=[[-4,1,3,0],[0,-2,-4,-7],[1,3,5,0],[-7,-2,0,-4],[0,5,1,-4],[5,3,1,0]][j][m%4]
  chord=[r,r+(3 if r in (-4,-2,5) else 4),r+7,r+(10 if r==3 else 11)]
  for i,p in enumerate(chord):add(m*4+i*.06,6,p,.064)
  for h in [0,2.5]:add(m*4+h,2,r-12,.16)
  for i in range(8):
   u=m*4+i/2
   if (i+j)%3==0 or (m%8>3 and i==7):
    p=chord[(i+m%4+j)%4]+12
    add(u,1.7,p,.09);add(u+.75,2,p,.029)
   if j!=4 and 2<=m<30:
    if i in ([0,2,4,6] if j==1 else [0,5]):add(u,.62,0,.28,1)
    if i%4==2:add(u,.32,0,.09,2)
    if i%2:add(u,.14,0,.035,2)
 y[-R*2:]*=n.linspace(1,0,R*2)
 subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','56k',str(j)+'.mp3'],input=y.astype('f').tobytes())
