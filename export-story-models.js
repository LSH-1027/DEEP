import fs from 'node:fs/promises';
import path from 'node:path';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { makeArtifact } from './story-models.js';
import { artifacts } from './story-data.js';
globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}
  readAsDataURL(blob){blob.arrayBuffer().then(result=>{this.result='data:'+blob.type+';base64,'+Buffer.from(result).toString('base64');this.onloadend?.();});}
};
const dest=path.resolve(import.meta.dirname,'../StoryModels');
await fs.mkdir(dest,{recursive:true});
const exporter=new GLTFExporter();
for(const item of artifacts){
  const object=makeArtifact(item);
  const data=await exporter.parseAsync(object,{binary:true,onlyVisible:true});
  await fs.writeFile(path.join(dest,String(item.id).padStart(3,'0')+'.glb'),Buffer.from(data));
}
await fs.writeFile(path.join(dest,'manifest.json'),JSON.stringify(artifacts,null,2));
console.log('Exported',artifacts.length,'GLB models to',dest);
