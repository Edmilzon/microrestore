// MicroRestore, fusión de main con 4637e87. Ejecutar desde la raíz del proyecto.
// No hay conexiones de red, commit ni push. Solo se incorporan los archivos del manifiesto.
// Antes de escribir se contrasta el estado de Git y se conservan copias en el directorio de Git.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const root = process.cwd()
const git = (...args) => execFileSync('git',args,{cwd:root,windowsHide:true,encoding:'utf8',
  maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']}).replaceAll('\r\n','\n').trimEnd()
const verify = (condition, reason) => { if(!condition) throw Error(reason) }
const digest = (data) => createHash('sha256').update(data).digest('hex')
const tree = (arg) => new Map(git('ls-tree','-r',arg).split('\n').filter(Boolean).map(line=>{
  const [meta,file] = line.split('\t')
  return [file,meta.split(' ')[2]]
}))
const fileDigest = (p,data) => {
  if(data==null) return null
  if(/\.(npy|png|pdf)$/i.test(p)) return digest(data)
  return digest(data.toString('utf8').replaceAll('\r\n','\n')
    .replace(/^(<<<<<<<|>>>>>>>) .*$/gm,'$1'))
}
const fileAt = (base,rel) => {
  verify(/^(?:AGENTS\.md|README\.md|RESULTADOS_OFICIALES\.md|(?:frontend|backend)\/[A-Za-z0-9._\/-]+)$/.test(rel)
    && !rel.split('/').some(x=>!x||x==='.'||x==='..'||x==='.git'||x.startsWith('.env')||x==='node_modules'), 'Ruta no permitida: '+rel)
  let current=base
  for(const part of rel.split('/')) {
    current=path.join(current,part)
    const st = fs.lstatSync(current,{throwIfNoEntry:false})
    if(st) verify(!st.isSymbolicLink() && (st.isDirectory()||st.isFile()),'Ruta enlazada o especial: '+rel)
  }
  return current
}
const load = p => fs.existsSync(p) ? fs.readFileSync(p) : null
const save = (file,bytes) => {
  fs.mkdirSync(path.dirname(file), {recursive:true})
  fs.writeFileSync(file,bytes)
}
let saved = ''
function run() {
  const plan = JSON.parse(fs.readFileSync(path.join(__dirname,'plan.json'),'utf8'))
  const remote='4637e87d323b45e499c006b20089d56a839cb57b'
  verify(git('rev-parse','--show-prefix')==='', 'Ejecuta desde la raíz de microrestore.')
  verify(git('branch','--show-current')==='main','La rama actual debe ser main.')
  const head = git('rev-parse','HEAD')
  const gitdir = git('rev-parse','--absolute-git-dir')
  const mh = load(path.join(gitdir,'MERGE_HEAD'))
  verify(mh && mh.toString().trim()===remote,'No se encontró la fusión pendiente de 4637e87. No inicies otra fusión con este archivo.')
  verify(!fs.existsSync(path.join(gitdir,'index.lock')), 'Git está ocupado. Espera a que termine la otra operación.')
  const unmerged=git('ls-files','-u')
  verify(unmerged===plan.u,'Los conflictos actuales no coinciden con los 10 que fueron revisados. Ejecuta git status --short y comparte la salida.')
  const ours=tree('HEAD')
  const staged=new Map(git('ls-files','--stage').split('\n').filter(Boolean).map(s=>{
    const [meta,p]=s.split('\t')
    return [p,meta.split(' ')[1]]
  }))
  const auto = fs.existsSync(path.join(gitdir,'AUTO_MERGE')) ? tree('AUTO_MERGE') : new Map()
  const todo=[]
  const problems=[]
  for(const item of plan.files) {
    const p=item.path, file=fileAt(root,p)
    const old=load(file)
    const current=fileDigest(p,old)
    const target=item.after===null ? null : load(fileAt(path.join(__dirname,'cambios'),p))
    verify((target===null?null:digest(target))===item.after,'El paquete está incompleto o ha cambiado: '+p)
    if(!item.conflict && current===item.after && (staged.get(p)||null)===item.outBlob) continue
    if(!item.before.includes(current) && current!==item.after){
      if(!(item.conflict && auto.has(p) && old && git('hash-object','--path='+p,'--',p)===auto.get(p))) {
        problems.push(p+' (edición local diferente)');continue
      }
    }
    if(!item.conflict && !item.allowed.includes(staged.get(p)||null)) {
      problems.push(p+' (versión preparada diferente)');continue
    }
    if(!item.conflict && !item.allowed.includes(ours.get(p)||null)){
      problems.push(p+' (versión local diferente)');continue
    }
    if(!old && !target && !staged.has(p)) continue
    todo.push({p,file,old,target})
  }
  verify(!problems.length,'Se conservó tu trabajo. Hay archivos diferentes a los revisados:\n'+problems.slice(0,15).join('\n'))
  verify(git('rev-parse','HEAD')===head && git('ls-files','-u')===unmerged,'Git cambió durante la revisión.')
  saved=fs.mkdtempSync(path.join(gitdir,'respaldo-microrestore-'))
  for(const {p,old} of todo) if(old) save(path.join(saved,'archivos',p),old)
  for(const n of ['index','MERGE_HEAD','MERGE_MSG','ORIG_HEAD']) {
    const src=path.join(gitdir,n)
    if(fs.existsSync(src)) fs.copyFileSync(src,path.join(saved,n))
  }
  save(path.join(saved,'registro.json'),JSON.stringify({head,remote,files:todo.map(({p,old})=>[p,old!==null])},null,2))
  console.log('Respaldo local:',saved)
  const paths=todo.map(row=>row.p)
  // Si se interrumpe la escritura antes de preparar los cambios, restaura los archivos previos.
  const touched=[]
  try {
    for(const row of todo){
      const {p,file,old,target}=row
      const check=load(file)
      verify(old ? check && old.equals(check) : !check,'Cambió durante la revisión: '+p)
      touched.push(row)
      if(target===null){if(old)fs.unlinkSync(file)}
      else save(file,target)
    }
    const list=Buffer.from(paths.join('\0')+'\0')
    execFileSync('git',['--literal-pathspecs','add','-A','--pathspec-from-file=-','--pathspec-file-nul'],
        {cwd:root,input:list,windowsHide:true,stdio:['pipe','pipe','pipe']})
  } catch(e){
    for(const {file,old} of touched.reverse()) {
      if(old)save(file,old)
      else if(fs.existsSync(file))fs.unlinkSync(file)
    }
    throw e
  }
  verify(!git('ls-files','-u'),'Quedan conflictos pendientes. Revisa git status.')
  verify(git('rev-parse','HEAD')===head && git('rev-parse','MERGE_HEAD')===remote,'La fusión cambió de estado.')
  console.log('LISTO: 0 conflictos. Revisa git status. La fusión espera tu commit y tu push.')
}
try { run() } catch(e) {
  console.error('DETENIDO:', e.stderr?.toString().trim()||e.message)
  console.error(saved ? 'Revisa el respaldo en '+saved : 'No se modificó el proyecto.')
  process.exitCode=1
}
