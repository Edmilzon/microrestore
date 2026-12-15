import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { decodeImage, toNpy, renderPng } from '../utils/imageConverter.js'

const count = 256 * 256
const options = { raw: { width: 256, height: 256, channels: 1 } }

test('PNG y TIFF de 16 bits conservan las 65 536 intensidades', async () => {
  const input = Uint16Array.from({ length: count }, (_, i) => i)
  const mono = sharp(input, options).toColourspace('grey16')
  const png = await mono.clone().png().toBuffer()
  const tiff = await mono.clone().tiff({ compression: 'none' }).toBuffer()
  for (const file of [png, tiff]) {
    assert.deepEqual(await decodeImage(file), Float64Array.from(input))
  }
})

test('NPY conserva intensidades, huecos y máscaras sin objetos', async () => {
  const source = Float64Array.from({ length: count }, (_, i) => Math.sin(i) * 0.0001)
  source[3] = NaN
  const npy = toNpy(source)
  assert.deepEqual(await decodeImage(npy), source)
  await assert.rejects(decodeImage(npy, { mask: true }))
  await assert.rejects(decodeImage(npy.subarray(0, npy.length - 1)))
  const invalid = Buffer.from(npy)
  invalid.write('|O8', invalid.indexOf('<f8'))
  await assert.rejects(decodeImage(invalid))
  source[4] = Infinity
  await assert.rejects(decodeImage(toNpy(source)))
  const mask = Uint8Array.from({ length: count }, (_, i) => i % 2)
  assert.deepEqual(await decodeImage(toNpy(mask), { mask: true }), mask)
  assert.deepEqual(await decodeImage(await renderPng(mask, { mask: true }), { mask: true }), mask)
})

test('NPY float32 big-endian, orden Fortran, se convierte a orden por filas', async () => {
  const header = "{'descr': '>f4', 'fortran_order': True, 'shape': (256, 256), }"
  const npy = Buffer.alloc(128 + count * 4)
  toNpy(new Float64Array(count)).copy(npy, 0, 0, 10)
  npy.write(header.padEnd(117, ' ') + '\n', 10)
  npy.writeFloatBE(31.5, 128 + 4)
  npy.writeFloatBE(-0.125, 128 + 4 * 256)
  const decoded = await decodeImage(npy)
  assert.equal(decoded[256], 31.5)
  assert.equal(decoded[1], -0.125)
})

test('Solo el modo generado cambia el tamaño o admite color, JPEG y WebP', async () => {
  const color = sharp({ create: { width: 512, height: 512, channels: 3, background: '#8844ff' } })
  for (const format of ['jpeg', 'png', 'webp']) {
    const encoded = await color.clone().toFormat(format).toBuffer()
    await assert.rejects(decodeImage(encoded))
    const result = await decodeImage(encoded, { generated: true })
    assert.equal(result.length, count)
    assert.ok(result.every(v => Number.isInteger(v) && v >= 0 && v <= 255))
  }
  const small = await color.clone().resize(256, 256).png().toBuffer()
  await assert.rejects(decodeImage(small), /monocanal/)
})

test('Vistas PNG con escala fija, huecos negros y mapa de calor a color', async () => {
  const source = new Float64Array(count)
  source.set([NaN, 2, 3, 4])
  const gray = await decodeImage(await renderPng(source, { range: [2, 4] }))
  assert.deepEqual(Array.from(gray.slice(0, 4)), [0, 0, 128, 255])
  const heat = await renderPng(source, { heat: true })
  assert.equal((await sharp(heat).metadata()).channels, 3)
  const rgb = await sharp(heat).raw().toBuffer()
  assert.deepEqual(Array.from(rgb.slice(0, 3)), [0, 0, 0])
  assert.deepEqual(Array.from(rgb.slice(9, 12)), [255, 246, 170])
})
