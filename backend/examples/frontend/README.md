# Probar la integración

Desde la carpeta del backend ejecuta `npm ci` y `npm run demo:front` para probar el catálogo, la reconstrucción y el informe en un servidor local temporal. El script guarda las respuestas en `outputs/frontend/`.

```js
import { createMicroRestore } from './microrestore.js'

const api = createMicroRestore('http://127.0.0.1:3000')
const catalog = await api.samples()
const sample = catalog.samples.afm_height[0]
const result = await api.predict({ sample_id: sample.id })
const benchmark = await api.benchmark()
console.log(catalog.total, result.mask_kind, benchmark.validation)
```

El catálogo tiene 122 imágenes. Cada una conserva su máscara y sus huecos. Los cuatro mapas son entrada, máscara, media e incertidumbre. El error por píxel solo se ofrece cuando hay una referencia completa.

Para subir un archivo propio desde un selector HTML puedes enviar `api.predict({ image: file, mask_type: 'random_lines' })`. La API admite PNG, TIFF, JPEG, WebP y NPY. El [README del backend](../../README.md) explica los límites de los archivos y la validación local.

Para ver las mediciones reservadas, usa `api.cases({ order: "worst", limit: 3 })`. Con `api.predict({ sample_id: sample.id, format: "both" })` se obtienen PNG y matrices en una sola respuesta. El campo `calibrated` indica si se aplicó el ajuste de incertidumbre.
