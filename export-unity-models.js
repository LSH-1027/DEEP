import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';
import {makeArtifact} from './story-models.js';
import {artifacts,chapters} from './story-data.js';
const base=path.resolve(import.meta.dirname,'../StoryModels/UnityPackage/Assets');
const resources=path.join(base,'Resources/StoryArchive');
await fs.mkdir(path.join(resources,'Models'),{recursive:true});
const exporter=new OBJExporter(),materials=new Map();
for(const item of artifacts){
 const model=makeArtifact(item);
 model.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material;
  const name='mat_'+m.color.getHexString()+'_'+Math.round((m.metalness||0)*100);
  m.name=name;
  if(!materials.has(name)){
   const c=m.color.clone().convertLinearToSRGB();
   materials.set(name,'newmtl '+name+'\nKd '+[c.r,c.g,c.b].map(x=>x.toFixed(5)).join(' ')+'\nKs 0.15 0.15 0.15\nNs 32\n');
  }
 });
 model.updateMatrixWorld(true);
 const obj='mtllib ../StoryMaterials.mtl\n'+exporter.parse(model);
 await fs.writeFile(path.join(resources,'Models',String(item.id).padStart(3,'0')+'.obj'),obj);
 model.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
}
await fs.writeFile(path.join(resources,'StoryMaterials.mtl'),[...materials.values()].join('\n'));
await fs.writeFile(path.join(resources,'story.json'),JSON.stringify({chapters,artifacts},null,2));
await fs.copyFile(new URL('./story-voices.json',import.meta.url),path.join(resources,'voices.json'));
console.log('Unity OBJ assets:',artifacts.length);
