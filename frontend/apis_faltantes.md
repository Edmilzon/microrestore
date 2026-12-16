# Integración del visor y el servidor

## Implementado

- El catálogo contiene 122 mediciones y las máscaras del reto. El frontend carga las miniaturas integradas y, si faltan, consulta `GET /api/samples?collection=official`.
- `POST /api/predict` admite el ID del reto o una imagen propia. La petición con `format: "both"` devuelve PNG y matrices normalizadas. El visor solicita `method: "structured"`. La respuesta indica la estrategia y si se aplicó calibración interna. Las métricas se calculan únicamente con una referencia disponible.
- La carga permite elegir modalidad, máscara generada o archivo de máscara binaria alineado. Se admiten fotos a color y NPY con datos faltantes.
- `GET /api/benchmark` describe la validación local sobre una reserva del 10 % de las mediciones por muestra. La galería consulta `GET /api/cases` con orden, límite, modalidad y tipo de máscara. El error se conoce solo en la reserva. Al abrir una muestra en el visor se utilizan sus mediciones originales.
- El cálculo externo del equipo está documentado en [RESULTADOS_OFICIALES.md](../RESULTADOS_OFICIALES.md). [WRITEUP.md](../WRITEUP.md) describe las estrategias y su evaluación. El comando `npm run official -- --structured` del backend se comunica con el servidor externo.

## Verificar en producción

- Desplegar primero la API de `backend/`. Verificar `method: "structured"`, `format: "both"` y `/api/cases` antes de actualizar el frontend. La versión anterior podía devolver 400 o 404 en estas peticiones.

- Confirmar el repositorio, la rama, el directorio raíz y el commit publicado de cada proyecto de Vercel.
- Revisar `VITE_API_URL` en el frontend y `ALLOWED_ORIGIN` en el backend. Abrir el catálogo, subir una imagen y comprobar la galería y el benchmark.
- Verificar la respuesta combinada en producción y los archivos de cada función. El backend debe incluir los NPY para `api/predict.js` y `api/cases.js`.
