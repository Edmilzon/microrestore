# AGENTS.md — Contexto del proyecto (MicroRestore)

> Documento de contexto para agentes y colaboradores.  
> **Mantener actualizado** cuando cambien decisiones, estado o prioridades.

## Proyecto

- **Desafío:** 1.27 — *Trust the Fill: Uncertainty-Aware Inpainting of AFM, PFM, KPFM and STEM Images* (Microscopy Hackathon, Kalinin Group).
- **Nombre de trabajo:** MicroRestore / MicroRestore AI.
- **Objetivo:** reconstruir regiones faltantes en imágenes de microscopía y entregar, junto con la imagen reconstruida, un **mapa de incertidumbre por píxel** y una evaluación de plausibilidad física.

## Idea central

No queremos una IA que "invente" píxeles. Queremos una reconstrucción **probabilísticamente plausible** que indique **dónde se puede confiar** y dónde la predicción es riesgosa para conclusiones científicas.

## Estado actual (actualizado: 2026-12-15)

- [x] Carpeta base del repo creada.
- [x] Frontend inicializado con **React 19 + Vite 8 + TypeScript + Tailwind CSS 4** en `frontend/` (solo TypeScript y solo Tailwind, sin CSS propio).
- [x] Documentación base creada (`AGENTS.md`, `README.md`).
- [x] Fases de desarrollo y MVP definidos.
- [x] Análisis operativo del equipo revisado y documentado (con ajustes de realismo).
- [x] **Backend v1.1.0 entregado** en `backend/` (Juan Diego Romero): Node.js, 59 tests pasando tras las ampliaciones.
- [x] **Contrato API congelado** para el frontend: `GET /api/samples`, `POST /api/predict`, `GET /api/benchmark` (ver sección "Contrato API").
- [x] Cliente JS + tipos TS + respuestas mock disponibles en `backend/examples/frontend/`.
- [x] Baseline de reconstrucción con mean + std (interpolación clásica, sin red neuronal).
- [x] Benchmark precalculado (10 muestras × 6 máscaras = 60 casos) en `backend/data-public/benchmark.json`.
- [x] **MVP v0 del frontend implementado** contra la API real (sin mocks): selector de muestras, subida de imagen, controles de máscara, visor de 5 mapas, métricas, advertencias de confianza y descarga PNG/JSON.
- [x] **Dashboard de benchmark** (pestaña): resumen global, tabla modalidad × máscara con selector de métrica y curva de calibración.
- [x] **Fase 2 del frontend completa:** filtro de confianza, diagnóstico error vs σ y zoom/pan sincronizado entre los 5 mapas (con cruz de píxel compartida).
- [x] **Rediseño visual** oscuro con navbar, hero animado y paleta violeta/cian/naranja (frío = media reconstruida, cálido = incertidumbre), sin efectos neón.
- [x] **Desplegado en Vercel:** frontend https://microrestore-frontend.vercel.app y API https://microrestore-backend.vercel.app (CORS con `ALLOWED_ORIGIN` correcto). **Ojo (2026-12-15):** el backend desplegado seguía siendo la versión anterior (rechaza `format: "both"` y `method: "structured"`, y `/api/cases` da 404), así que la web desplegada no reconstruye hasta redesplegar el backend desde `main`.
- [x] **APIs pendientes implementadas en el backend:** calibración de σ (`calibrated: true`, método `geometry-holdout`), `format: "both"`, `metrics.rmse_normalized`, `modality` en subidas y `GET /api/cases` (59 tests pasando).
- [x] **Galería de aciertos y fallos** (pestaña "Galería"), subida con modalidad y máscara propia, y una sola llamada a `/api/predict` (`format: "both"`) en el frontend.
- [x] **Evaluación oficial con las 122 imágenes** (servidor de puntuación en Hugging Face `adityaraghavan98/mic-hackathon-1.27-scoring`; las imágenes llegan ya enmascaradas y la referencia queda oculta). `npm run official -- --structured` en `backend/` descarga, reconstruye y puntúa. Resultados y modos de fallo en `RESULTADOS_OFICIALES.md`.
- [x] **Método v2 `structured`** (`backend/algorithms/structure.js`): extrapolación AR/lineal 2D para `cutoff` y relleno Fourier mezclado para redes y texturas, elegidos por validación interna. Oficial: NRMSE 0,061→0,057, CRPS 0,0335→0,0311, CalErr 0,039→0,036, Cov90 0,889. API: `method: "structured"` (la web lo usa por defecto; responde `strategy`). 63 tests.
- [x] Máscaras oficiales: las da el servidor (`scan_lines`, `random_lines`, `lakes`, `blobs`, `dropped_pixels`, `cutoff`; dataset `stem` = nuestro `haadf_stem`). La web sigue usando nuestras máscaras propias para la demo.
- [x] Calibración de σ validada con datos reales: baja CalErr de 0,068 a 0,039 y sube Cov90 de 0,857 a 0,892. Peor caso: `cutoff` (extrapolación) y la red de STEM.
- [ ] Redesplegar el backend en Vercel desde `main`; restaurar `backend/API.md` y `DEPLOY.md` (borrados en el último pull) o quitar sus referencias.
- [ ] (Opcional) Modelo ML (U-Net + MC Dropout / ensembles) para comparar con el baseline.
- [x] `README.md` raíz actualizado, `WRITEUP.md` (informe corto en inglés para el reto) y `DEMO.md` (guion de 3 minutos).
- [x] `output/imagenes_oficiales/`: las 122 imágenes oficiales con nuestra media y σ (`npm run official:export`, ~140 MB, decidir si se sube a git).

**En qué estamos trabajando ahora:** el reto está cubierto (122 imágenes puntuadas, write-up, demo desplegada). Pendiente: redesplegar el backend en Vercel con `main`, revisar la web en el navegador, ensayar la demo (`DEMO.md`), grabar el video de respaldo y confirmar con los organizadores cómo se entrega.

## Estructura del repositorio

```text
microrestore/
├── AGENTS.md              # Contexto vivo para agentes/colaboradores (este archivo)
├── README.md              # Documentación general del proyecto (pendiente de actualizar)
├── frontend/              # App web (React 19 + Vite 8 + TypeScript + Tailwind CSS 4)
│   ├── apis_faltantes.md  # Pendientes para el backend (rutas y formato JSON)
│   ├── .env.example       # VITE_API_URL (por defecto http://127.0.0.1:3000)
│   ├── tsconfig.json, vite.config.ts
│   ├── src/
│   │   ├── main.tsx, App.tsx   # Navbar, vistas Reconstrucción / Benchmark, flujo y estados
│   │   ├── index.css           # Tailwind + tokens de color y fuentes (@theme)
│   │   ├── components/
│   │   │   ├── Navbar, Landing, FieldCanvas       # Navbar (Inicio, Reconstrucción, Benchmark, Galería) y portada de presentación
│   │   │   ├── InputPanel                         # Pestañas Catálogo / Mi imagen, máscaras con iconos, % y semilla
│   │   │   ├── ResultGrid, ZoomViewport           # 5 mapas con zoom/pan sincronizado y cruz compartida
│   │   │   ├── MetricsPanel, TrustPanel, Alert    # Métricas y advertencias de confianza
│   │   │   ├── ResultTabs                         # Resultado en pestañas (Mapas, Confianza, Métricas, Filtro σ, Diagnóstico), sin scroll
│   │   │   ├── TrustFilter                        # Umbral de σ: resalta/oculta huecos poco fiables
│   │   │   ├── ErrorDiagnostic, ErrorSigmaChart   # Error real vs σ por grupos
│   │   │   ├── Benchmark, OfficialResults, BenchmarkTable, CalibrationChart  # pestañas: oficiales (122 imágenes), modalidad × máscara, calibración
│   │   │   └── ui.ts                              # Clases de Tailwind compartidas
│   │   └── services/   # api, microrestore (cliente + tipos), labels, warnings, benchmark, trust, diagnostic, view, types
│   ├── public/
│   └── package.json    # scripts: dev, build (tsc + vite), typecheck, lint
└── backend/               # API REST en Node.js (desplegable en Vercel)
    ├── api/               # 11 funciones REST (una por ruta) que ejecuta Vercel
    ├── algorithms/        # Máscaras, interpolación, inpainting, incertidumbre, métricas, diagnósticos
    ├── services/          # predict, catálogo, benchmark, reconstrucción, Gemini, exportación ZIP
    ├── controllers/       # Manejo HTTP de rutas privadas
    ├── models/ config/    # Neon PostgreSQL o almacenamiento en memoria
    ├── utils/             # Validación, conversión de formatos (PNG/TIFF/NPY), respuestas
    ├── data-public/       # Catálogo (index.json), 10 muestras .npy y benchmark.json
    ├── database/          # schema.sql (4 tablas) y seed.sql
    ├── scripts/           # demo, demo:front, lote, catalog, benchmark, init-db, token
    ├── tests/             # node:test (59 tests)
    ├── examples/          # Ejemplos de salida, Postman y kit del frontend (examples/frontend/)
    ├── server.js          # Servidor local (solo 127.0.0.1 / localhost)
    ├── README.md          # Guía del backend
    ├── API.md             # (borrado en el último pull; pendiente restaurar)
    └── DEPLOY.md          # (borrado en el último pull; pendiente restaurar)
```

## División de trabajo

- **Frontend (Edmilzon, `frontend/`):** interfaces web, experiencia de usuario, visualización de resultados (entrada enmascarada, media, incertidumbre, error, máscara), métricas y calibración. Solo modifica `frontend/`, en TypeScript y con Tailwind (sin CSS propio). **No usa mocks**: consume la API real. La recepción y validación de imágenes (formatos, máscaras propias) la resuelve el backend; el frontend solo las envía por API.
- **Backend + algoritmo (Juan Diego Romero, `backend/`):** API REST, carga/validación de imágenes, generador de 6 máscaras, reconstrucción mean + std, métricas, benchmark, almacenamiento y despliegue.
- **ML/Ciencia (a definir en equipo):** mejoras del modelo, calibración con datos reales, validación física y documentación de modos de fallo.

## Backend actual (v1.1.0)

### Stack
- **Node.js 24/26** (ES modules), sin framework HTTP. Dependencias: `sharp` (imágenes), `fflate` (ZIP), `@neondatabase/serverless`.
- **Despliegue:** Vercel (funciones en `api/`). `server.js` es solo para uso local.
- **Almacenamiento:** Neon PostgreSQL si hay `DATABASE_URL`; si no, memoria temporal (máx. 30 imágenes).
- **Gemini (opcional, con costo):** generación de muestras sintéticas y modo `hybrid` (10 % de peso en los huecos). Requiere `GEMINI_API_KEY`, token de servidor y consentimiento. **El frontend no debe usarlo.**
- **No se usó FastAPI ni PyTorch** (cambio respecto al plan inicial).

### Método de reconstrucción (`algorithms/inpainting.js`, `uncertainty.js`)
- **Media:** combinación de cuatro estimadores clásicos: 55 % interpolación direccional (menor contraste / bordes), 25 % lineal en 4 ejes, 15 % promedio local cercano, 5 % promedio local amplio. Los píxeles observados conservan su valor exacto.
- **Desviación (std):** dispersión entre los cuatro estimadores + penalización heurística por distancia al dato visible (escala 16 px, sin calibrar) + un mínimo por grupo obtenido ocultando ~10 % de los datos visibles (validación interna). En píxeles observados std = 0.
- **Métricas** (solo en píxeles ocultos y cuando hay referencia): RMSE, SSIM (gaussiana 11×11, σ=1.5), NLL gaussiana, cobertura 1σ y 2σ, correlación de Pearson error-std. Sin referencia son `null` (no convertir a 0).
- **Calibración de σ (`algorithms/calibration.js`):** copia la forma real de la máscara, desplazada, sobre píxeles medidos (4 ensayos), reconstruye y compara |error|/σ; el factor sale de los cuantiles 68 % y 95 % (acotado a [0.5, 6], mínimo 400 muestras). Nunca lee los valores ocultos. Es una calibración interna conservadora, no validada con imágenes reales. Tiempo ≈ 200 ms por reconstrucción.
- **`rmse_normalized`:** RMSE / rango de la referencia, comparable entre imágenes.
- **Benchmark global actual (sintético, fracción 0.20, semilla 42, ya calibrado):** RMSE 0.087, SSIM 0.73, NLL −1.60, cobertura 1σ 0.71, cobertura 2σ 0.94 (0.935–0.951 en las 6 máscaras). `benchmark.json` incluye `cases` (60 casos por `rmse_normalized`).

### Comandos útiles (desde `backend/`)
```powershell
npm ci
npm test
npm start            # http://127.0.0.1:3000/api/health
npm run demo:front   # prueba las 3 rutas del frontend y guarda salidas en outputs/frontend/
```

## Contrato API (congelado v1.1 — fuente de verdad: `backend/examples/frontend/README.md`)

Base local: `http://127.0.0.1:3000`. Las tres rutas del frontend son públicas por defecto (`FRONT_PUBLIC=true`). En producción configurar `ALLOWED_ORIGIN` con la URL del frontend.

| Método | Ruta | Uso en el frontend |
|---|---|---|
| GET | `/api/samples` | Selector de imágenes: muestras agrupadas por modalidad, con miniatura PNG 72×72 (data URL) |
| POST | `/api/predict` | Visor: reconstrucción + incertidumbre + métricas + curva de calibración. No guarda historial |
| GET | `/api/benchmark` | Dashboard: 30 grupos (modalidad × máscara), métricas agregadas y curva global de 13 puntos |
| GET | `/api/cases` | Galería: `?order=worst\|best&limit=1..6&modality=&mask_type=`; casos completos (PNG + métricas) tomados de `benchmark.json` y recalculados |
| GET | `/api/health` | Estado del servicio (comprueba Neon; puede avisar aunque las 3 rutas funcionen) |

**Identificadores:**
- Modalidades: `afm_height`, `pfm_amplitude`, `topography`, `kpfm`, `haadf_stem`.
- Máscaras: `scan_lines`, `random_lines`, `large_region`, `small_holes`, `dropped_pixels`, `early_stop`, `custom`.

**Request `POST /api/predict`** (JSON o multipart; exactamente una fuente):
```json
{
  "sample_id": "afm-height-01",
  "mask_type": "random_lines",
  "mask_params": { "percentage": 20, "seed": 42 }
}
```
- Alternativa: `image` (PNG/TIFF/NPY 256×256 monocanal, máx. 3 MiB) en vez de `sample_id`.
- `mask_type: "custom"` + archivo `mask` (0 = observado, 1/blanco = faltante). Con imagen propia y máscara propia no hay referencia → métricas `null`, salvo `has_ground_truth: true` o `ground_truth`.
- `format: "matrix"` devuelve matrices 256×256 normalizadas a [0,1] en vez de PNG base64. `format: "both"` devuelve los PNG **y** `matrices` (≈1.9 MB; el frontend lo usa siempre, una sola llamada).
- Con imagen subida se puede enviar `modality` y se devuelve en la respuesta. La respuesta incluye `calibrated` (true con el método local) y `calibration` (factor y método).

**Response (resumen):**
```json
{
  "sample_id": "afm-height-01",
  "modality": "afm_height",
  "synthetic": true,
  "method": "local",
  "mask_type": "random_lines",
  "missing_fraction": 0.199,
  "has_ground_truth": true,
  "calibrated": false,
  "format": "base64",
  "masked_image": "<png base64>",
  "mean_image": "<png base64>",
  "std_image": "<png base64>",
  "mask_image": "<png base64>",
  "abs_error_image": "<png base64, solo con referencia>",
  "scales": { "std_image": { "min": 0, "max": 0.045 } },
  "metrics": { "rmse": 0.017, "ssim": 0.94, "nll": -2.63, "coverage_1sigma": 0.68, "coverage_2sigma": 0.96, "error_std_corr": 0.06 },
  "calibration_curve": [{ "sigma": 0.25, "expected": 0.197, "observed": 0.189 }],
  "sigma_floor": 0.000001
}
```

**Integración frontend:**
- El cliente y sus tipos viven en `frontend/src/services/microrestore.ts` (copia adaptada del kit del backend; lanza `ApiError` con `status`). `services/api.ts` crea el cliente con `VITE_API_URL`.
- Las herramientas de incertidumbre (filtro de confianza, diagnóstico error vs σ) usan `result.matrices` de la misma respuesta (`format: "both"`); no hay segunda llamada.
- `createMicroRestore(baseUrl)` expone `samples()`, `predict(input)`, `benchmark()`; `pngSrc()` agrega el prefijo `data:image/png;base64,`.
- Sin mocks: para desarrollar hay que levantar el backend (`npm start` en `backend/`). Los JSON de `backend/examples/frontend/respuestas/` solo sirven como referencia del formato.
- Ocultar el panel de error si `abs_error_image` no viene. Multiplicar coberturas × 100 para porcentajes. Los colores de `std_image` son relativos a cada mapa: mostrar `scales` como leyenda y no comparar colores entre mapas.
- Errores: el cliente lanza `Error` con `message` y `status` (400, 401, 403, 404, 413, 415, 422).
- Nunca poner `DATABASE_URL`, `API_TOKEN` ni `GEMINI_API_KEY` en el frontend (ni en variables `VITE_`).

## Análisis operativo (validado)

### Validación del análisis
- **Alineado con el desafío:** 122 imágenes monocanal 256x256; 5 modalidades (AFM Height 21, PFM Amplitude 21, Topography 51, KPFM 10, HAADF-STEM 19); 6 máscaras (scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans).
- **Entregables correctos:** imagen media reconstruida (mean), mapa de incertidumbre por píxel (std) calibrado, plausibilidad física (bordes de dominio, granos, redes periódicas) y reporte corto de método + modos de fallo.
- **División Front/Back correcta:** permite avanzar en paralelo.

### Ajustes recomendados (realismo hackathon)
- ~~Congelar contrato API en la primera hora~~ → **hecho** (v1.1).
- **MVP primero, complejo después:** editor interactivo de máscaras, zoom/pan sincronizado y curvas de calibración en vivo quedan para después del flujo base.
- **Métricas reales solo con ground truth:** el backend ya devuelve `null` cuando no hay referencia; el frontend debe mostrarlo como "Sin referencia".
- **Batch 122x6 puede ser pesado:** preferir inferencia offline + resultados cacheados (`npm run benchmark`, `npm run lote`).
- **"Físicamente plausible" debe demostrarse con evidencia visual y fallos documentados**, no solo declararse. El backend ya reconoce límites: en huecos grandes puede perderse la forma de granos o el período de redes.
- **Declarar en la demo qué datos son sintéticos** (campo `synthetic` en las respuestas).

## Fases de desarrollo (con gates)

### Fase 0 — Setup y contrato (completada)
- [x] Repo y frontend base (React + Vite).
- [x] Documentación base (`README.md`, `AGENTS.md`).
- [x] Definición de fases y MVP.
- [x] Congelar contrato API (request/response) y mock.
- [x] Generador reproducible de 6 máscaras (backend, con semilla).
- [ ] Validar formato del dataset oficial (cuando se incorpore).
**Gate:** front y back conectados de punta a punta con mock → backend listo; falta el lado frontend.

### Fase 1 — MVP punta a punta (en curso)
- [x] Front: limpiar plantilla y crear layout base.
- [x] Front: integrar el cliente `microrestore.ts` con la API real (sin mocks).
- [x] Front: flujo de entrada (muestra del catálogo o upload + tipo de máscara + porcentaje + semilla).
- [x] Front: paneles (entrada enmascarada, media, std con leyenda de escala, error si hay referencia, máscara).
- [x] Front: estados loading/success/error con reintento.
- [x] Front: métricas, advertencias de confianza y exportación básica (PNG por mapa y JSON).
- [x] Back: baseline con mean + std y `/api/predict` real.
- [x] Back: métricas (RMSE/SSIM/NLL/cobertura/correlación error-std).
**Gate:** se puede elegir caso y ver reconstrucción + incertidumbre en la web. → **Cumplido** (verificado contra el backend local; la revisión visual en navegador la hace el equipo).

### Fase 2 — Núcleo científico y calibración
- [ ] Mejorar fidelidad por modalidad (bordes, periodicidad, granos).
- [ ] Calibrar std con datos reales (cobertura ~68 %/95 %; hoy 70 %/93 % en sintéticos).
- [ ] Identificar fallos por modalidad × máscara.
- [x] Front: "Trust filter" (umbral por percentil de σ; con referencia compara el error de la zona confiable vs descartada).
- [x] Front: curva de calibración observada vs esperada (diagonal y = x) en la pestaña Benchmark.
- [x] Front: diagnóstico error vs σ por imagen (10 grupos por cuantiles de σ frente a la recta gaussiana error ≈ 0,8·σ).
- [x] Front: zoom/pan sincronizado (Ctrl + rueda, arrastrar, doble clic, teclado).
**Gate:** la incertidumbre sube en regiones difíciles y está calibrada cuantitativamente.

### Fase 3 — Evaluación batch y casos de fallo
- [ ] Incorporar las 122 imágenes oficiales (`npm run catalog -- data`) y regenerar benchmark.
- [ ] Inferencia masiva 122×6 y export (mean, std, CSV/JSON) con `npm run lote`.
- [ ] Documentar modos de fallo con ejemplos.
- [x] Front: vista benchmark global (modalidad × máscara) desde `/api/benchmark`.
- [x] Front: galería éxito vs fallo (`Gallery.tsx`, usa `GET /api/cases`, con botón "Abrir en el visor").
**Gate:** benchmark completo y exportable para demo/reporte.

### Fase 4 — Reporte, pulido y demo
- [ ] Write-up corto: arquitectura, calibración de std, métricas, fallos.
- [ ] Demo ensayada (3 min), narrativa visual clara.
- [ ] Reproducibilidad (README/scripts) y video de respaldo.
**Gate:** demo estable + reporte entregado.

## MVP v0 frontend (alcance concreto)

### Incluye (ahora)
- Pantalla única con:
  - panel de entrada: selector de muestra del catálogo (miniaturas por modalidad) **o** upload de imagen, selector de tipo de máscara y porcentaje/semilla, botón "Reconstruir".
  - panel de estado: idle / cargando / error / listo.
  - panel de salida: Entrada enmascarada, Máscara, Reconstrucción (mean), Incertidumbre (std con leyenda de escala), Error (solo si hay referencia).
  - métricas (con "Sin referencia" cuando sean `null`).
  - bloque de "Confianza y advertencias" (texto claro, no técnico; incluir aviso si `synthetic` o `calibrated: false`).
  - botón de descarga (PNG/JSON).
- Sin mocks: se trabaja contra el backend real.
- Diseño claro tipo herramienta científica (prioridad: legibilidad de resultados).

### No incluye (por ahora)
- Autenticación/usuarios.
- Historial de ejecuciones (existe en rutas privadas del backend, pero requiere token).
- Modo `hybrid` / Gemini.
- Entrenamiento de modelo desde la web.
- Editor interactivo de máscaras.

### Flujo MVP (usuario)
1. Elegir una muestra del catálogo o cargar una imagen de microscopía.
2. Seleccionar tipo de dato faltante (6 tipos) y su porcentaje.
3. Presionar "Reconstruir".
4. Ver entrada / máscara / reconstrucción / incertidumbre / error.
5. Leer métricas y advertencias de confianza.
6. Descargar resultado.

## Datos del desafío (referencia)

- 122 imágenes monocromáticas **256x256** (aún no incorporadas al repo).
- Modalidades: AFM Height (21), PFM Amplitude (21), Topography (51), KPFM (10), HAADF-STEM (19).
- 6 tipos de datos faltantes: scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans.
- **Catálogo actual del backend:** 10 imágenes sintéticas (2 por modalidad) en `backend/data-public/pixels/*.npy`.

## Entregables esperados por el desafío

- Imagen reconstruida.
- Mapa de incertidumbre (incluye media reconstruida y desviación estándar por píxel).
- Reconstrucciones físicamente plausibles (paredes de dominios, granos, estructuras periódicas).
- Documento breve con método y limitaciones.

## Enfoque técnico

- **Implementado:** baseline de interpolación clásica con std heurística + mínimo validado internamente (Node.js).
- **Posible siguiente paso (opcional):** U-Net con MC Dropout o ensembles para comparar contra el baseline con las mismas máscaras y semilla.
- Validación: error de reconstrucción + calibración de incertidumbre + revisión de plausibilidad física.
- Demo web: React + TypeScript + Tailwind (frontend) y API Node.js (backend).

## Convenciones de trabajo

- Mantener cambios pequeños y trazables.
- No borrar trabajo ajeno sin revisar.
- Si se cambia una decisión importante (API, estructura, flujo), actualizar este `AGENTS.md` y el `README.md`.
- Backend: ejecutar `npm test` en `backend/` tras cada cambio (no requiere claves).
- Frontend: sin mocks. Si falta una ruta o un dato, anotarlo en `frontend/apis_faltantes.md` (ruta + formato JSON propuesto) en vez de simularlo.
- Frontend: `npm run typecheck`, `npm run lint` y `npm run build` antes de entregar cambios.
- Frontend: solo TypeScript (`.ts`/`.tsx`) y solo clases de Tailwind; los colores salen de los tokens de `index.css` (`ink`, `signal`, `heat`, `violet`). Frío = reconstrucción, cálido = incertidumbre o error. Sin efectos de brillo neón.
- Git: los commits y el push los hace el usuario; el agente no los ejecuta.
- No subir `.env`, `node_modules/` ni `outputs/`.
- Frontend: priorizar una UI clara para uso científico (mostrar incertidumbre y advertencias, no solo la imagen "bonita").

## Próximos pasos sugeridos

1. Backend/equipo: conseguir las 122 imágenes oficiales y las máscaras oficiales, regenerar catálogo y benchmark, validar la calibración de σ con ellas, pasar la URL de Vercel y configurar `ALLOWED_ORIGIN` (ver `frontend/apis_faltantes.md`).
2. Equipo: revisar la interfaz en el navegador (diseño, zoom/pan, filtro de confianza) y reportar ajustes.
3. Redesplegar el backend y probar la web desplegada de punta a punta.
5. Regenerar catálogo y benchmark con las imágenes oficiales y revisar los avisos de calibración.
6. Fase 4: reporte corto, demo de 3 minutos y video de respaldo.

## Referencias

- Repo del desafío: https://github.com/KalininGroup/Mic-hackathon-2025/tree/main/Projects/1.27-trust-the-fill
- Organización: https://github.com/KalininGroup/Mic-hackathon-2025
- Contacto desafío: Aditya Raghavan (araghav@vols.utk.edu)
- Docs internas: `backend/README.md`, `backend/examples/frontend/README.md`
- U-Net paper: https://arxiv.org/abs/1505.04597
