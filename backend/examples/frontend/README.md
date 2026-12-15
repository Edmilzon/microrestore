# MicroRestore 1.1 · Integración del frontend

Copia microrestore.js y microrestore.d.ts juntos en la carpeta src/services de tu front. Funcionan con JavaScript o TypeScript y no requieren instalar librerías. Pide al equipo de backend el dominio de la API. Para trabajar en una misma computadora basta con que el backend esté corriendo en el puerto 3000.

## 1. Cargar muestras, reconstruir y alimentar el dashboard

```js
import { createMicroRestore, pngSrc } from './services/microrestore.js';

const api = createMicroRestore('http://127.0.0.1:3000');
const [catalogo, comparacion] = await Promise.all([api.samples(), api.benchmark()]);
const muestra = catalogo.samples.afm_height[0] ?? Object.values(catalogo.samples).flat()[0];
const resultado = await api.predict({
  sample_id: muestra.id,
  mask_type: 'random_lines',
  mask_params: { percentage: 20, seed: 42 }
});

const vistas = {
  miniatura: muestra.thumbnail,
  entrada: pngSrc(resultado.masked_image),
  reconstruccion: pngSrc(resultado.mean_image),
  desviacion: pngSrc(resultado.std_image),
  error: pngSrc(resultado.abs_error_image),
  mascara: pngSrc(resultado.mask_image)
};

console.table(resultado.metrics);
console.table(comparacion.groups.map(g => ({
  modalidad: g.modality, perdida: g.mask_type, ...g.metrics
})));
const puntos = comparacion.calibration_curve.map(p => ({
  x: p.expected, y: p.observed, sigma: p.sigma
}));
```

Usa las cadenas de vistas como src de cada elemento img. Oculta el panel de error cuando vistas.error sea null. Para la gráfica usa las parejas (x, y) de puntos y la diagonal y = x como referencia. Para mostrar porcentajes multiplica las coberturas por 100. Mantén los valores null como «Sin referencia» o «No definido» según corresponda. No los conviertas a cero.

## 2. Subir imágenes propias

```js
// imagen y mascara son File tomados de input.files[0].
const validacion = await api.predict({
  image: imagen,
  mask_type: 'large_region',
  mask_params: {width: 32, height: 48, x: 25, y: 30}
});

const real = await api.predict({
  image: imagenIncompleta, mask_type: 'custom', mask: mascara
});
```

El cliente usa multipart/form-data al encontrar un archivo. Guarda mask_params como JSON. No fuerces la cabecera Content-Type en multipart porque el navegador genera el delimitador. Si utilizas fetch directamente, también puedes enviar un objeto JSON con image en base64 o como matriz numérica. Hay ejemplos de respuestas completas en respuestas/. Estos ejemplos permiten avanzar sin un servidor activo.

## 3. Contrato de las rutas

### GET /api/samples

Devuelve samples, total, synthetic, width, height y mask_types. Las claves de samples son afm_height, pfm_amplitude, topography, kpfm y haadf_stem. Cada objeto contiene id, name, modality, synthetic y thumbnail. La miniatura es una URL de datos PNG de 72 × 72 lista para usar. Los identificadores se obtienen de esta respuesta y no se deben fijar en el código.

### POST /api/predict

En JSON o multipart, proporciona exactamente una fuente. Usa sample_id del catálogo o image de 256 × 256 de un solo canal. El límite es 3 MiB por solicitud. Se admiten PNG, TIFF de una página y NPY 2D. También se admite una matriz 256 × 256 o 65.536 valores planos por filas. En una matriz JSON los huecos pueden marcarse con null si se adjunta su máscara.

El objeto mask_params admite seed de 0 a 4294967295 y un solo parámetro de pérdida, percentage de 1 a 75 o fraction de 0.01 a 0.75. Los valores predeterminados son 20 % y 42. El porcentaje puede variar por redondeo. missing_fraction indica la fracción real.

| mask_type | Interpretación | Opciones adicionales de mask_params |
|---|---|---|
| scan_lines | Filas distribuidas regularmente | line_width o gap_width en filas |
| random_lines | Líneas al azar | line_width o gap_width en filas |
| large_region | Rectángulo | width o gap_width, height, x, y. Coordenadas desde cero. El área explícita prevalece sobre el porcentaje |
| small_holes | Huecos circulares | radius de 1 a 32 o gap_width como diámetro de 1 a 64 |
| dropped_pixels | Píxeles sueltos | Sin otros parámetros |
| early_stop | Últimas filas del barrido | Sin otros parámetros |
| custom | Máscara de 256 × 256 | Envía mask fuera de mask_params. Usa 0 para observado y 1 o blanco para faltante |

En una máscara propia con imagen subida el servicio asume que se desconoce la referencia. Para evaluar una imagen completa con tu propia máscara indica has_ground_truth: true. Si tienes la referencia aparte, adjúntala como ground_truth y comprueba que coincide con todos los valores visibles. Con muestras del catálogo se conoce el original. El cálculo oculta los valores de prueba antes de reconstruir.

- La respuesta contiene masked_image, mean_image, std_image, mask_image y, solo con referencia, abs_error_image. El formato predeterminado es PNG en base64 puro. La función pngSrc agrega el prefijo. Las vistas de desviación y error usan colores cálidos para los valores más altos. En la máscara los huecos son blancos.
- Con format: 'matrix' obtendrás matrices normalizadas a [0, 1] de 256 × 256, redondeadas a seis decimales. Los huecos de la entrada se muestran en cero. Identifícalos mediante mask_image. Para recuperar unidades usa min + valor × (max − min) con scales[nombreDelMapa]. Las matrices del frontend están pensadas para visualización. Para conservar precisión completa usa el ZIP de la API privada.
- metrics contiene rmse, ssim, nll, coverage_1sigma, coverage_2sigma y error_std_corr. La evaluación se centra en píxeles ocultos. SSIM usa ventana gaussiana 11 × 11 de desviación 1,5. NLL es la media gaussiana en logaritmos naturales con un valor mínimo sigma_floor para evitar dividir por cero. Puede ser negativa. La correlación de Pearson entre error absoluto y desviación puede ser indefinida. Las coberturas son fracciones en [0,1] calculadas sin el mínimo de NLL. Sin referencia, las seis métricas son null y la curva queda vacía.
- El modelo local se ejecuta en el backend sin consultar servicios externos y sin guardar el archivo en el historial. La opción experimental hybrid requiere autorización de servidor y consentimiento, y puede consumir cuota de Gemini. El cliente de navegador solo está diseñado para el modo local.

### GET /api/benchmark

Devuelve groups, metrics, valid_counts, sample_count, case_count, generated_at, synthetic, mask_params, method y calibration_curve. Cada grupo tiene modality, mask_type, count, metrics, valid_counts y calibration_curve. Cada caso aporta el mismo peso al promedio y se excluyen valores indefinidos. Cada punto tiene sigma, expected y observed. La curva global tiene 13 puntos entre 0 y 3 desviaciones. El informe se precalcula con el método local, fracción 0.20 y semilla 42. Las comparaciones de RMSE y NLL dependen de la escala de cada modalidad. Los resultados de demostración son sintéticos.

## 4. Publicar dos repositorios

Cambia la base del cliente por el dominio HTTPS del backend. En el proyecto del backend configura ALLOWED_ORIGIN con el origen exacto del frontend. Ejemplo de valor válido con dos orígenes separados por coma.

```dotenv
ALLOWED_ORIGIN=https://mi-front.vercel.app,http://localhost:5173
```

Al guardar una variable nueva en Vercel vuelve a desplegar el backend. De forma predeterminada, las tres rutas de demostración son públicas. Para hacerlas privadas configura FRONT_PUBLIC=false y usa un proxy de servidor con el token. No coloques DATABASE_URL, API_TOKEN ni GEMINI_API_KEY en el código del navegador o en variables VITE_ o NEXT_PUBLIC_. CORS limita lo que pueden leer los navegadores y no autentica a un usuario.

Un error HTTP incluye un campo error. El cliente lanza una excepción con message y status. Las causas habituales son parámetros incorrectos (400), acceso privado (401), origen no permitido (403), muestra desconocida (404), carga muy grande (413), formato incorrecto (415) e imagen incompatible (422).
