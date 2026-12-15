# API REST de MicroRestore

La base local es http://127.0.0.1:3000. En Vercel usa tu dominio HTTPS. Para las rutas privadas, envía el encabezado **Authorization** con valor **Bearer TU_TOKEN** si hay API_TOKEN. En Vercel es obligatorio para las rutas privadas. La API devuelve JSON, excepto vistas PNG, descargas ZIP y eliminación sin cuerpo. Los errores se devuelven con un campo error.

## Contrato para el frontend

El contrato de la versión 1.1 y las estructuras exactas de cada respuesta están en [examples/frontend/README.md](examples/frontend/README.md). Las tres rutas siguientes son públicas por defecto. Pueden protegerse con FRONT_PUBLIC=false. Las llamadas a Gemini desde predict siempre requieren un token de servidor y consentimiento.

| Método | Endpoint | Resultado |
|---|---|---|
| GET | /api/samples | Catálogo de imágenes agrupadas por modalidad |
| POST | /api/predict | Reconstrucción en una petición JSON o multipart/form-data. No guarda el historial |
| GET | /api/benchmark | Resultados precalculados por modalidad y tipo de máscara y curva global |

## Rutas de almacenamiento y generación

GET /api/health es público. Los flujos siguientes son para el servidor o un cliente privado del equipo.

Importa examples/MicroRestore.postman_collection.json. El flujo principal guarda los UUID en la colección. La carpeta opcional de Gemini requiere enableGemini=true y puede realizar dos solicitudes de pago. No compartas tokens al exportar.

| Método | Ruta | Entrada o resultado |
|---|---|---|
| GET | /api/health | Consulta del esquema y presencia de la clave de Gemini |
| POST | /api/images | Imagen binaria, JSON con imageBase64 o muestra sintética |
| GET | /api/images | Últimas 30 imágenes con sus metadatos |
| GET | /api/images?id=UUID&format=png | Vista previa. Omite format para obtener los metadatos |
| POST | /api/gemini | Genera una muestra sintética a partir de prompt |
| POST | /api/masks | Genera una máscara o guarda una propia |
| GET | /api/masks?id=UUID | Máscara en PNG. Blanco indica dato perdido |
| POST | /api/reconstruction | Reconstruye y guarda en la base seleccionada |
| GET | /api/reconstruction?id=UUID | Parámetros y enlaces del análisis |
| GET | /api/reconstruction?id=UUID&map=mean | Vista PNG de la media |
| GET | /api/metrics?id=UUID | Métricas de la reconstrucción |
| GET | /api/history | Últimos 30 análisis sin matrices |
| GET | /api/download?id=UUID | ZIP con NPY, PNG y results.json |
| DELETE | /api/images?id=UUID | Borra la imagen y sus dependencias. Responde 204 |

## Cuerpos JSON

Usa Content-Type application/json. En el primer paso escoge una fuente.

```json
{"sample":"grains"}
```

POST /api/images admite grains, lattice y terraces. Para subir un archivo propio envía directamente los bytes del archivo con Content-Type application/octet-stream y opcionalmente X-Filename con el nombre codificado por encodeURIComponent. También se acepta un JSON con name e imageBase64. No incluyas el prefijo data ni saltos de línea.

Para generar una muestra con Google usa POST /api/gemini en lugar del primer paso.

```json
{"prompt":"Textura AFM sintética de una superficie con terrazas escalonadas"}
```

Copia el id obtenido en imageId para POST /api/masks.

```json
{"imageId":"UUID_DE_IMAGEN","type":"random_lines","fraction":0.2,"seed":42}
```

La fracción solicitada va de 0.01 a 0.75. El área real depende de las filas o píxeles elegidos. Los tipos disponibles son scan_lines, random_lines, large_region, small_holes, dropped_pixels y early_stop. Si la imagen ya está incompleta, envía únicamente imageId y maskBase64 con el contenido de una máscara PNG, TIFF o NPY.

Usa el identificador de máscara devuelto en maskId y el de la imagen original en imageId para POST /api/reconstruction.

```json
{"imageId":"UUID_DE_IMAGEN","maskId":"UUID_DE_MASCARA","method":"local"}
```

Para autorizar explícitamente una consulta de edición a Google usa el siguiente cuerpo. La operación transmite la vista enmascarada y la máscara.

```json
{"imageId":"UUID_DE_IMAGEN","maskId":"UUID_DE_MASCARA","method":"hybrid","consent":true}
```

El id devuelto por esta última ruta identifica el análisis para metrics, reconstruction y download. Los valores permitidos de map son input, mask, mean, uncertainty y, cuando existe una referencia completa, reference y error. Descarga el ZIP antes de borrar la imagen.
