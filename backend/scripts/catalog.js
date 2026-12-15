/**
 * Prepara un catálogo público para el frontend. Sin argumento utiliza superficies
 * sintéticas. Con un directorio, solo incorpora las referencias de sus modalidades.
 * El índice conserva miniaturas. Las mediciones completas se guardan en NPY.
 */
import { createHash } from 'node:crypto'
import { mkdir, readdir, stat, readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { resolve, join, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { MODALITIES } from '../services/catalog.js'
import { decodeImage, renderPng, toNpy } from '../utils/imageConverter.js'

const OUT = fileURLToPath(new URL('../data-public/', import.meta.url))
const LIMIT = 180 // 180 matrices float64 ocupan 94,4 MB. El índice tiene un límite adicional.
const labels = {
  afm_height: ['Islas de crecimiento', 'Granos facetados'],
  pfm_amplitude: ['Franjas de dominio', 'Dominios ramificados'],
  topography: ['Terrazas onduladas', 'Colinas escalonadas'],
  kpfm: ['Potencial superficial', 'Contactos interdigitados'],
  haadf_stem: ['Red hexagonal', 'Columnas alternadas']
}

// Estos patrones en unidades arbitrarias ilustran texturas, sin simular un instrumento.
function surface(modality, variant) {
  const { sin, cos, exp, tanh, sqrt, PI, floor, abs } = Math
  let seed = 127 + 61 * MODALITIES.indexOf(modality) + variant
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
  const sites = Array.from({ length: variant ? 122 : 58 }, () => ({
    x: 296 * random() - 20, y: 296 * random() - 20, height: 0.45 + random() * 0.55,
    width: 6 + 10 * random()
  }))
  function value(x, y) {
    const u = x + 1.8 * sin(y / 13) + 0.85 * cos(x / 6 - y / 9)
    const v = y + 1.3 * sin(x / 8) + 1.2 * sin((x + y) / 14)
    if (modality === 'afm_height') {
      let peak = 0, first = Infinity, second = Infinity, tone = 0
      for (const site of sites) {
        const d = (u - site.x) ** 2 + (v - site.y) ** 2
        if (!variant) peak = Math.max(peak, site.height * exp(-0.5 * d / site.width ** 2))
        else if (d < first) { second = first; first = d; tone = site.height }
        else if (d < second) second = d
      }
      if (!variant) return peak + 0.035 * sin(v / 17 + u / 22)
      return tone * (0.7 + 0.3 * exp(-first / 180)) * (0.5 + 0.5 * tanh((sqrt(second) - sqrt(first)) / 3.5))
    }
    if (modality === 'pfm_amplitude') {
      const field = variant
        ? cos(u / 8) + 0.85 * sin(v / 9) + 0.5 * sin((v + u) / 12) + 0.78 * cos((u - v) / 13)
        : sin(u / 5.8 + v / 15 + 0.85 * sin(v / 20) + 1.1 * cos((u - v) / 27))
      return abs(tanh(field * 3.3)) * (0.8 + 0.13 * tanh(field * 4) + 0.07 * sin(v / 19 + u / 22))
    }
    if (modality === 'topography') {
      const altitude = variant
        ? 7 * exp(-((u - 75) ** 2 + (v - 110) ** 2) / 5500) +
          5 * exp(-((u - 202) ** 2 + (v - 182) ** 2) / 6800) + 0.55 * sin(u / 23 + v / 30)
        : (u + 0.28 * v) / 35 + 0.54 * sin(v / 29) + 0.35 * cos((u + v) / 18)
      return (floor(altitude) + 1.12 * exp(-80 * (altitude - Math.round(altitude)) ** 2)) / 9
    }
    if (modality === 'kpfm') {
      const potential = sin(u / 26) * cos(v / 38) + 0.64 * sin((u + v) / 30) + 0.37 * cos((u - v) / 13)
      if (!variant) return 0.38 * tanh(potential * 2.1) + 0.12 * sin(v / 70 - u / 46)
      const finger = sin(2 * PI * (u + 0.15 * v) / 74)
      const contact = tanh(finger * 3) * 0.32 * (1 + tanh((83 + Math.sign(finger) * (128 - v)) / 7))
      return contact + 0.16 * potential
    }
    const a = (x + 0.8 * sin(y / 37) + 0.12 * y) * 2 * PI / (variant ? 17 : 15)
    const b = (y - 0.12 * x + 0.5 * cos(x / 40)) * 2 * PI / (variant ? 17 : 15)
    if (!variant) return exp(0.98 * (cos(a) + 2 * cos(a / 2) * cos(b * sqrt(3) / 2) - 3))
    return exp(2.2 * (cos(a) + cos(b) - 2)) + 0.53 * exp(2.9 * (-cos(a) - cos(b) - 2))
  }
  const pixels = new Float64Array(256 * 256)
  let lo = Infinity, hi = -Infinity
  for (let i = 0; i < pixels.length; i++) {
    const noise = 0.033 * (random() + random() + random() - 1.5)
    const p = value(i % 256, i >> 8) + noise
    pixels[i] = p
    lo = Math.min(lo, p)
    hi = Math.max(hi, p)
  }
  return pixels.map(v => (v - lo) / (hi - lo))
}

async function* sources(input) {
  const folders = input ? await readdir(input, { withFileTypes: true }) : []
  for (const modality of MODALITIES) {
    const slug = modality.replaceAll('_', '-')
    if (!input) {
      for (const [i, name] of labels[modality].entries()) {
        yield { id: slug + '-0' + (i + 1), name, modality, pixels: surface(modality, i) }
      }
      continue
    }
    if (!folders.some(entry => entry.isDirectory() && entry.name === modality)) continue
    const dir = join(input, modality)
    const files = (await readdir(dir, { withFileTypes: true })).filter(f => f.isFile() &&
      !f.name.startsWith('.') && /\.(png|tiff?|npy)$/i.test(f.name)).map(f => f.name).sort()
    for (const file of files) {
      const path = join(dir, file)
      if ((await stat(path)).size > 4 * 1024 * 1024) throw Error(file + ' supera 4 MiB.')
      const bytes = await readFile(path)
      const pixels = await decodeImage(bytes).catch(error => { throw Error(file + ' · ' + error.message) })
      if (!pixels.every(value => Number.isFinite(value) && Math.abs(value) <= 1e60)) {
        throw Error(file + ' debe ser una referencia completa y finita, con magnitudes de hasta 1e60.')
      }
      const digest = createHash('sha256').update(file).update(bytes).digest('hex').slice(0, 16)
      const id = slug + '-' + digest
      const name = basename(file, extname(file)).replace(/[<>\p{C}]/gu, '').trim().slice(0, 100) || id
      yield { id, name, modality, pixels }
    }
  }
}

// Se puede validar una colección sin reemplazar el índice ya publicado.
export async function buildCatalog(input = null) {
  const synthetic = !input
  const samples = Object.fromEntries(MODALITIES.map(key => [key, []]))
  const arrays = new Map()
  for await (const { id, name, modality, pixels } of sources(input)) {
    if (arrays.size >= LIMIT) throw Error('Máximo de ' + LIMIT + ' muestras. Reduce el conjunto de referencias.')
    if (arrays.has(id)) throw Error('Identificador repetido. Revisa los nombres de las referencias.')
    const png = await sharp(await renderPng(pixels)).resize(72, 72).toColourspace('b-w').png().toBuffer()
    const thumbnail = 'data:image/png;base64,' + png.toString('base64')
    samples[modality].push({ id, name, modality, thumbnail, synthetic })
    arrays.set(id, toNpy(pixels))
  }
  if (!arrays.size) throw Error('Faltan imágenes en las subcarpetas ' + MODALITIES.join(', ') + '.')
  const json = JSON.stringify({ samples, total: arrays.size, synthetic })
  if (Buffer.byteLength(json) > 4_400_000) throw Error('El índice supera el límite de 4,4 MB.')
  return { json, arrays }
}

async function main() {
  if (process.argv.length > 3 || ['--help', '-h'].includes(process.argv[2])) {
    console.log('Uso: node scripts/catalog.js [directorio_de_referencias]')
    console.log('Subcarpetas de entrada:', MODALITIES.join(', '))
    console.log('Hasta 180 referencias públicas. El catálogo generado sustituye al anterior.')
    return
  }
  const input = process.argv[2] ? resolve(process.argv[2]) : null
  const { json, arrays } = await buildCatalog(input)
  // Validar primero todo el nuevo catálogo. Solo retirar archivos del índice anterior.
  const index = join(OUT, 'index.json')
  const dir = join(OUT, 'pixels')
  await mkdir(dir, { recursive: true })
  let previous = []
  try {
    const old = JSON.parse(await readFile(index, 'utf8'))
    previous = Object.values(old.samples).flat().map(row => row.id).filter(id => /^[a-z0-9-]+$/.test(id))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  for (const [id, npy] of arrays) await writeFile(join(dir, id + '.npy'), npy)
  await writeFile(index + '.tmp', json)
  await rename(index + '.tmp', index)
  for (const id of previous) {
    if (!arrays.has(id)) await unlink(join(dir, id + '.npy')).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
  }
  console.log('Catálogo generado con', arrays.size, !input ? 'muestras sintéticas.' : 'referencias proporcionadas.')
  console.log('Ejecuta npm run benchmark para actualizar las métricas y reinicia el servidor local.')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
