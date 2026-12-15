/** Catálogo de solo lectura. Ejecuta scripts/catalog.js antes del despliegue. */
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { decodeImage } from '../utils/imageConverter.js'

export const MODALITIES = Object.freeze(['afm_height', 'pfm_amplitude', 'topography', 'kpfm', 'haadf_stem'])

let index, byId
export function catalog() {
  if (!index) {
    const path = new URL('../data-public/index.json', import.meta.url)
    const data = JSON.parse(readFileSync(path, 'utf8'))
    const entries = new Map()
    for (const modality of MODALITIES) {
      for (const item of data.samples[modality]) {
        if (!/^[a-z0-9-]+$/.test(item.id) || item.modality !== modality || entries.has(item.id)) {
          throw new Error('Catálogo dañado. Vuelve a ejecutar scripts/catalog.js.')
        }
        entries.set(item.id, Object.freeze(item))
      }
      Object.freeze(data.samples[modality])
    }
    Object.freeze(data.samples)
    byId = entries
    index = Object.freeze(data)
  }
  return index
}

export async function loadSample(id) {
  catalog()
  // La ruta se forma únicamente con el identificador validado del índice local.
  const info = byId.get(id)
  if (!info) return null
  const path = new URL('../data-public/pixels/' + info.id + '.npy', import.meta.url)
  const pixels = await decodeImage(await readFile(path))
  return { pixels, info }
}
