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
- [x] Backend Node.js de Juan Diego Romero con 78 pruebas locales.
- [x] El único catálogo público es el del reto 1.27. Se incluye una copia de sus miniaturas en `frontend/public/reto-127/index.json`.
- [x] Cliente y tipos en `frontend/src/services/` y ejemplos de integración en `backend/examples/frontend/`.
- [x] Baseline de reconstrucción con mean + std (interpolación clásica, sin red neuronal).
- [x] Validación local precalculada en `backend/reto-127/benchmark.json`. Un caso por muestra con el 10 % de los valores medidos reservados.
- [x] **MVP v0 del frontend implementado** contra la API real (sin mocks): selector de muestras, subida de imagen, controles de máscara, visor de 5 mapas, métricas, advertencias de confianza y descarga PNG/JSON.
- [x] **Dashboard de benchmark** (pestaña): resumen global, tabla modalidad × máscara con selector de métrica y curva de calibración.
- [x] **Fase 2 del frontend completa:** filtro de confianza, diagnóstico error vs σ y zoom/pan sincronizado entre los 5 mapas (con cruz de píxel compartida).
- [x] **Rediseño visual** oscuro con navbar, hero animado y paleta violeta/cian/naranja (frío = media reconstruida, cálido = incertidumbre), sin efectos neón.
- [x] Verificados el catálogo integrado, el respaldo por API, la subida de archivos, el reconocimiento de vistas y CORS. Queda comprobar el despliegue.
- [x] Galería ordenada por RMSE normalizado en los píxeles reservados. Permite abrir el ID original en el visor y seleccionar modalidad y máscara al subir archivos.
- [x] Incorporadas las 122 mediciones enmascaradas en `backend/reto-127/`. Retirado el catálogo de prueba anterior.
- [x] Los controles para simular máscaras se reservan para los archivos completos. Un NPY con NaN se reconstruye en sus huecos.
- [x] Implementada la calibración interna de σ por geometría. La API informa si el ajuste pudo aplicarse. Se conserva el informe de evaluación del equipo en `RESULTADOS_OFICIALES.md` y su programa `npm run official`.
- [x] El visor usa el método `structured` para la colección y los archivos propios. Usa validación interna para seleccionar el relleno de estructuras periódicas y extrapola los escaneos interrumpidos. El benchmark y la galería mantienen la interpolación local.
- [x] El informe del equipo en `RESULTADOS_OFICIALES.md` compara las dos versiones con la referencia oculta. El programa `npm run official -- --structured` envía resultados al evaluador externo. Ejecutarlo solo si el equipo decide repetir la evaluación.
- [x] El equipo añadió el informe en inglés (`WRITEUP.md`), el guion de la demostración (`DEMO.md`) y los paneles de las 122 mediciones en `output/imagenes_oficiales/`. El comando `npm run official:export` genera esos paneles a partir de la evaluación. `npm run export:official` conserva la exportación local de matrices del catálogo.
- [x] **Validación por máscara y σ calibrada** (respuesta al jurado): protocolo de 714 ejecuciones con las 6 pérdidas y referencias (nearest, linear, biarmónica), modelo σ fuera de muestra (`reto-127/sigma-model.json`), nivel de fiabilidad en `/api/predict` (`reliability`, `reliability_image`), `reto-127/validation.json` en `/api/benchmark` (`masked_validation`) y pestaña «Validación por máscara». Resultados y límites honestos (STEM sigue suavizado, cortes de escaneo difíciles) en `VALIDACION.md`. Backend con 91 pruebas.
- [x] **Dashboard** (primera pestaña del Benchmark, `Dashboard.tsx`): KPIs oficiales, NRMSE por método, calibración, mapa de cobertura, ejemplos (`npm run dashboard:images`) y límites. Guion en `GUIA_VIDEO.md`.
- [x] **Barrido interrumpido mejorado** (`algorithms/shift.js`): traslaciones de la red y AR suavizado como candidatos validados. Sin rayas y con la red STEM continuada; métricas ≈ iguales. Solo en cutoff: en huecos empeoraba y se descartó. Detalle en `CAMBIOS.md`. Backend con 94 pruebas.
- [ ] (Opcional) Modelo ML (U-Net + MC Dropout / ensembles) para comparar con el baseline.
- [x] Actualizada la guía de integración y despliegue en `README.md`.

**Trabajo pendiente**. Revisar en Vercel el nuevo catálogo, la galería y el visor. Los resultados oficiales del equipo se mantienen separados de las métricas locales.

## Estructura del repositorio

```text
microrestore/
├── AGENTS.md              # Contexto vivo para agentes/colaboradores (este archivo)
├── README.md              # Documentación general del proyecto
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
    ├── api/               # 12 funciones REST (una por ruta) que ejecuta Vercel
    ├── algorithms/        # Máscaras, interpolación, inpainting, incertidumbre, métricas, diagnósticos
    ├── services/          # predict, catálogo, benchmark, reconstrucción, Gemini, exportación ZIP
    ├── controllers/       # Manejo HTTP de rutas privadas
    ├── models/ config/    # Neon PostgreSQL o almacenamiento en memoria
    ├── utils/             # Lectura de PNG, TIFF, JPG, WebP y NPY
    ├── public/            # Índice de las rutas del servicio
    ├── reto-127/          # 122 pares de NPY, cinco manifiestos y un índice con miniaturas
    ├── database/          # schema.sql (4 tablas) y seed.sql
    ├── scripts/           # demo, demo:front, lote, catalog, benchmark, init-db, token
    ├── tests/             # node:test (78 pruebas)
    ├── examples/          # Ejemplos de salida, Postman y kit del frontend (examples/frontend/)
    ├── server.js          # Servidor local (solo 127.0.0.1 / localhost)
    ├── vercel.json        # Archivos requeridos por cada función
    └── README.md          # Guía del backend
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
- **Desviación estimada**. Combina dispersión de interpoladores, distancia y un mínimo interno. La calibración `geometry-holdout` desplaza el patrón de ausencia sobre otras mediciones y ajusta la escala de σ cuando hay suficientes datos. La σ en las mediciones es cero.
- **Métricas** (solo en píxeles ocultos y cuando hay referencia): RMSE, SSIM (gaussiana 11×11, σ=1.5), NLL gaussiana, cobertura 1σ y 2σ, correlación de Pearson error-std. Sin referencia son `null` (no convertir a 0).
- **Validación local**. Se ocultan píxeles observados por muestra con semilla fija. El error se calcula solo en la reserva. La puntuación del reto requiere el evaluador externo.

### Comandos útiles (desde `backend/`)
```powershell
npm ci
npm test
npm start            # http://127.0.0.1:3000/api/health
npm run demo:front   # prueba las 3 rutas del frontend y guarda salidas en outputs/frontend/
```

## Contrato API

Usa `POST /api/predict` con `{"sample_id":"afm_height_0000"}`, opcionalmente con `"format":"matrix"`. El resultado incluye `mask_kind` y `has_ground_truth: false`. Se omite el mapa de error y las métricas son nulas.

Base local: `http://127.0.0.1:3000`. Las cuatro rutas del frontend son públicas por defecto (`FRONT_PUBLIC=true`). En producción configurar `ALLOWED_ORIGIN` con la URL del frontend.

| Método | Ruta | Uso en el frontend |
|---|---|---|
| GET | `/api/samples?collection=official` | Reto 1.27, 122 entradas con máscara fija por ID |
| GET | `/api/samples` | 122 muestras agrupadas por modalidad con miniaturas PNG de 96 × 96 |
| POST | `/api/predict` | Visor: reconstrucción + incertidumbre + métricas + curva de calibración. No guarda historial |
| GET | `/api/benchmark` | Dashboard: 30 grupos (modalidad × máscara), métricas agregadas y curva global de 13 puntos |
| GET | `/api/cases` | Galería sobre mediciones reservadas, entre uno y seis casos por petición |
| GET | `/api/health` | Estado del servicio (comprueba Neon; puede avisar aunque las 4 rutas funcionen) |

**Identificadores:**
- Modalidades: `afm_height`, `pfm_amplitude`, `topography`, `kpfm`, `haadf_stem`.
- Máscaras: `scan_lines`, `random_lines`, `large_region`, `small_holes`, `dropped_pixels`, `early_stop`, `custom`.

**Archivos propios**. El formulario multipart acepta `image` con PNG, TIFF, JPEG, WebP o NPY y hasta 3 MiB en archivos. El servidor ajusta las fotos a un lienzo gris de 256 × 256 y conserva las mediciones monocanal compatibles en su resolución nativa de 256 × 256. Una máscara explícita se envía en `mask` con `mask_type: "custom"`. Los huecos NaN de un NPY se detectan automáticamente si falta la máscara. Cuando el usuario selecciona un PNG reconocido por SHA-256 se abre el caso original, con un aviso.

**Integración frontend:**
- El cliente y sus tipos viven en `frontend/src/services/microrestore.ts` (copia adaptada del kit del backend; lanza `ApiError` con `status`). `services/api.ts` crea el cliente con `VITE_API_URL`.
- La interfaz pide PNG y matrices juntos con `format: "both"`. Las matrices normalizadas alimentan las herramientas de incertidumbre con las escalas de la misma respuesta.
- `createMicroRestore(baseUrl)` expone `samples()`, `predict(input)`, `benchmark()`; `pngSrc()` agrega el prefijo `data:image/png;base64,`.
- Para desarrollo inicia la API desde `backend/` con `npm start`. La interfaz permite explorar las miniaturas también mientras la API arranca.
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
- **Evaluación del reto**. Usar `npm run export:official` con una máscara por imagen. El archivo de validación local se regenera con `npm run benchmark`.
- **"Físicamente plausible" debe demostrarse con evidencia visual y fallos documentados**, no solo declararse. El backend ya reconoce límites: en huecos grandes puede perderse la forma de granos o el período de redes.
- Distinguir la evaluación local en mediciones reservadas de la puntuación oficial.

## Fases de desarrollo (con gates)

### Fase 0 — Setup y contrato (completada)
- [x] Repo y frontend base (React + Vite).
- [x] Documentación base (`README.md`, `AGENTS.md`).
- [x] Definición de fases y MVP.
- [x] Congelar contrato API (request/response) y mock.
- [x] Generador reproducible de 6 máscaras (backend, con semilla).
- [x] Validados el formato del dataset oficial, los manifiestos y los 122 pares.
**Comprobación**. La interfaz ya funciona con la API local.

### Fase 1 — MVP punta a punta (implementado)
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
- [ ] Validar y calibrar σ de forma independiente para las distintas modalidades.
- [ ] Identificar fallos por modalidad × máscara.
- [x] Front: "Trust filter" (umbral por percentil de σ; con referencia compara el error de la zona confiable vs descartada).
- [x] Front: curva de calibración observada vs esperada (diagonal y = x) en la pestaña Benchmark.
- [x] Front: diagnóstico error vs σ por imagen (10 grupos por cuantiles de σ frente a la recta gaussiana error ≈ 0,8·σ).
- [x] Front: zoom/pan sincronizado (Ctrl + rueda, arrastrar, doble clic, teclado).
**Gate:** la incertidumbre sube en regiones difíciles y está calibrada cuantitativamente.

### Fase 3 — Evaluación batch y casos de fallo
- [x] Se incorporaron las 122 imágenes enmascaradas con su índice y su máscara asignada.
- [x] `npm run export:official` genera media y desviación estándar en la escala de las mediciones. Pendiente de puntuación externa.
- [ ] Documentar modos de fallo con ejemplos.
- [x] Front: vista benchmark global (modalidad × máscara) desde `/api/benchmark`.
- [x] Galería por modalidad y tipo de máscara con filtros de mejor y peor error local.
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

- 122 imágenes monocromáticas **256 × 256** en `backend/reto-127/pares/`. Para cada ID hay un archivo de medidas parciales y su máscara.
- Modalidades: AFM Height (21), PFM Amplitude (21), Topography (51), KPFM (10), HAADF-STEM (19).
- 6 tipos de datos faltantes: scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans.
- El catálogo del frontend se actualiza mediante `npm run catalog:official` en el backend. El archivo `vistas.json` contiene las huellas de las 122 vistas PNG originales.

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

- GitHub Actions publica ambos proyectos al subir cambios a `main`. El permiso OIDC depende del nombre `.github/workflows/microrestore.yml`, la rama y el repositorio. Si cambia alguno, revisa la política en Vercel. Los tokens se generan durante la ejecución.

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

1. Comprobar los repositorios y las variables de cada proyecto en Vercel antes de desplegar.
2. Equipo: revisar la interfaz en el navegador (diseño, zoom/pan, filtro de confianza) y reportar ajustes.
3. Redesplegar primero el backend y comprobar que admite `method: "structured"`, `format: "both"` y `/api/cases` antes de publicar el frontend.
4. Revisar la galería y el ajuste de incertidumbre en el entorno de producción.
5. Revisar las predicciones del reto y evaluarlas en el servidor oficial si el equipo decide enviarlas.
6. Ensayar la demo de tres minutos con `DEMO.md` y grabar el video de respaldo.

## Referencias

- [Reto y cuaderno](https://github.com/KalininGroup/2026_ML_for_Microscopy/tree/main/1.%20Data%20Analysis%20%26%20Reconstruction/1.27_Trust%20the%20Fill%20-%20Uncertainty-Aware%20Inpainting%20of%20AFM%2C%20PFM%2C%20KPFM%20and%20STEM%20Images)
- [Evaluador del reto](https://huggingface.co/spaces/adityaraghavan98/mic-hackathon-1.27-scoring)
- Contacto desafío: Aditya Raghavan (araghav@vols.utk.edu)
- Documentación interna en `backend/README.md`, `frontend/README.md` y `backend/examples/frontend/README.md`.
- U-Net paper: https://arxiv.org/abs/1505.04597
