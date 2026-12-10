import sys;sys.path.insert(0,'/home/claude/cast3')
import restyle as R
cfg={
 'bigmal':dict(belly=(0.07,0.30),smile=1.2,skin=dict(mult=(0.74,0.60,0.42),beard=((0.62,0.61,0.62),0.95),hairreg=((0.55,0.55,0.56),0.95)),hair=dict(bw=(0.55,0.55,0.56)),cloth=dict(bw=(0.30,0.30,0.31))),
 'pete':dict(belly=(0.07,0.30),smile=1.1,skin=dict(mult=(1.0,0.93,0.88),beard=((1.7,0.50,0.12),0.95),hairreg=((1.7,0.50,0.12),0.95)),hair=dict(bw=(1.7,0.50,0.12)),cloth=dict(bw=(0.30,0.30,0.31))),
 'hayden':dict(),
}
for k in sys.argv[1:]:
    R.P.clear();R.P.update(cfg[k]);R.portrait('hayden',f'/home/claude/cast3/rs_{k}_256.png',res=256)
