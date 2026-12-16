import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from '../server.js';
import {benchmark} from '../services/benchmark.js';

for(const k of ['ALLOWED_ORIGIN','FRONT_PUBLIC','VERCEL','VERCEL_ENV','API_TOKEN','DATABASE_URL','GEMINI_API_KEY','NODE_ENV']) delete process.env[k];
let server,url;
const get=path=>fetch(url+'/api/'+path,{headers:{Origin:'http://localhost:5173'}});
const post=body=>fetch(url+'/api/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
before(async()=>{server=await startServer(0);url='http://127.0.0.1:'+server.address().port;});
after(()=>server.close());

test('El informe lista cada caso con rmse_normalized',()=>{
  const report=benchmark();
  assert.equal(report.cases.length,report.case_count);
  for(const c of report.cases){
    assert.ok(c.sample_id&&c.modality&&c.mask_type);
    assert.ok(c.metrics.rmse_normalized>=0&&c.metrics.rmse_normalized<=1);
  }
});

test('GET /api/cases ordena de peor a mejor y reproduce las cifras del benchmark',async()=>{
  const worst=await (await get('cases?order=worst&limit=3')).json();
  assert.equal(worst.cases.length,3);
  assert.deepEqual(worst.cases.map(c=>c.rank),[1,2,3]);
  const errors=worst.cases.map(c=>c.metrics.rmse_normalized);
  assert.deepEqual(errors,[...errors].sort((a,b)=>b-a));
  const best=await (await get('cases?order=best&limit=1')).json();
  assert.ok(best.cases[0].metrics.rmse_normalized<=errors[2]);
  const row=benchmark().cases.find(c=>c.sample_id===worst.cases[0].sample_id&&c.mask_type===worst.cases[0].mask_type);
  assert.ok(Math.abs(row.metrics.rmse_normalized-errors[0])<1e-9);
  assert.ok(worst.cases[0].mean_image&&worst.cases[0].std_image&&worst.cases[0].abs_error_image);
});

test('GET /api/cases filtra por modalidad y máscara y valida los parámetros',async()=>{
  const r=await (await get('cases?modality=kpfm&mask_type=early_stop&limit=2')).json();
  assert.ok(r.cases.every(c=>c.modality==='kpfm'&&c.mask_type==='early_stop'));
  assert.equal(r.total,2);
  for(const q of ['order=x','limit=0','limit=7','limit=abc','modality=otra','mask_type=otra']){
    const res=await get('cases?'+q);assert.equal(res.status,400,q);
  }
});

test('format=both devuelve los PNG y las matrices con las mismas escalas',async()=>{
  const sample_id=benchmark().cases[0].sample_id;
  const base={sample_id,mask_type:'random_lines',mask_params:{percentage:20,seed:42}};
  const both=await (await post({...base,format:'both'})).json();
  const matrix=await (await post({...base,format:'matrix'})).json();
  assert.equal(both.format,'both');assert.equal(both.mime_type,'image/png');
  assert.equal(typeof both.mean_image,'string');
  for(const name of ['masked_image','mean_image','std_image','mask_image','abs_error_image']) {
    assert.deepEqual(both.matrices[name],matrix[name],name);
    assert.deepEqual(both.scales[name],matrix.scales[name],name);
  }
  assert.equal((await post({...base,format:'otro'})).status,400);
});

test('Subir una imagen con modality la devuelve en la respuesta',async()=>{
  const reference=Array.from({length:256},(_,y)=>Array.from({length:256},(_,x)=>Math.sin(x/9)+Math.cos(y/13)));
  const r=await (await post({image:reference,modality:'kpfm',mask_type:'small_holes',mask_params:{percentage:10,seed:1}})).json();
  assert.equal(r.modality,'kpfm');assert.equal(r.sample_id,null);
  assert.equal((await post({image:reference,modality:'xx'})).status,400);
});

test('La desviación está calibrada: cobertura global a 2σ cerca del 95 % y sin subestimar los huecos grandes',async()=>{
  const {sample_id}=benchmark().cases[0];
  const r=await (await post({sample_id,mask_type:'large_region',mask_params:{percentage:20,seed:42}})).json();
  assert.equal(r.calibrated,true);
  assert.equal(r.calibration.method,'geometry-holdout');
  assert.ok(r.calibration.samples>=400&&r.calibration.factor>=0.5&&r.calibration.factor<=6);
  const report=benchmark();
  assert.ok(report.metrics.coverage_2sigma>0.92&&report.metrics.coverage_2sigma<0.98,String(report.metrics.coverage_2sigma));
  for(const g of report.groups) assert.ok(g.metrics.coverage_2sigma>0.8,g.modality+' '+g.mask_type);
});

test('GET /api/benchmark incluye los resultados oficiales de las 122 imágenes',async()=>{
  const data=await (await get('benchmark')).json();
  assert.equal(data.official.image_count,122);
  assert.equal(data.official.final_method,'structured');
  for(const label of ['raw','calibrated','structured']){
    const m=data.official.methods[label];
    assert.equal(Object.keys(m.datasets).length,5);
    for(const k of data.official.metrics) assert.ok(Number.isFinite(m.overall[k]),label+' '+k);
  }
  // El método final debe mejorar al de partida en error y CRPS.
  assert.ok(data.official.methods.structured.overall.nrmse<data.official.methods.calibrated.overall.nrmse);
  assert.ok(data.official.methods.structured.overall.crps<data.official.methods.raw.overall.crps);
});
