import {loadOfficialSample,officialCatalog} from '../services/official.js';
import {reconstructStructured} from '../algorithms/structure.js';
const cat=officialCatalog();
const per={};
for(const l of Object.values(cat.samples)) for(const s of l){(per[s.mask_kind]??=[]).push(s.missing_fraction)}
for(const [k,v] of Object.entries(per)) console.log(k,v.length,(v.reduce((a,b)=>a+b)/v.length).toFixed(3),Math.min(...v).toFixed(3),Math.max(...v).toFixed(3));
const s=await loadOfficialSample('stem_0002');
console.log(Object.keys(s),s.info.mask_kind,s.missing,s.pixels.constructor.name,Number.isNaN(s.pixels[s.mask.indexOf(1)]));
let t=Date.now();const r=reconstructStructured(s.pixels.map((v,i)=>s.mask[i]?NaN:v),s.mask);console.log('structured ms',Date.now()-t,r.strategy);
