# APIs y datos faltantes

> Lista viva escrita por el frontend. Solo se agrega lo que el frontend **no puede resolver solo**.
> Actualizado el 2026-12-15 tras implementar las rutas pendientes en el backend. Probado contra el backend local (59 tests del backend en verde).

## Resuelto (ya funciona)

- `GET /api/samples`, `POST /api/predict` (JSON y multipart), `GET /api/benchmark`.
- **`format: "both"`** en `POST /api/predict`: devuelve los PNG y `matrices` (mean, std, mask, abs_error, masked) en una sola llamada. El frontend ya no hace una segunda petición.
- **σ calibrada** (`calibration.method = "geometry-holdout"`): la respuesta trae `calibrated: true` y un objeto `calibration` con el factor aplicado. Cobertura 2σ del benchmark: 0,944 global y 0,935–0,951 en las 6 máscaras (antes 0,897–0,910 en huecos grandes, agujeros y escaneo detenido).
- **`metrics.rmse_normalized`** en [0, 1] (RMSE / rango de la referencia) para comparar entre imágenes y modalidades.
- **`modality`** se acepta en la subida y se devuelve en la respuesta.
- **Máscara propia** (`mask_type: "custom"` + archivo `mask`) con imagen subida: probado, devuelve métricas `null` sin referencia.
- **Galería de aciertos y fallos:** `GET /api/cases?order=worst|best&limit=1..6&modality=&mask_type=` (la ruta final es `/api/cases`, no `/api/benchmark/cases`). Devuelve casos completos con PNG y métricas.

## Pendientes

### 1. Datos oficiales — prioridad alta (bloqueado fuera del código)
- [ ] Incorporar las 122 imágenes del desafío. El repositorio `KalininGroup/Mic-hackathon-2025` respondió 404 el 2026-12-15 (privado o movido); hay que pedirlas a los organizadores (Aditya Raghavan, araghav@vols.utk.edu) o descargarlas a mano.
  Con las imágenes en una carpeta: `npm run catalog -- <carpeta>` y luego `npm run benchmark` (regenera `data-public/benchmark.json` con la sección `cases` que usa la galería).
- [ ] Confirmar si las 6 máscaras locales coinciden con el protocolo oficial del desafío.
- [ ] Validar la calibración de σ con las imágenes reales (hoy solo está comprobada con las 10 sintéticas; la cobertura 1σ es algo conservadora en huecos grandes, 0,73–0,76 frente a 0,68 ideal).

### 2. Despliegue — necesario antes de la demo
- [ ] Pasar la URL del backend en Vercel (el frontend la usa en `VITE_API_URL`).
- [ ] Configurar `ALLOWED_ORIGIN` con la URL donde se publique el frontend.
- [ ] `vercel.json` ya incluye `api/cases.js` (maxDuration 60 s). Confirmar en Vercel que `/api/cases` y `format: "both"` (respuesta ≈ 1,9 MB, el límite es 4,5 MB) responden bien.

### 3. Documentación del backend
- [ ] El último pull eliminó `backend/API.md` y `backend/DEPLOY.md`, pero `AGENTS.md` y `PROBAR_WINDOWS.bat` aún los mencionan. Restaurarlos o quitar las referencias.
- [ ] Actualizar el kit `backend/examples/frontend/` (README y `microrestore.d.ts`) con `format: "both"`, `calibration`, `rmse_normalized` y `/api/cases`.
