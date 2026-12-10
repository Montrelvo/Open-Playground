import {Engine,Scene,Vector3,Color3,HemisphericLight,ArcRotateCamera,MeshBuilder,StandardMaterial,TransformNode,SceneLoader} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {presets,validateModule,move,attack,validateExperience} from './runtime.js';
const $=id=>document.getElementById(id), status=t=>$('status').textContent=t;
const engine=new Engine($('view'),false,{preserveDrawingBuffer:false,stencil:false});engine.setHardwareScalingLevel(2);
const scene=new Scene(engine), camera=new ArcRotateCamera('camera',-Math.PI/2,Math.PI/3,15,Vector3.Zero(),scene);camera.attachControl($('view'),true);
new HemisphericLight('light',new Vector3(0,1,0),scene);
const mat=(name,r,g,b)=>{let m=new StandardMaterial(name,scene);m.diffuseColor=new Color3(r,g,b);return m};
MeshBuilder.CreateGround('ground',{width:40,height:40},scene).material=mat('grass',.25,.44,.31);
const player=new TransformNode('player',scene),avatar=MeshBuilder.CreateCapsule('avatar',{height:1.8,radius:.35},scene);avatar.parent=player;avatar.position.y=.9;avatar.material=mat('blue',.22,.55,.9);
const target=MeshBuilder.CreateBox('target',{size:1.5},scene);target.position.set(5,.75,0);target.material=mat('red',.8,.24,.2);
let mod=validateModule(presets.melee), state={hp:100,readyAt:0},modelBytes=null,container=null,busy=false;
const limit=20*1024*1024;
function checkGLB(bytes){
 if(bytes.length<20||bytes.length>limit)throw Error('GLB size invalid');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a||20+v.getUint32(12,true)>bytes.length)throw Error('Invalid GLB header');
 const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+v.getUint32(12,true))).trim());
 if([...(doc.buffers||[]),...(doc.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('External GLB resources are not supported');
}
async function loadModel(bytes){
 if(!bytes){container?.dispose();container=null;modelBytes=null;avatar.setEnabled(true);return;}
 checkGLB(bytes);
 const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
 let next;try{next=await SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');next.addAllToScene();for(const n of next.rootNodes)n.parent=player;}catch(e){next?.dispose();throw e}finally{URL.revokeObjectURL(url)}
 container?.dispose();container=next;modelBytes=bytes;avatar.setEnabled(false);
}
const keys=new Set(), movement=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
function strike(){state=attack(state,mod,performance.now(),Math.hypot(player.position.x-5,player.position.z));}
window.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(movement.includes(k)||k===' '){e.preventDefault();keys.add(k);if(k===' '&&!e.repeat)strike();}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
$('attack').onclick=strike;$('reset').onclick=()=>state={hp:100,readyAt:0};
$('quality').onchange=()=>engine.setHardwareScalingLevel(Number($('quality').value));
function showModule(){$('module').value=JSON.stringify(mod,null,2)}
showModule();$('preset').onchange=()=>{$('module').value=JSON.stringify(presets[$('preset').value],null,2)};
$('apply').onclick=()=>{try{mod=validateModule(JSON.parse($('module').value));showModule();status('Applied '+mod.id)}catch(e){status(e.message)}};
async function exclusive(fn){if(busy){status('An import is already running');return}busy=true;try{await fn()}catch(e){status(e.message)}finally{busy=false}}
$('model').onchange=()=>exclusive(async()=>{const f=$('model').files[0];if(!f)return;if(f.size>limit)throw Error('GLB too large');await loadModel(new Uint8Array(await f.arrayBuffer()));status('Character imported')});
$('export').onclick=()=>{if(busy)return;const data={version:1,module:mod,position:{x:player.position.x,z:player.position.z},hp:state.hp};const entries={'experience.json':strToU8(JSON.stringify(data,null,2))};if(modelBytes)entries['character.glb']=modelBytes;const url=URL.createObjectURL(new Blob([zipSync(entries,{level:0})],{type:'application/zip'}));const a=document.createElement('a');a.href=url;a.download='open-playground.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Experience exported')};
$('import').onchange=()=>exclusive(async()=>{const f=$('import').files[0];if(!f)return;if(f.size>limit+65536)throw Error('ZIP too large');const entries=unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:entry=>{if(!['experience.json','character.glb'].includes(entry.name)||entry.originalSize>(entry.name==='experience.json'?65536:limit))throw Error('Unsupported ZIP entry or size');return true;}});if(!entries['experience.json'])throw Error('Missing experience.json');const data=validateExperience(JSON.parse(strFromU8(entries['experience.json'])));await loadModel(entries['character.glb']||null);mod=data.module;player.position.set(data.position.x,0,data.position.z);state={hp:data.hp,readyAt:0};showModule();status('Experience restored')});
const held=(...k)=>Number(k.some(x=>keys.has(x)));
engine.runRenderLoop(()=>{const p=move(player.position,held('d','arrowright')-held('a','arrowleft'),held('w','arrowup')-held('s','arrowdown'),engine.getDeltaTime()/1000,mod.speed);player.position.set(p.x,0,p.z);camera.setTarget(player.position);target.setEnabled(state.hp>0);$('hud').textContent=mod.id+' | Target HP: '+state.hp+' | Distance: '+Math.hypot(p.x-5,p.z).toFixed(1);scene.render()});window.addEventListener('resize',()=>engine.resize());
