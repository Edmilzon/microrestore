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

### 1. Datos oficiales — resuelto
- [x] Las 122 imágenes oficiales vienen del servidor de puntuación del reto (Hugging Face `adityaraghavan98/mic-hackathon-1.27-scoring`). `npm run official -- --structured` las descarga, reconstruye y puntúa. Resultados en `RESULTADOS_OFICIALES.md` y `WRITEUP.md`.
- [x] Las máscaras oficiales las da el servidor (`lakes` = región grande, `blobs` = agujeros pequeños, `cutoff` = barrido interrumpido).
- [x] Calibración de σ validada con datos reales: cobertura 90 % = 0,889 y error de calibración 0,036.

### 2. Despliegue — falta redesplegar el backend
- [x] Frontend: https://microrestore-frontend.vercel.app (usa `VITE_API_URL=https://microrestore-backend.vercel.app`).
- [x] `ALLOWED_ORIGIN` correcto: CORS responde con el origen del frontend.
- [ ] **El backend desplegado es la versión anterior.** El 2026-12-15 respondía `400 "Selecciona base64 o matrix."` a `format: "both"`, `400 "Selecciona local o hybrid."` a `method: "structured"` y `404` en `/api/cases`. Todo eso ya está en `main`: hay que redesplegar el proyecto `microrestore-backend` (Root Directory `backend`). Mientras tanto, la web desplegada no puede reconstruir.

### 3. Documentación del backend
- [ ] El último pull eliminó `backend/API.md` y `backend/DEPLOY.md`, pero `AGENTS.md` y `PROBAR_WINDOWS.bat` aún los mencionan. Restaurarlos o quitar las referencias.
- [ ] Actualizar el kit `backend/examples/frontend/` (README y `microrestore.d.ts`) con `format: "both"`, `calibration`, `rmse_normalized` y `/api/cases`.
