# APIs y datos faltantes (para el desarrollador de backend)

> Lista viva escrita por el frontend. Solo se agrega lo que el frontend **no puede resolver solo**.
> Contrato vigente: `backend/examples/frontend/README.md` (v1.1). Probado contra el backend local el 2026-12-15.

## Ya funciona (no hace falta tocar)

- `GET /api/samples`, `POST /api/predict` (JSON y multipart, formatos `base64` y `matrix`), `GET /api/benchmark`.
- Las 6 máscaras, errores `{"error": "..."}` con código HTTP correcto y CORS para `http://localhost:5173`.

## Pendientes

### 1. Datos oficiales — prioridad alta
- [ ] Incorporar las 122 imágenes del desafío (`npm run catalog -- data` y luego `npm run benchmark`). Hoy hay 10 sintéticas.
- [ ] Confirmar si las 6 máscaras locales coinciden con el protocolo oficial del desafío.

### 2. Incertidumbre calibrada — prioridad alta
- [ ] Todas las respuestas traen `"calibrated": false`.
- [ ] Con `early_stop` y `large_region` la cobertura 2σ queda en ~85 % (ideal 95 %): σ subestimada.
- Cuando esté calibrada, devolver `"calibrated": true` para que el frontend quite la advertencia.

### 3. Despliegue — necesario antes de la demo
- [ ] Pasar la URL del backend en Vercel (el frontend la usa en `VITE_API_URL`).
- [ ] Configurar `ALLOWED_ORIGIN` con la URL donde se publique el frontend.

### 4. Galería de éxitos y fallos (Fase 3) — no urgente
`GET /api/benchmark` solo trae métricas, sin imágenes. Propuesta:

```http
GET /api/benchmark/cases?modality=afm_height&mask_type=early_stop
```
```json
{
  "cases": [
    {
      "sample_id": "afm-height-01",
      "modality": "afm_height",
      "mask_type": "early_stop",
      "metrics": { "rmse": 0.17, "coverage_2sigma": 0.84 },
      "failure": true,
      "masked_image": "<png base64>",
      "mean_image": "<png base64>",
      "std_image": "<png base64>",
      "abs_error_image": "<png base64>"
    }
  ]
}
```
Alternativa sin endpoint nuevo: el frontend llama a `POST /api/predict` por caso.

### 5. Detalles menores (no bloquean)
- [ ] Con imagen subida, `POST /api/predict` devuelve `modality: null` y `sample_id: null`. El frontend puede enviar `modality`, pero conviene devolverlo en la respuesta.
- [ ] RMSE y NLL dependen de la escala de la imagen (con un PNG de 8 bits dio RMSE 34.5). Propuesta: agregar `rmse_normalized` en [0, 1] a `metrics` para poder comparar entre imágenes y modalidades.

### 6. Una sola llamada para imagen y matriz (mejora, no bloquea)
El filtro de confianza necesita las matrices (`format: "matrix"`), pero ese formato no devuelve los PNG. Hoy el frontend hace una segunda llamada a `POST /api/predict` con los mismos parámetros y semilla cuando el usuario activa el filtro. Propuesta: aceptar `format: "both"` que devuelva los PNG y, además, las matrices:

```json
POST /api/predict
{ "sample_id": "afm-height-01", "mask_type": "random_lines", "mask_params": { "percentage": 20, "seed": 42 }, "format": "both" }
```
```json
{
  "masked_image": "<png base64>", "mean_image": "<png base64>", "std_image": "<png base64>",
  "mask_image": "<png base64>", "abs_error_image": "<png base64>",
  "matrices": { "mean": [[0.0]], "std": [[0.0]], "mask": [[0]], "abs_error": [[0.0]] },
  "scales": { "std_image": { "min": 0, "max": 0.045 } }
}
```
