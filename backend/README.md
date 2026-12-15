# MicroRestore · Reto 1.27

Backend de microscopía con JavaScript, Node.js 24 o 26, API REST, Neon PostgreSQL y Vercel. Funciona sin FastAPI. Hay una demo local sin claves, un modo para guardar datos en Neon y dos funciones opcionales de Gemini. Este ZIP contiene el backend, clientes de prueba y ejemplos. La página principal de la API no es una aplicación gráfica.

## Conectar tu frontend con la versión 1.1.0

Si ya tienes el backend anterior, conserva .env, .git y cualquier cambio propio. Copia el contenido actualizado dentro de tu carpeta backend, al mismo nivel que package.json. Incluye data-public/ al subir los cambios. No anides una segunda carpeta backend. La estructura de Neon no cambia.

Desde esa carpeta ejecuta lo siguiente en PowerShell.

```powershell
npm ci
npm run demo:front
npm start
```

La demo abre un servidor temporal, prueba las tres solicitudes y guarda cinco vistas PNG y las respuestas JSON en outputs/frontend/. Al iniciar npm start deja la terminal abierta y comprueba http://127.0.0.1:3000/api/samples en el navegador. Si ya ocupas el puerto 3000, antes de npm start ejecuta $env:PORT=3001 y cambia el puerto en el cliente.

| Función del frontend | Ruta | Datos |
|---|---|---|
| Selector de imágenes | GET /api/samples | 5 modalidades y miniaturas. La demo tiene 10 imágenes sintéticas |
| Visor | POST /api/predict | Imagen enmascarada, media, desviación, máscara y error cuando hay referencia. Seis métricas |
| Dashboard | GET /api/benchmark | 30 grupos, 60 casos y curva de calibración global de 13 puntos para el catálogo incluido |

Comparte **examples/frontend/** con tu compañero. Allí están el cliente listo para importar, las declaraciones TypeScript, tres JSON de ejemplo, una colección de Postman y el contrato. No necesita tus claves. Para publicar en dominios diferentes configura ALLOWED_ORIGIN en el backend de Vercel con la URL del frontend. Consulta [la guía de integración](examples/frontend/README.md).

### Sustituir las imágenes sintéticas

Para un catálogo real organiza archivos monocanal completos de 256 × 256 en data/afm_height, data/pfm_amplitude, data/topography, data/kpfm y data/haadf_stem. Los formatos son PNG, TIFF o NPY. El generador toma hasta 180 referencias y un máximo de 4 MiB por archivo. Usa solo archivos que tengas autorización de publicar. Las muestras del catálogo se pueden reconstruir y consultar desde el navegador. Las imágenes privadas de Neon quedan fuera del catálogo.

```bash
npm run catalog -- data
npm run benchmark
npm test
```

Las dos primeras órdenes reemplazan el catálogo y el informe de data-public/. Incluye los cambios de esa carpeta en el siguiente despliegue y reinicia el servidor. Para restaurar las diez muestras incluidas ejecuta npm run catalog sin argumentos y vuelve a ejecutar npm run benchmark. Los JSON de examples/frontend/respuestas/ son ejemplos fijos de la demo. Para obtener nuevos ejemplos usa npm run demo:front. Las seis máscaras locales aproximan el problema del hackathon y deben contrastarse con el protocolo oficial.

## 1 · Ver un resultado ahora

En Windows instala [Node.js 24 o 26](https://nodejs.org/), extrae el ZIP completo en una carpeta con permiso de escritura y haz doble clic en **PROBAR_WINDOWS.bat**. La primera instalación necesita Internet. También puedes abrir la carpeta donde está package.json en VS Code y usar la terminal.

```bash
npm ci
npm run demo
```

El comando levanta temporalmente una API privada en tu equipo, solicita una imagen sintética, oculta líneas, reconstruye y extrae el ZIP de resultados. Después apaga el servidor. Aunque tengas Neon configurado, esta demo sin --url usa memoria y no escribe allí. Si outputs/demo ya tiene archivos, revisa la subcarpeta cuyo identificador muestra la terminal.

| Entrada con huecos | Media estimada | Incertidumbre |
|:--:|:--:|:--:|
| ![Entrada](examples/resultado/input.png) | ![Media](examples/resultado/mean.png) | ![Incertidumbre](examples/resultado/uncertainty.png) |

Los mapas de arriba se generaron con una superficie matemática, semilla 42 y 20 % de líneas aleatorias. En examples/resultado puedes verlos antes de instalar. Para ver el procedimiento de despliegue abre **DEPLOY.md**.

## 2 · Prueba con tus imágenes

Usa imágenes de un canal, exactamente 256 × 256. Se admiten PNG, TIFF de una página y NPY numérico 2D. La API acepta hasta 3 MiB por solicitud. Para conservar intensidades científicas usa NPY. La muestra de Gemini se convierte a gris de 8 bits y 256 × 256. Las imágenes propias mantienen su escala numérica.

**Si tienes una referencia completa**, la API puede simular pérdidas y comparar la reconstrucción con el original.

```bash
npm run demo -- --image examples/referencias/lattice.png --type small_holes --fraction 0.2 --seed 42 --out outputs/red
```

**Si ya te faltan datos**, entrega una máscara de idéntico tamaño. En la máscara el negro o cero indica observado y cualquier valor positivo indica faltante. El NPY de entrada puede contener NaN solo dentro de los huecos. La existencia de un cero en la imagen original no implica que falte una medición.

```bash
npm run demo -- --image examples/incompleta/input.npy --mask examples/incompleta/mask.png --out outputs/real
```

Con máscara propia se desconoce el error real. MAE, RMSE, PSNR y cobertura quedan en null. El ZIP omite referencia y error.

**Para evaluar en lote** coloca referencias completas en una sola carpeta, agrupadas por modalidad si quieres. Usa como salida una carpeta vacía. El procesamiento recorre sus seis variantes sin servicios externos.

```bash
npm run lote -- examples/referencias outputs/lote --solo-metricas
```

Quita --solo-metricas para guardar mean.npy, uncertainty.npy y mask.npy por prueba. La fracción de prueba es 0.2 y la semilla es 42. Para 122 referencias y seis máscaras, las matrices sin comprimir necesitan alrededor de 780 MiB. El paquete incluye tres referencias sintéticas y el CSV de las 18 pruebas. No incluye las 122 imágenes oficiales.

## 3 · Probar Gemini

Configura GEMINI_API_KEY siguiendo DEPLOY.md. Cada opción puede generar un cargo en la cuenta de Google. Por defecto el algoritmo trabaja en tu equipo. Los dos comandos siguientes hacen cosas distintas.

```bash
npm run demo -- --gemini --prompt "Topografía AFM sintética de granos irregulares" --out outputs/generada
npm run demo -- --image examples/referencias/grains.png --hybrid --out outputs/hibrida
```

- **--gemini** solicita una referencia sintética, oculta parte de sus datos y la reconstruye con el método local.
- **--hybrid** autoriza el envío a Google de una vista de la imagen con los huecos en negro y su máscara. Se utiliza la sugerencia de Gemini únicamente en los huecos, con un peso del 10 %. Si combinas ambas opciones habrá dos solicitudes de imagen.
- Usa únicamente datos que puedas compartir con Google. Si falta una clave o la cuota está agotada, la solicitud dará un error explícito. Las demos de prueba no sustituyen respuestas reales de Google.
- Para comparar los métodos, ejecuta de nuevo el segundo comando sin --hybrid y cambia el destino. Conserva la referencia, el tipo de máscara y la semilla. Para repetir una referencia generada utiliza su reference.npy guardado.

## 4 · API e historial

```bash
npm start
```

Deja esa terminal abierta. Visita http://127.0.0.1:3000/api/health o importa **examples/MicroRestore.postman_collection.json** en Postman. En otra terminal ejecuta el siguiente comando para probar el servidor que está corriendo.

```bash
npm run demo -- --url http://127.0.0.1:3000
```

El archivo **API.md** detalla todas las rutas y campos. Si DATABASE_URL está configurada, npm start conserva el historial en Neon. Sin ella, en desarrollo local se guardan temporalmente hasta 30 imágenes, 60 máscaras y 30 reconstrucciones. Al cerrar el proceso se borra la memoria. Las rutas privadas de historial requieren Neon y un token en Vercel. Las tres rutas nuevas de demostración funcionan en forma independiente. Descarga los ZIP que quieras conservar antes de borrar una imagen.

## 5 · Dónde programar

| Carpeta | Contenido |
|---|---|
| api/ | Once funciones REST que ejecuta Vercel |
| config/ y models/ | Conexión con Neon, consultas SQL y memoria de prueba |
| controllers/ | Manejo de las peticiones HTTP |
| services/ | Carga, reconstrucción, Gemini y exportación ZIP |
| algorithms/ | Máscaras, interpolación, estimación de incertidumbre y métricas |
| utils/ | Validación, formatos de imagen, autorización y respuestas |
| database/ | schema.sql para las cuatro tablas y seed.sql opcional |
| scripts/ | Demo, lote, inicialización de Neon y generación de token |
| tests/ | Pruebas automáticas con node:test |
| examples/ | Archivos de prueba, salidas y colección Postman |

Para cambiar el algoritmo empieza en algorithms/inpainting.js. Para ajustar el cálculo de la incertidumbre abre algorithms/uncertainty.js. El módulo services/geminiService.js es el único cliente de Google. Ejecuta **npm test** al terminar cada cambio. Las pruebas no requieren claves ni consumen cuota.

## 6 · Método, evaluación y límites

1. Se ocultan las mediciones señaladas antes de normalizar y estimar. Cada píxel visible conserva exactamente su valor en la salida numérica.
2. Se combinan una interpolación que favorece la dirección de menor contraste (55 %), interpolación lineal en cuatro ejes (25 %) y dos promedios locales (15 % y 5 %). El método híbrido combina 90 % de esa media con 10 % de la propuesta de Gemini, acotada al rango visible.
3. La desviación estimada combina la dispersión de los métodos y una penalización según la distancia al dato visible. Con suficiente información se aparta temporalmente cerca del 10 % de las observaciones. El error cuadrático medio de esa prueba interna, agrupado según la dispersión, fija un mínimo para la desviación estimada. En los píxeles medidos se asigna cero porque el modelo no estima ruido instrumental.
4. Cuando hay referencia, el error se calcula únicamente en los huecos. MAE y RMSE menores indican menos error. PSNR usa el rango de la referencia en dB. La cobertura mide la fracción de huecos con error absoluto menor o igual a dos desviaciones. La correlación mide la asociación entre el error absoluto y la desviación. Los indicadores indefinidos se guardan como null.
5. En la muestra sintética de granos, la cobertura fue 94,6 % en líneas aleatorias y 70,9 % en barrido interrumpido. No implica una fiabilidad universal. En huecos grandes puede perderse la forma de un grano o el período de una red. Gemini puede inventar detalles. El mapa necesita validación independiente con imágenes reales.
6. Para la presentación del reto compara los métodos en imágenes separadas por muestra y modalidad, usa las máscaras oficiales cuando estén disponibles e inspecciona bordes, límites de dominio y periodicidad. Declara qué imágenes son sintéticas y qué método produjo cada resultado.

En el ZIP de salida los archivos mean.npy y uncertainty.npy son las matrices 256 × 256 Float64 para análisis. Los PNG se escalan para visualización. El color claro indica mayor incertidumbre dentro de un mismo mapa. results.json incluye los límites de cada escala. No compares colores de dos mapas sin revisar estos valores.
