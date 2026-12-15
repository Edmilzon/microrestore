# De carpeta local a Vercel

La versión 1.1.0 incluye tres rutas de demostración para el frontend y mantiene independientes las rutas privadas de datos. No incluye credenciales. Antes de empezar instala Node.js 24 o 26, abre la terminal en la carpeta que contiene package.json y ejecuta **npm ci**. Si solo quieres comprobar el algoritmo, ejecuta **npm run demo**. Para conectar servicios sigue estos pasos.

### Si ya tienes el repositorio en GitHub

En Vercel conserva la configuración de Neon y Gemini. Actualiza el código completo, incluida la carpeta data-public, y verifica que Root Directory siga apuntando al directorio que contiene package.json y api/. La versión 1.1 no requiere migraciones adicionales.

Para probar únicamente el contrato del frontend puedes iniciar la API sin credenciales. Las rutas GET /api/samples, POST /api/predict en modo local y GET /api/benchmark no consultan Neon ni generan cargos en Gemini. El procesamiento usa los recursos del alojamiento. En Vercel configura ALLOWED_ORIGIN con el origen de producción del front y vuelve a desplegar. La prueba local admite localhost y 127.0.0.1 sin configurar un origen, salvo que ya hayas fijado ALLOWED_ORIGIN.

Comprueba el despliegue desde una terminal sustituyendo el dominio de ejemplo.

```bash
npm run demo:front -- https://mi-backend.vercel.app
```

Este comando usa las tres rutas públicas. Si configuras FRONT_PUBLIC=false deberás acceder a través de un servidor autorizado. No compartas el token con el navegador. /api/health comprueba Neon, de modo que en la nube podría avisar que falta la base aunque las tres rutas nuevas estén disponibles.

## 1. Preparar Neon

1. Entra a [Neon Console](https://console.neon.tech/), crea un proyecto o selecciona uno de prueba, y usa una base vacía para evitar conflictos con tablas existentes.
2. Abre **SQL Editor**. Selecciona la rama y la base que vas a utilizar. Abre database/schema.sql en VS Code, copia todo el contenido al editor y pulsa **Run**. Deben aparecer images, masks, reconstructions y metrics. El archivo seed.sql solo sirve para insertar un ejemplo opcional.
3. En el panel del proyecto pulsa **Connect**, elige la misma rama y base, y selecciona un rol con permisos sobre las tablas. Activa **Connection pooling**. Copia la cadena completa que empieza por postgresql:// y conserva sus parámetros de seguridad. Ese valor completo es **DATABASE_URL**. No uses una clave de administración de Neon.
4. Si ya configuraste DATABASE_URL en tu archivo .env, también puedes crear las tablas con **npm run init-db** en vez de usar el editor.

## 2. Obtener la clave para Gemini

1. En [Google AI Studio](https://aistudio.google.com/apikey) selecciona **Create API key** o elige una clave existente de tu proyecto.
2. Copia su valor en **GEMINI_API_KEY**. Si no aparece el proyecto, impórtalo en AI Studio y comprueba tus permisos. No uses una clave de la aplicación de chat de Gemini.
3. La aplicación utiliza **gemini-3.1-flash-image**. Comprueba que tu proyecto tenga acceso a generación de imágenes, cuota y la facturación que corresponda. Consulta [modelo y precios](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-image). Cada generación o edición puede tener costo. Configura un presupuesto en tu cuenta antes de compartir la API.

## 3. Crear tu token privado y probar localmente

En una terminal ejecuta este comando. Copia el valor aleatorio de 64 caracteres y guárdalo en tu gestor de contraseñas. Este es tu **API_TOKEN**. Evita regenerarlo al configurar Vercel, porque el cliente y el servidor deben compartir el mismo valor.

```bash
npm run token
```

Duplica .env.example como .env. En Windows PowerShell puedes usar este comando si todavía no existe.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Abre .env en VS Code y reemplaza los textos de muestra. No uses los valores que se muestran aquí como credenciales.

```dotenv
DATABASE_URL=PEGA_LA_CADENA_COMPLETA_DE_NEON
GEMINI_API_KEY=PEGA_LA_CLAVE_DE_AI_STUDIO
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image
API_TOKEN=PEGA_EL_TOKEN_GENERADO
ALLOWED_ORIGIN=
```

Mantén .env fuera del repositorio. No lo pegues en un chat ni en una captura. Si una clave se hace pública, rótala en el proveedor y actualiza los despliegues. Reinicia npm start cuando cambies .env.

Para verificar la base de datos ejecuta **npm start**. Abre http://127.0.0.1:3000/api/health. La cadena storage debe decir neon. Si dice memory estás usando el modo temporal. Para verificar escritura y descarga, abre una segunda terminal y ejecuta el siguiente comando.

```bash
npm run demo -- --url http://127.0.0.1:3000 --out outputs/prueba-neon
```

## 4. Hacer el deploy

1. Sube a un repositorio de GitHub el contenido extraído de la carpeta del proyecto, incluyendo api/, package.json, package-lock.json y vercel.json. Omite .env, node_modules, outputs y tus imágenes privadas. Se incluye .gitignore.
2. Abre [Vercel](https://vercel.com/new), importa el repositorio y elige **Other** si solicita framework. En **Root Directory** selecciona la carpeta donde conviven package.json y api/. Si ya está en la raíz, no cambies nada.
3. Usa Node.js 24.x o 26.x. Deja los comandos de instalación y compilación en sus valores predeterminados. El proyecto tiene funciones en api/ y configura public/ como directorio estático. En producción Vercel invoca las funciones directamente. El programa server.js es solo para uso local.
4. En **Environment Variables** añade los valores reales de la tabla, uno por uno. Selecciona **Production**. Activa **Preview** solo si también quieres usar esas cuentas y credenciales en despliegues de prueba. En el campo de valor pega únicamente el valor, sin comillas ni el nombre de la variable.
5. Pulsa **Deploy**. Para cambiar claves después, abre el proyecto, ve a **Settings → Environment Variables**, guarda los cambios y haz **Redeploy** desde **Deployments**.

| Variable en Vercel | Valor |
|---|---|
| DATABASE_URL | Cadena de Neon con conexión agrupada |
| GEMINI_API_KEY | Clave privada de AI Studio para generar o editar imágenes |
| API_TOKEN | Mismo token de 64 caracteres de tu .env local. Obligatorio en Vercel |
| GEMINI_IMAGE_MODEL | Opcional. Por defecto gemini-3.1-flash-image |
| ALLOWED_ORIGIN | URL exacta de tu frontend cuando está en otro dominio. Ejemplo https://mi-front.vercel.app. Se pueden separar varios orígenes con comas |
| FRONT_PUBLIC | true por defecto para las tres rutas nuevas. Usa false para exigir un token privado y un proxy de servidor |

El token autoriza a leer, crear y borrar los datos del equipo. Úsalo desde un cliente privado, Postman o un servidor de confianza. No lo incluyas en JavaScript servido al público. CORS no reemplaza la autenticación. Para una aplicación pública añade autenticación por usuario y límites de consumo. Las credenciales de Neon y Gemini siempre quedan en el servidor. Para el cliente remoto de línea de comandos basta con tener API_TOKEN en el .env de tu computadora.

## 5. Comprobación final

Sustituye TU-PROYECTO por el dominio que te asigne Vercel. Entra a https://TU-PROYECTO.vercel.app/api/health. Si todo está configurado se espera esta respuesta.

```json
{"status":"ok","storage":"neon","geminiConfigured":true}
```

Ese indicador confirma la presencia de la clave. Solo una generación real valida permisos y cuota. Para probar el recorrido sin Google y después con una generación, usa en tu terminal los comandos siguientes. La segunda solicitud puede generar un cargo. Ejecuta únicamente sobre tu propio dominio porque se enviará tu token.

```bash
npm run demo -- --url https://TU-PROYECTO.vercel.app --out outputs/vercel
npm run demo -- --url https://TU-PROYECTO.vercel.app --gemini --prompt "Granos de una superficie AFM" --out outputs/vercel-gemini
```

La URL sin /api/health puede mostrar una página vacía o 404 porque el proyecto solo incluye el backend. Todos los resultados medibles se consultan en /api/. Si prefieres Postman, cambia baseUrl en la colección e introduce apiToken como variable local privada. Mantén enableGemini en false mientras no quieras enviar solicitudes a Google.

## Problemas frecuentes

- **401**. Revisa que el token sea el mismo en el servidor y en el cliente. Si Vercel devuelve una página de inicio de sesión, verifica la protección del despliegue y el dominio utilizado.
- **403**. Comprueba el origen del navegador o los permisos del proveedor.
- **413 o 422**. Comprueba el tamaño, canal, tipo de archivo, máscara y dimensiones.
- **429**. Revisa cuota y facturación de Gemini antes de reintentar.
- **502 o 504**. Comprueba que el proyecto tenga acceso al modelo de imagen y que Google haya respondido a tiempo. Una petición que agota el tiempo puede haber consumido cuota.
- **503**. Comprueba DATABASE_URL, API_TOKEN, GEMINI_API_KEY según la ruta y que schema.sql se haya ejecutado en esa base y rama. Tras cambiar variables en Vercel haz un nuevo despliegue.

## Documentación

[Neon y la cadena de conexión](https://neon.com/docs/connect/connect-from-any-app) · [Funciones Node de Vercel](https://vercel.com/docs/functions/runtimes/node-js) · [Variables de entorno](https://vercel.com/docs/environment-variables/managing-environment-variables) · [Imágenes con Gemini](https://ai.google.dev/gemini-api/docs/image-generation)
