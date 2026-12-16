# MicroRestore AI

Reconstrucción de imágenes de microscopía con **incertidumbre por píxel en la que se puede confiar**.
Reto **1.27 — Trust the Fill: Uncertainty-Aware Inpainting of AFM, PFM, KPFM and STEM Images** (Microscopy Hackathon, Kalinin Group / UTK).

- **Demo web:** https://microrestore-frontend.vercel.app
- **API:** https://microrestore-backend.vercel.app (`/api/health`)
- **Write-up (inglés):** [WRITEUP.md](WRITEUP.md) · **Resultados detallados:** [RESULTADOS_OFICIALES.md](RESULTADOS_OFICIALES.md) · **Guion de demo:** [DEMO.md](DEMO.md)

## Qué hace

Los microscopios de barrido pierden datos: líneas saltadas, escaneos detenidos, huecos por suciedad o cambios de punta. MicroRestore rellena lo que falta y, para cada píxel rellenado, da una **desviación estándar (σ)** que dice cuánto confiar en él. Los píxeles medidos nunca se modifican.

## Resultados oficiales

Las 122 imágenes enmascaradas del reto (AFM height 21, PFM amplitude 21, topography 51, KPFM 10, HAADF-STEM 19; 6 tipos de máscara) se puntuaron en el servidor oficial, que guarda la referencia oculta:

| método | NRMSE ↓ | SSIM ↑ | Pearson ↑ | CRPS ↓ | Error de calibración ↓ | Cobertura 90 % (ideal 0,90) |
|---|---|---|---|---|---|---|
| v1 interpolación local + σ calibrada | 0,061 | 0,689 | 0,747 | 0,0335 | 0,039 | 0,892 |
| **v2 structured (final)** | **0,057** | **0,698** | **0,778** | **0,0311** | **0,036** | **0,889** |

Peor caso: escaneo detenido (`cutoff`), donde el método predice la continuación y su σ crece con la distancia. Detalle y modos de fallo en [WRITEUP.md](WRITEUP.md).

## Método (resumen)

- **v1:** mezcla de cuatro interpoladores clásicos (direccional por bordes, lineal, dos promedios locales). La σ sale de su dispersión más la distancia al dato medido, y se **calibra por imagen** ocultando píxeles medidos con la misma forma que la máscara real.
- **v2 `structured`:** cada imagen elige su estrategia por validación interna:
  - escaneo detenido → predictor autorregresivo o lineal 2D a lo largo del barrido, con σ empírica según la distancia a la última línea;
  - huecos → relleno en Fourier (continúa redes y texturas periódicas) mezclado con v1.
- **Sin redes neuronales** y sin leer nunca los valores ocultos.

## Estructura

```text
microrestore/
├── frontend/   React 19 + Vite 8 + TypeScript + Tailwind 4 (web de demo)
├── backend/    API REST en Node.js (Vercel) + algoritmos + scripts de evaluación
│   ├── algorithms/inpainting.js   v1: interpolación y σ
│   ├── algorithms/calibration.js  calibración de σ por validación interna
│   ├── algorithms/structure.js    v2: cutoff (AR/2D) + relleno Fourier
│   ├── scripts/official.js        descarga, reconstruye y puntúa en el servidor oficial
│   └── scripts/export-official.js exporta mean/std/PNG por imagen
├── output/imagenes_oficiales/     las 122 imágenes + nuestra media y σ (generado, ~140 MB)
├── WRITEUP.md                     informe corto en inglés (método y fallos)
├── RESULTADOS_OFICIALES.md        tablas completas en español
├── DEMO.md                        guion de la demo de 3 minutos
└── AGENTS.md                      contexto vivo del proyecto
```

## Cómo ejecutarlo

Requisitos: Node.js 24 o 26.

**Backend (API local en http://127.0.0.1:3000):**

```powershell
cd backend
npm ci
npm start
```

**Frontend (http://localhost:5173):**

```powershell
cd frontend
npm ci
npm run dev
```

El frontend usa `VITE_API_URL` (ver `frontend/.env.example`; por defecto la API local).

**Evaluación oficial y exportación (desde `backend/`):**

```powershell
npm run official -- --structured
```

```powershell
npm run official:export
```

**Comprobaciones:**
- `npm test` en `backend/` (63 tests);
- `npm run typecheck`, `npm run lint` y `npm run build` en `frontend/`.

## API

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/samples` | Catálogo de muestras de demostración (sintéticas) con miniatura |
| POST | `/api/predict` | Reconstrucción + σ + métricas. `method`: `local` o `structured`; `format`: `base64`, `matrix` o `both`; admite imagen y máscara propias |
| GET | `/api/benchmark` | Métricas agregadas por modalidad × máscara (muestras sintéticas) |
| GET | `/api/cases` | Mejores y peores casos para la galería |
| GET | `/api/health` | Estado del servicio |

Contrato y tipos: `frontend/src/services/microrestore.ts` y `backend/examples/frontend/README.md`.

## La web

- Elegir una muestra o subir una imagen (PNG/TIFF/NPY 256×256), con máscara generada (6 tipos) o propia.
- Ver entrada, media, σ, error y máscara con zoom sincronizado.
- Revisar métricas, avisos de confianza, el filtro por σ y el diagnóstico de error frente a σ.
- Consultar el benchmark y la galería de aciertos y fallos.
- Descargar PNG y JSON.

Las muestras de la web son **sintéticas** (las imágenes oficiales no incluyen referencia completa). Los resultados oficiales están arriba y en `output/`.

## Equipo

- Frontend: Edmilzon.
- Backend y algoritmo: Juan Diego Romero.

Contacto del reto: Aditya Raghavan (UTK), araghav@vols.utk.edu.

## Nota

Las reconstrucciones son **estimaciones**, no mediciones. Úsalas junto con su σ: donde σ es alta, el método está adivinando.
