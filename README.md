# MicroRestore AI

Reconstrucción de imágenes de microscopía con **incertidumbre por píxel en la que se puede confiar**.
Reto **1.27 — Trust the Fill: Uncertainty-Aware Inpainting of AFM, PFM, KPFM and STEM Images** (Microscopy Hackathon, Kalinin Group / UTK).

- **Demo web:** https://microrestore-frontend.vercel.app
- **API:** https://microrestore-backend.vercel.app (`/api/health`)
- **Write-up (inglés):** [WRITEUP.md](WRITEUP.md) · **Resultados detallados:** [RESULTADOS_OFICIALES.md](RESULTADOS_OFICIALES.md) · **Guion de demo:** [DEMO.md](DEMO.md)

## Integración

La aplicación combina la colección oficial con el visor, la galería y la calibración de incertidumbre. La pestaña **Galería** selecciona casos por su RMSE normalizado en mediciones reservadas y abre la muestra original en el visor. El error sobre los píxeles que faltaban desde el principio se evalúa en el servidor externo. Consulta los [resultados oficiales registrados por el equipo](RESULTADOS_OFICIALES.md).

El visor solicita el método `structured` tanto para las 122 muestras como para archivos propios. Conserva la máscara de cada imagen del reto. La galería y el benchmark comparan la interpolación local sobre el 10 % de las mediciones reservadas. La API sigue usando `local` si se omite `method`.

Las claves de producción deben permanecer en la configuración de Vercel. Evita incluir `.env`, archivos ZIP, respaldos o dependencias en el commit.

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

## Publicación automática

Cada push a `main` inicia [el flujo de producción](.github/workflows/microrestore.yml). GitHub Actions prueba ambos proyectos y publica primero la API. Después de comprobar el catálogo, la galería y el benchmark, publica la web. Consulta [las ejecuciones](https://github.com/Edmilzon/microrestore/actions/workflows/microrestore.yml) para ver el resultado. Los cambios guardados solo en tu PC todavía no se publican.

Vercel concede acceso temporal mediante OIDC a este flujo y a los dos proyectos de MicroRestore. Mantén los secretos del servidor en Vercel. Evita desplegar desde repositorios antiguos que aún estén vinculados a los mismos dominios.

## Desplegar en Vercel

Configuración para el repositorio con ambas carpetas. Utiliza los dos proyectos existentes y escribe las rutas sin espacios ni tabulaciones.

| Proyecto | Root Directory | Configuración |
| --- | --- | --- |
| microrestore-backend | `backend` | Node.js 24, preset Other. Conserva `vercel.json` y las funciones en `api/`. |
| microrestore-frontend | `frontend` | Vite, instalación `npm ci`, compilación `npm run build`, salida `dist`. |

| Proyecto | Variable de Production | Valor para los dominios actuales |
| --- | --- | --- |
| Backend | `ALLOWED_ORIGIN` | `https://microrestore-frontend.vercel.app` |
| Backend | `FRONT_PUBLIC` | `true` para las cuatro rutas públicas de la interfaz |
| Frontend | `VITE_API_URL` | `https://microrestore-backend.vercel.app` como Config, sin añadir `/api` |

Conserva los secretos existentes del backend. Para las rutas privadas configura `API_TOKEN` de al menos 32 caracteres solo en el servidor. Puedes generar uno con `npm run token` desde `backend/`. Si cambias una variable, vuelve a desplegar el proyecto correspondiente.

### Comprobar el despliegue

1. Cuando el backend esté en **Ready**, abre [el catálogo del reto](https://microrestore-backend.vercel.app/api/samples?collection=official). El JSON debe mostrar `"collection":"official"` y `"total":122`. Si devuelve 10, revisa qué repositorio, carpeta y commit se desplegaron en el backend.
2. Abre [MicroRestore](https://microrestore-frontend.vercel.app/), elige **Reto 1.27**, cambia la modalidad y pulsa **Reconstruir**. Deben aparecer entrada, máscara, media e incertidumbre.
3. En **Subir archivo** prueba una imagen propia en PNG, JPG, WebP o TIFF. Puede tener color, paleta o transparencia. El servidor ajusta estas imágenes a gris y 256 × 256 sin recortar. Máximo 3 MiB y 16 777 216 píxeles, una imagen estática. Los NPY deben ser de 256 × 256 y pueden tener huecos marcados con NaN.
4. Las vistas PNG del paquete anterior se reconocen por su contenido en navegadores con Web Crypto. Cuando hay coincidencia exacta, la app abre las mediciones originales aunque cambies el nombre del PNG. Si editaste la imagen, elige la muestra directamente en **Reto 1.27**.
5. La pestaña **Benchmark** muestra 122 casos. En cada imagen se oculta temporalmente el 10 % de los píxeles medidos y se evalúa el resultado en esos puntos. La puntuación oficial requiere el evaluador del reto.

## Probar en local

Con Node.js 24 y npm, abre dos terminales en la raíz del proyecto. Los datos vienen incluidos y se leen desde disco. Puedes probar las rutas públicas sin credenciales.

**Terminal del backend**

```powershell
cd backend
npm ci
npm test
npm start
```

**Terminal del frontend**

```powershell
cd frontend
npm ci
npm run typecheck
npm run lint
npm run build
npm run dev
```

Abre la dirección local que indique Vite. Por defecto la interfaz llama a `http://127.0.0.1:3000`. Si existe una configuración local previa, comprueba `VITE_API_URL` y `ALLOWED_ORIGIN`.

## Datos y evaluación

| Modalidad | Directorio en `backend/reto-127/pares/` | Muestras |
| --- | --- | ---: |
| AFM Height | `afm_height/` | 21 |
| PFM Amplitude | `pfm_amplitude/` | 21 |
| Topography | `topography/` | 51 |
| KPFM | `kpfm/` | 10 |
| HAADF-STEM | `stem/` | 19 |
| **Total** | | **122** |

Cada entrada incluye una matriz de 256 × 256 con mediciones parciales y su máscara fija. La referencia completa permanece en el servidor del reto. Por eso la interfaz oculta el error y las métricas cuando faltan los valores reales. La incertidumbre es una estimación que aún requiere calibración independiente.

La interfaz guarda las miniaturas en `frontend/public/reto-127/index.json` y puede mostrarlas antes de consultar la API. Las reconstrucciones y la carga de archivos requieren el backend actualizado. Para exportar media y desviación en la escala de las mediciones ejecuta `npm run export:official` desde `backend/`. Las predicciones se guardan localmente. El envío al evaluador es un paso separado.

## Evaluación y exportación

El equipo incorporó en `output/imagenes_oficiales/` las entradas enmascaradas, las predicciones y los paneles de las 122 muestras. La aplicación lee el catálogo de `backend/reto-127/`. La web no necesita que vuelvas a generar los paneles.

| Comando en `backend/` | Función |
| --- | --- |
| `npm run export:official` | Calcula la referencia local por interpolación y guarda matrices NPY en `backend/outputs/reto-127/`. |
| `npm run official -- --structured` | Descarga las entradas, calcula y envía las predicciones al evaluador externo. Ejecutar solo para repetir la evaluación. |
| `npm run official:export` | Usa los archivos de la evaluación para regenerar los paneles de `output/imagenes_oficiales/`. Acepta otro destino. |

## API

| Método | Ruta | Función |
| --- | --- | --- |
| GET | `/api/samples` | 122 muestras agrupadas por modalidad con sus miniaturas |
| POST | `/api/predict` | Reconstrucción y σ. El visor usa `method: "structured"` y `format: "both"` para recibir PNG y matrices. |
| GET | `/api/benchmark` | Validación sobre píxeles medidos y reservados |
| GET | `/api/cases` | Mejores y peores casos para la galería |
| GET | `/api/health` | Estado del servicio |

El visor sincroniza el zoom y permite filtrar por σ. El mapa de error y el diagnóstico de error frente a σ requieren referencia. Consulta los tipos de `frontend/src/services/microrestore.ts` y los [ejemplos](backend/examples/frontend/README.md).

## Créditos y documentación

Frontend de Edmilzon con React, TypeScript, Vite y Tailwind. API y algoritmo de Juan Diego Romero con Node.js. Consulta el [backend](backend/README.md), el [frontend](frontend/README.md) y el [contexto del equipo](AGENTS.md). Contacto del reto en UTK, Aditya Raghavan (araghav@vols.utk.edu).

Datos del [reto 1.27 de KalininGroup](https://github.com/KalininGroup/2026_ML_for_Microscopy/tree/main/1.%20Data%20Analysis%20%26%20Reconstruction/1.27_Trust%20the%20Fill%20-%20Uncertainty-Aware%20Inpainting%20of%20AFM%2C%20PFM%2C%20KPFM%20and%20STEM%20Images), obtenidos del [servidor de evaluación](https://huggingface.co/spaces/adityaraghavan98/mic-hackathon-1.27-scoring). Los organizadores conservan las imágenes completas de referencia.
