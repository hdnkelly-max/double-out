import bpy, os
print('bpy', bpy.app.version_string)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.render.resolution_x=200; sc.render.resolution_y=200
sc.render.filepath=os.path.join(os.environ['OUT'],'smoke.png'); bpy.ops.render.render(write_still=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(os.environ['SITE'],'assets/chars/hayden.glb')); print([o.name for o in bpy.data.objects][:8])
