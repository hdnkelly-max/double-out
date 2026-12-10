import sys;sys.path.insert(0,'/home/claude/char27')
import pose
pose.KEYV=215
spec=[('RightArm','Y',80),('RightForeArm','Y',100),('Spine1','Z',10),('Head','Z',8),('Head','Y',6),('LeftArm','Y',8),('LeftForeArm','Y',12)]
pose.go2(spec,'full','/home/claude/char27/pump_big.png',(3200,4200),fists=True,fs=0.55)
print('DONE')
