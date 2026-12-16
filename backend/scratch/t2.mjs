import {loadOfficialSample} from '../services/official.js';
import {nearest,linear,biharmonic} from '../validation/baselines.js';
import {generateMask} from '../algorithms/masks.js';
const s=await loadOfficialSample('afm_height_0003');
const hid=generateMask('random_lines',0.08,7);const comb=Uint8Array.from(s.mask,(m,i)=>m|hid[i]);
const held=[];for(let i=0;i<65536;i++)if(hid[i]&&!s.mask[i])held.push(i);
const inp=s.pixels.map((v,i)=>comb[i]?NaN:v);
for(const [n,f] of Object.entries({nearest,linear,biharmonic})){const t=Date.now();const r=f(inp,comb);let se=0;for(const i of held)se+=(r.mean[i]-s.pixels[i])**2;console.log(n,Math.sqrt(se/held.length).toExponential(3),Date.now()-t,'ms');}
