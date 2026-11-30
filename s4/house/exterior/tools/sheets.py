import ext, json, os, shutil
from PIL import Image, ImageDraw
def sheet(S, P, half, out, defaults):
    ids=[j['id'] for j in S['jobs']]; lab={j['id']:j['label'].lower() for j in S['jobs']}
    ims=[(f'1. Move-in day ({len(ids)} outside jobs)',ext.render(S,[],{})),('2. Half fixed: '+'; '.join(lab[h] for h in half),ext.render(S,half,dict(defaults))),('3. Fully fixed (defaults)',ext.render(S,ids,defaults))]+[(f'{i+4}. '+t,ext.render(S,ids,p)) for i,(t,p) in enumerate(P)]
    o=Image.new('RGB',(2*660+10,3*432+10),(20,20,24)); d=ImageDraw.Draw(o)
    for i,(t,im) in enumerate(ims):
        x=10+(i%2)*660; y=24+(i//2)*432; o.paste(im.resize((648,400)),(x,y)); d.text((x,y-16),t,fill=(255,255,255))
    o.save(out,quality=86)
OPTS=dict(colour=list(ext.PAINTS),path=list(ext.PATHS),door=['door_villa_white','door_red','door_timber','door_black'],fence=['rail','wire','picket','slat','brick','alu'],letterbox=['lb_classic','lb_rustic','lb_modern','lb_brick'],porch=['porch_wicker','porch_bench','porch_sofa','porch_deck'],lights=['lt_lantern','lt_brass','lt_festoon','lt_solar'],garden=['gd_cottage','gd_natives','gd_buxus','gd_succulent'],feature=['ft_flag','ft_sign','ft_bunting','ft_lamp'])
UNLOCK=dict(colour='ex_paint',door='ex_paint',lights='ex_paint',porch='ex_paint',garden='ex_garden',feature='ex_garden',path='ex_path',fence='ex_fence',letterbox='ex_fence')
def manifest(S, n, defaults, D='../s4a/s4/house/exterior'):
    M=dict(S); M['plates']={k:'plates/'+v for k,v in S['plates'].items() if k in ('rundown','bare')}
    for k, v in S['plates'].items():
        if k not in ('rundown', 'bare'): continue
        if v.endswith('.webp') and os.path.exists(v): shutil.copy(v, D+'/plates/'+v)
    M['options']=OPTS; M['paints']=ext.PAINTS; M['path_finishes']=ext.PATHS; M['unlock']={k:(S.get('garden_job','ex_lawn') if v=='ex_garden' else v) for k,v in UNLOCK.items()}; M['unlock']={k:v for k,v in M['unlock'].items() if v in [j['id'] for j in S['jobs']]}; M['career_ids']='v2c: job ids = Career wip/s4/house-repairs.md'; M['defaults']=defaults; M['mask_exclude']=S.get('exclude', ext.EXCL)
    json.dump(M,open(f'{D}/exterior_stage{n}.json','w'),indent=1)
D='../s4a/s4/house/exterior'
S1=ext.STAGE1; d1=dict(door='door_timber',fence='rail',letterbox='lb_rustic')
sheet(S1,[('Customised: duck egg, white door, succulents',dict(colour='duck_egg',door='door_villa_white',fence='wire',letterbox='lb_classic',porch='porch_deck',lights='lt_festoon',garden='gd_succulent',feature='ft_sign')),
 ('Customised: terracotta, slat fence, natives',dict(colour='terracotta',door='door_timber',fence='slat',letterbox='lb_rustic',porch='porch_bench',lights='lt_solar',garden='gd_natives',feature='ft_bunting',path='sandstone')),
 ('Customised: charcoal, black door, alu fence',dict(colour='charcoal',door='door_black',fence='alu',letterbox='lb_modern',porch='porch_wicker',lights='lt_lantern',garden='gd_buxus',feature='ft_lamp',path='charcoal'))],
 ['ex_roof','ex_fence','ex_lawn'],D+'/sheets/stage1-exterior.jpg',d1)
manifest(S1,1,d1)
S3=ext.STAGE3; d3=dict(colour='heritage_sage',door='door_villa_white',fence='picket',letterbox='lb_classic')
sheet(S3,[('Customised: sage, cottage garden, picket',dict(colour='heritage_sage',door='door_villa_white',fence='picket',letterbox='lb_classic',porch='porch_wicker',lights='lt_brass',garden='gd_cottage',feature='ft_bunting')),
 ('Customised: navy, red door, brick wall',dict(colour='navy',door='door_red',fence='brick',letterbox='lb_brick',path='brick',porch='porch_sofa',lights='lt_lantern',garden='gd_buxus',feature='ft_lamp')),
 ('Customised: cream, black door, natives',dict(colour='cream',door='door_black',fence='alu',letterbox='lb_modern',path='charcoal',porch='porch_deck',lights='lt_festoon',garden='gd_natives',feature='ft_flag'))],
 ['ex_rubbish','ex_lawn','ex_fence'],D+'/sheets/stage3-exterior.jpg',d3)
manifest(S3,3,d3)
S2=ext.STAGE2; d2=dict(door='door_villa_white',fence='picket',letterbox='lb_classic')
sheet(S2,[('Customised: sage, red door, slat fence',dict(colour='heritage_sage',door='door_red',fence='slat',letterbox='lb_modern',porch='porch_bench',lights='lt_festoon',garden='gd_natives',feature='ft_flag')),
 ('Customised: navy, timber door, brick wall',dict(colour='navy',door='door_timber',fence='brick',letterbox='lb_brick',path='brick',porch='porch_sofa',lights='lt_lantern',garden='gd_buxus',feature='ft_lamp')),
 ('Customised: cream, black door, alu fence',dict(colour='cream',door='door_black',fence='alu',letterbox='lb_modern',path='charcoal',porch='porch_deck',lights='lt_solar',garden='gd_succulent',feature='ft_sign'))],
 ['ex_rubbish','ex_fence'],D+'/sheets/stage2-exterior.jpg',d2)
manifest(S2,2,d2)
S4=ext.STAGE4; d4=dict(door='door_timber',fence='picket',letterbox='lb_classic')
sheet(S4,[('Customised: charcoal, black door, alu fence',dict(colour='charcoal',door='door_black',fence='alu',letterbox='lb_modern',path='charcoal',porch='porch_sofa',lights='lt_brass',garden='gd_buxus',feature='ft_lamp')),
 ('Customised: terracotta, timber door, slat fence',dict(colour='terracotta',door='door_timber',fence='slat',letterbox='lb_rustic',path='sandstone',porch='porch_bench',lights='lt_festoon',garden='gd_natives',feature='ft_bunting')),
 ('Customised: duck egg, white door, picket',dict(colour='duck_egg',door='door_villa_white',fence='picket',letterbox='lb_classic',porch='porch_wicker',lights='lt_lantern',garden='gd_cottage',feature='ft_flag'))],
 ['ex_lawn','ex_fence'],D+'/sheets/stage4-exterior.jpg',d4)
manifest(S4,4,d4)
print('ok')
