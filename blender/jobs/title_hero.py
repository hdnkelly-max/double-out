# hero figure studies: usage title_hero.py <who> <pose> [w h samples]
import sys; sys.path.insert(0,'jobs'); sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_lib import *
def pose(arm,kind):
    if kind=='aim':      # sizing up the shot: dart by the cheek, eyes on you
        turn(arm,'Spine',ax('z',14)); turn(arm,'Spine2',ax('z',8)); turn(arm,'Neck',ax('z',-10)); turn(arm,'Head',ax('z',-8)); turn(arm,'Head',ax('x',4))
        aim(arm,'RightArm',(-.74,-.62,-.12)); aim(arm,'RightForeArm',(.06,-.5,.86)); aim(arm,'RightHand',(.0,-.55,.82)); roll(arm,-50); fingers(arm,'Right',GRIP)
        aim(arm,'LeftArm',(.50,.10,-.86)); aim(arm,'LeftForeArm',(.04,-.80,-.42)); aim(arm,'LeftHand',(-.12,-.95,-.1)); fingers(arm,'Left',GRIP)
    if kind=='walk':     # the walk-on: right fist up with the darts, left arm out to the crowd
        turn(arm,'Spine',ax('z',-8)); turn(arm,'Spine2',ax('x',-4)); turn(arm,'Head',ax('x',-2))
        aim(arm,'RightShoulder',(-.8,0,.5),.5); aim(arm,'RightArm',(-.86,-.12,.45)); aim(arm,'RightForeArm',(-.05,-.2,.98)); aim(arm,'RightHand',(0,-.15,1)); fingers(arm,'Right',FIST)
        aim(arm,'LeftArm',(.62,-.1,-.78)); aim(arm,'LeftForeArm',(.5,-.72,-.3)); fingers(arm,'Left',{k:v*.25 for k,v in FIST.items()},(.1,.1,.1))
        aim(arm,'RightUpLeg',(-.08,-.22,-.97)); aim(arm,'LeftUpLeg',(.1,.12,-.98))
    if kind=='fold':
        turn(arm,'Spine',ax('z',12)); turn(arm,'Head',ax('z',-10))
        aim(arm,'RightArm',(-.45,-.35,-.82)); aim(arm,'RightForeArm',(.55,-.75,.35)); fingers(arm,'Right',GRIP)
        aim(arm,'LeftArm',(.5,.1,-.86)); aim(arm,'LeftForeArm',(-.1,-.5,-.86)); fingers(arm,'Left',FIST)
    if kind=='cross':    # arms crossed
        turn(arm,'Head',ax('x',-2))
        aim(arm,'RightArm',(-.62,-.38,-.68)); aim(arm,'RightForeArm',(.86,-.46,.10)); aim(arm,'RightHand',(.95,.05,.2)); fingers(arm,'Right',{k:v*.5 for k,v in GRIP.items()})
        aim(arm,'LeftArm',(.62,-.42,-.68)); aim(arm,'LeftForeArm',(-.84,-.58,.02)); aim(arm,'LeftHand',(-.95,-.1,.15)); fingers(arm,'Left',{k:v*.5 for k,v in GRIP.items()})
def roll(arm,deg):
    a=(wpos(arm,'RightHand')-wpos(arm,'RightForeArm')).normalized()
    for b in ('RightForeArm','RightHand'): turn(arm,b,Quaternion(a,math.radians(deg/2)))
def pinch(arm):
    a=wpos(arm,'RightHandThumb4'); b=wpos(arm,'RightHandIndex4'); return (a+b)/2
