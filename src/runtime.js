export const presets = Object.freeze({
 melee:Object.freeze({version:1,id:'melee',damage:10,range:2.5,cooldownMs:450,speed:4}),
 ranged:Object.freeze({version:1,id:'ranged',damage:5,range:12,cooldownMs:250,speed:4})
});
const bounds={damage:[1,100],range:[0.5,20],cooldownMs:[100,5000],speed:[1,10]};
export function validateModule(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||x.version!==1||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,48}$/.test(x.id))throw Error('Invalid module identity/version');
 if(Object.keys(x).some(k=>!['version','id',...Object.keys(bounds)].includes(k)))throw Error('Unknown module property');
 const out={version:1,id:x.id};for(const [k,[lo,hi]] of Object.entries(bounds)){if(!Number.isFinite(x[k])||x[k]<lo||x[k]>hi)throw Error('Invalid '+k);out[k]=x[k];}return out;
}
export function move(pos,x,z,dt,speed){
 if(![pos.x,pos.z,x,z,dt,speed].every(Number.isFinite))throw Error('Invalid movement');
 const scale=Math.max(1,Math.hypot(x,z)),d=Math.max(0,Math.min(dt,.05))*speed;
 const clamp=n=>Math.max(-18,Math.min(18,n));
 return {x:clamp(pos.x+x/scale*d),z:clamp(pos.z+z/scale*d)};
}
export function attack(state,mod,now,distance){
 if(state.hp<=0||distance>mod.range||now<state.readyAt)return state;
 return {...state,hp:Math.max(0,state.hp-mod.damage),readyAt:now+mod.cooldownMs};
}
export function validateExperience(x){
 if(!x||x.version!==1||!x.position||![x.position.x,x.position.z,x.hp].every(Number.isFinite)||Math.abs(x.position.x)>18||Math.abs(x.position.z)>18||x.hp<0||x.hp>100)throw Error('Invalid experience');
 return {version:1,module:validateModule(x.module),position:{x:x.position.x,z:x.position.z},hp:x.hp};
}
