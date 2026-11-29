#!/bin/bash
# dobare.sh <stage> <assetA> <assetB> [thr]
A=../artifact-files/96cbaf7b-f976-412a-bbaa-03ded25f8d77
CURA=1560,20 CURB=1560,20 python3 key.py stitch $A/$2.jpg $A/$3.jpg 1045 bare_$1_raw.png >/dev/null && python3 align.py ../c108/gen/home_int_$1_full.png bare_$1_raw.png bare_$1_al.png && python3 bare.py ../c108/gen/home_int_$1_full.png bare_$1_al.png $1 ${4:-38}
