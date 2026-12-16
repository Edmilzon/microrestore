# MicroRestore · Reto 1.27

MicroRestore reconstruye mediciones de microscopía y estima la incertidumbre en cada píxel faltante. La aplicación abre el catálogo del reto **Trust the Fill**. Desde el inicio se ven las 122 muestras con su máscara original. También puedes subir un archivo propio.

## Integración

La aplicación combina la colección oficial con el visor, la galería y la calibración de incertidumbre. La pestaña **Galería** selecciona casos por su RMSE normalizado en mediciones reservadas y abre la muestra original en el visor. El error sobre los píxeles que faltaban desde el principio se evalúa en el servidor externo. Consulta los [resultados oficiales registrados por el equipo](RESULTADOS_OFICIALES.md).

Para actualizar Vercel comprueba que el proyecto de cada servicio se vincule al repositorio y la rama que reciben los cambios. Las claves de producción deben permanecer en la configuración de Vercel. Evita incluir `.env`, archivos ZIP, respaldos o dependencias en el commit.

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

## Créditos y documentación

Frontend de Edmilzon con React, TypeScript, Vite y Tailwind. API y algoritmo de Juan Diego Romero con Node.js. Consulta el [backend](backend/README.md), el [frontend](frontend/README.md) y el [contexto del equipo](AGENTS.md). La guía en `output/` corresponde a la planificación inicial.

Datos del [reto 1.27 de KalininGroup](https://github.com/KalininGroup/2026_ML_for_Microscopy/tree/main/1.%20Data%20Analysis%20%26%20Reconstruction/1.27_Trust%20the%20Fill%20-%20Uncertainty-Aware%20Inpainting%20of%20AFM%2C%20PFM%2C%20KPFM%20and%20STEM%20Images), obtenidos del [servidor de evaluación](https://huggingface.co/spaces/adityaraghavan98/mic-hackathon-1.27-scoring). Los organizadores conservan las imágenes completas de referencia.
