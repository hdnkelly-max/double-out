#!/usr/bin/env python3
# usage: python3 tools/audio/beats.py <dir with assets/voice>   (behind the BEAT table in tc/look/40audio_wire.js)
# where the first beat falls and whether the grid holds, per track (onset envelope against the known tempo)
import os, sys, subprocess
import numpy as np


def load(f, sr=48000, ch=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ar', str(sr), '-ac', str(ch), '-f', 'f32le', '-'], capture_output=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, ch)


R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../s3/music/');A=sys.argv[1].rstrip('/')+'/'
T={'pub':96,'club':104,'opens':128,'dpnz':122,'tt':112,'palace':128,'walkon/arena':128,'walkon/sing':110,'walkon/rock':140,'walkon/beats':124,'walkon/good':116,'walkon/kiwi':100}
sr=22050;hop=110
def env(x):
    S=np.log1p(30*np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x,(0,1024)),1024)[::hop]*np.hanning(1024),axis=1)));d=np.maximum(0,np.diff(S,axis=0)).sum(1);return (d-d.mean())/d.std()
def fit(e,bpm,t0=0,t1=None):
    fr=sr/hop;n=len(e);t1=t1 or n/fr;p=60/bpm;best=(-9,0)
    for k in range(int(p*200)):
        o=t0+k/200;ix=((np.arange(o,t1-.05,p))*fr).astype(int);ix=ix[ix<n];v=np.mean([e[ix+j].mean() if (ix+j<n).all() else 0 for j in (0,1)])
        if v>best[0]:best=(v,o-t0)
    return best
for k,b in T.items():
    x=load(R+k+'.mp3',sr)[:,0];e=env(x);L=len(x)/sr;off=512/sr
    a=fit(e,b);h1=fit(e,b,0,min(L/2,40));p=60/b;h2=fit(e,b,p*int(max(0,L-40)/p),L);print(k,b,'offset %.3f score %.2f'%(a[1]+off,a[0]),'first %.3f last %.3f'%(h1[1]+off,h2[1]+off),'len',round(L,1))
for k in ['walk_energy','walk_lee','walk_lounge']:
    x=load(A+k+'.mp3',sr)[:,0];e=env(x);r=sorted([(fit(e,b)[0],b) for b in np.arange(70,180,.5)])[-4:];print(k,[(round(s,2),b) for s,b in r],fit(e,r[-1][1])[1]+512/sr,round(len(x)/sr,2))
