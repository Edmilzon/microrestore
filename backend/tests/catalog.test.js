import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { catalog, loadSample, MODALITIES } from '../services/catalog.js'
import { buildCatalog } from '../scripts/catalog.js'
import { decodeImage, toNpy } from '../utils/imageConverter.js'

test('El índice público y sus miniaturas corresponden a matrices completas de 256 × 256', async () => {
  const data = catalog()
  assert.deepEqual(Object.keys(data.samples), MODALITIES)
  const all = Object.values(data.samples).flat()
  assert.equal(new Set(all.map(row => row.id)).size, data.total)
  assert.ok(data.total > 0 && data.total <= 180)
  assert.ok(Buffer.byteLength(JSON.stringify(data)) < 4_500_000)
  for (const info of all) {
    assert.match(info.id, /^[a-z0-9-]+$/)
    assert.equal(info.synthetic, data.synthetic)
    assert.match(info.thumbnail, /^data:image\/png;base64,/)
    const thumb = await sharp(Buffer.from(info.thumbnail.split(',')[1], 'base64')).metadata()
    assert.deepEqual([thumb.width, thumb.height, thumb.channels], [72, 72, 1])
    const item = await loadSample(info.id)
    assert.deepEqual(item.info, info)
    assert.ok(item.pixels instanceof Float64Array)
    assert.equal(item.pixels.length, 256 * 256)
    assert.ok(item.pixels.every(Number.isFinite))
  }
})

test('Un identificador ausente o con ruta no permite leer archivos', async () => {
  for (const id of ['../index', '../../.env', 'constructor', null, 'no-existe', []]) {
    assert.equal(await loadSample(id), null)
  }
})

test('El catálogo de demostración tiene dos texturas distintas por modalidad', async () => {
  const { json, arrays } = await buildCatalog()
  const data = JSON.parse(json)
  assert.equal(data.total, 10)
  assert.equal(data.synthetic, true)
  for (const modality of MODALITIES) {
    const group = data.samples[modality]
    assert.equal(group.length, 2)
    assert.notEqual(group[0].thumbnail, group[1].thumbnail)
    for (const row of group) {
      const values = await decodeImage(arrays.get(row.id))
      assert.ok(values.every(v => v >= 0 && v <= 1))
      assert.ok(values.includes(0) && values.includes(1))
    }
  }
})

test('Las referencias importadas conservan unidades y excluyen valores ausentes', async () => {
  const dir = await mkdtemp(fileURLToPath(new URL('./.tmp-catalog-', import.meta.url)))
  try {
    const folder = join(dir, 'kpfm')
    await mkdir(folder)
    const reference = Float64Array.from({ length: 65536 }, (_, i) => (i - 10) / 1000)
    const file = join(folder, 'Potencial 01.npy')
    await writeFile(file, toNpy(reference))
    const { json, arrays } = await buildCatalog(dir)
    const { samples, total, synthetic } = JSON.parse(json)
    assert.equal(total, 1)
    assert.equal(synthetic, false)
    assert.deepEqual(samples.afm_height, [])
    const [row] = samples.kpfm
    assert.equal(row.name, 'Potencial 01')
    assert.match(row.id, /^kpfm-[a-f0-9]{16}$/)
    assert.deepEqual(await decodeImage(arrays.get(row.id)), reference)
    assert.equal((await buildCatalog(dir)).json, json)
    reference[234] = NaN
    await writeFile(file, toNpy(reference))
    await assert.rejects(buildCatalog(dir), /referencia completa/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
