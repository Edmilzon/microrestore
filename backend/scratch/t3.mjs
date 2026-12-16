import {loadOfficialSample} from '../services/official.js';
import {makeTask} from '../validation/protocol.js';
const s=await loadOfficialSample('afm_height_0000');
console.log(s.info.mask_kind,s.missing);
const t=makeTask(s,'scan_lines');
console.log(t&&[t.held.length,t.combined.reduce((a,b)=>a+b,0)]);
import {reconstructCalibrated} from '../algorithms/inpainting.js';
import {reconstructStructured} from '../algorithms/structure.js';
const inp=Float64Array.from(s.pixels,(v,i)=>t.combined[i]?NaN:v);
for(const [n,f] of [['local',reconstructCalibrated],['structured',reconstructStructured]]){try{f(inp,t.combined);console.log(n,'ok')}catch(e){console.log(n,e.stack.split('\n').slice(0,4).join('|'))}}
