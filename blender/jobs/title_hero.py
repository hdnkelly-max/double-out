# hero figure studies: usage title_hero.py <who> <pose> [w h samples]
import sys; sys.path.insert(0,'jobs'); sys.path.insert(0,__file__.rsplit('/',1)[0])
from title_lib import *
def pose(arm,kind):
    if kind=='aim':      # sizing up the shot: dart by the cheek, eyes on you
        turn(arm,'Spine',ax('z',14)); turn(arm,'Spine2',ax('z',8)); turn(arm,'Neck',ax('z',-10)); turn(arm,'Head',ax('z',-8)); turn(arm,'Head',ax('x',4))
        aim(arm,'RightArm',(-.74,-.62,-.12)); aim(arm,'RightForeArm',(.06,-.5,.86)); aim(arm,'RightHand',(.0,-.55,.82)); roll(arm,-50); fingers(arm,'Right',GRIP)
        aim(arm,'LeftArm',(.46,.12,-.88)); aim(arm,'LeftForeArm',(.10,-.52,-.85)); fingers(arm,'Left',FIST)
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
    if kind=='stand':    # arms by his sides, fists closed, chest out
        turn(arm,'Spine',ax('z',10)); turn(arm,'Head',ax('z',-6)); aim(arm,'RightArm',(-.50,.06,-.86)); aim(arm,'RightForeArm',(-.16,-.40,-.90)); fingers(arm,'Right',FIST); aim(arm,'LeftArm',(.50,.10,-.86)); aim(arm,'LeftForeArm',(.14,-.42,-.90)); fingers(arm,'Left',FIST)
    if kind=='hips':     # hands on hips
        turn(arm,'Spine',ax('z',-8)); turn(arm,'Head',ax('z',6)); aim(arm,'RightArm',(-.80,.22,-.56)); aim(arm,'RightForeArm',(.50,-.52,-.70)); fingers(arm,'Right',FIST); aim(arm,'LeftArm',(.80,.22,-.56)); aim(arm,'LeftForeArm',(-.50,-.52,-.70)); fingers(arm,'Left',FIST)
    if kind=='show':     # a fist of darts at his chest
        turn(arm,'Spine',ax('z',-6)); turn(arm,'Head',ax('z',4)); aim(arm,'LeftArm',(.52,-.22,-.82)); aim(arm,'LeftForeArm',(-.10,-.72,.68)); aim(arm,'LeftHand',(-.05,-.35,.93)); fingers(arm,'Left',FIST); aim(arm,'RightArm',(-.46,.10,-.88)); aim(arm,'RightForeArm',(-.10,-.44,-.89)); fingers(arm,'Right',FIST)
def roll(arm,deg):
    a=(wpos(arm,'RightHand')-wpos(arm,'RightForeArm')).normalized()
    for b in ('RightForeArm','RightHand'): turn(arm,b,Quaternion(a,math.radians(deg/2)))
def pinch(arm):
    a=wpos(arm,'RightHandThumb4'); b=wpos(arm,'RightHandIndex4'); return (a+b)/2
