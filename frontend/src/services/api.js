// Capa de acceso a la API. Elige entre backend real y mock según el entorno.
//   VITE_API_URL   -> base del backend (por defecto http://127.0.0.1:3000)
//   VITE_USE_MOCK  -> "true" para usar solo las respuestas de src/mocks/
import { createMicroRestore } from './microrestore.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000'
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const real = createMicroRestore(API_URL)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function loadMock(name) {
  const mod = await import(`../mocks/${name}.json`)
  return structuredClone(mod.default)
}

const mock = {
  async samples() {
    await wait(300)
    return loadMock('samples')
  },
  async benchmark() {
    await wait(300)
    return loadMock('benchmark')
  },
  async predict(input) {
    await wait(900)
    const res = await loadMock('predict')
    // El mock devuelve siempre la misma imagen; solo reflejamos la petición.
    if (input.mask_type) res.mask_type = input.mask_type
    if (input.mask_params) res.mask_params = input.mask_params
    return res
  },
}

export const api = USE_MOCK ? mock : real
export { API_URL }
export { pngSrc } from './microrestore.js'
