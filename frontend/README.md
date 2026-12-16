# MicroRestore · Interfaz del reto 1.27

La interfaz está hecha con React, TypeScript, Vite y Tailwind. Para probarla inicia el backend, ejecuta `npm ci` y `npm run dev` desde esta carpeta y abre la dirección que indica Vite. La URL predeterminada de la API local es `http://127.0.0.1:3000`. Para producción configura `VITE_API_URL` con el dominio del backend.

## Elegir una muestra

**Reto 1.27** abre directamente las 122 muestras. Usa el selector de modalidad y los botones Anterior y Siguiente para navegar. La app lee `public/reto-127/index.json`. Si ese recurso falta, consulta `GET /api/samples?collection=official` y verifica que el catálogo tenga las cinco modalidades completas. **Reconstruir** envía el identificador al servidor, que usa las matrices originales. Las zonas azules de la miniatura representan valores faltantes.

## Subir archivo

La aplicación admite archivos de hasta 3 MiB. Las imágenes PNG, JPEG, TIFF y WebP deben ser estáticas, de una página y tener como máximo 16 777 216 píxeles. La API convierte las fotos a escala de grises y las ajusta a 256 × 256 sin recortes. Rellena márgenes y transparencias con negro. Para análisis cuantitativo conviene conservar la matriz original de 256 × 256 en NPY o un PNG/TIFF monocanal de ese tamaño. Si el NPY contiene NaN, se reconstruyen sus huecos. Para archivos completos se elige el patrón de pérdida.

Los 122 PNG originales de la carpeta `vistas/` del paquete de imágenes se reconocen por SHA-256 en navegadores con Web Crypto. La interfaz comprueba localmente el archivo contra `public/reto-127/vistas.json`. Una coincidencia exacta abre la muestra del catálogo y evita tomar el azul de la vista previa por una medición. Un nombre coincidente por sí solo permite sugerir la muestra. Los archivos modificados o recomprimidos se tratan como imágenes propias si el usuario continúa con la carga.

## Verificar

Ejecuta `npm run typecheck`, `npm run lint` y `npm run build`. Comprueba que `dist/reto-127/` contenga los dos JSON. La pestaña Benchmark describe una validación local sobre mediciones reservadas. Consulta las [instrucciones del proyecto](../README.md).
