# Guion de la demo (3 minutos)

> Objetivo: mostrar que el método **rellena y además sabe dónde está adivinando**, con números oficiales.
> Material: la web (https://microrestore-frontend.vercel.app) y los paneles de `output/imagenes_oficiales/`.

## Antes de empezar (checklist)

- [ ] `https://microrestore-backend.vercel.app/api/health` responde `ok`, y la web reconstruye una muestra (si falla, el backend desplegado está desactualizado: redesplegar desde `main`).
- [ ] Abrir la web en la pestaña **Reconstrucción** y precargar una vez la muestra KPFM, para que el primer cálculo no espere en vivo.
- [ ] Tener abiertos estos tres paneles oficiales:
  - `output/imagenes_oficiales/afm_height/afm_height_0004/panel.png` (caso bueno: 30 % de píxeles perdidos);
  - `output/imagenes_oficiales/pfm_amplitude/pfm_amplitude_0002/panel.png` (huecos grandes: σ alta justo en los huecos);
  - `output/imagenes_oficiales/stem/stem_0005/panel.png` (caso difícil: escaneo detenido en STEM).
- [ ] Tener a mano [WRITEUP.md](WRITEUP.md) (tabla de resultados).
- [ ] Video de respaldo grabado siguiendo este mismo guion.

## Guion

**0:00 – 0:25 · El problema**
> "Los microscopios de barrido pierden datos todo el tiempo: líneas saltadas para escanear más rápido, escaneos que se detienen, suciedad en la punta. Rellenar huecos es fácil; lo difícil es saber **cuánto confiar** en cada píxel rellenado. Ese es el reto 1.27: Trust the Fill."

**0:25 – 1:15 · La herramienta en vivo (web)**
1. Elegir la muestra KPFM `kpfm_0002` con su máscara oficial de región grande y pulsar **Reconstruir**.
2. Mostrar la entrada, la media, σ y la máscara. Hacer zoom con Ctrl + rueda y mostrar el movimiento sincronizado.
   > "Los huecos son los originales del reto. La referencia está reservada y por eso aquí vemos la incertidumbre estimada."
3. Mover el **filtro de confianza** para señalar dónde el algoritmo estima mayor incertidumbre.
4. Seleccionar `kpfm_0005`, que ya trae un barrido interrumpido. Reconstruir y leer el aviso de extrapolación.
5. Para mostrar el error real, usar una imagen propia completa y simular una máscara.

**1:15 – 2:15 · Resultados oficiales (las 122 imágenes reales)**
1. Panel AFM (`afm_height_0004`): "Falta el 30 % de los píxeles y la reconstrucción recupera los dominios."
2. Panel PFM (`pfm_amplitude_0002`): "En huecos grandes, la σ (amarillo) se concentra en los huecos."
3. Panel STEM (`stem_0005`): "Caso difícil: el escaneo se detuvo. Nuestro método continúa la red atómica con Fourier en lugar de dejar rayas. La σ es alta en toda la zona sin escanear: el método **sabe que adivina**."
4. Mostrar la tabla del WRITEUP:
   > "Puntuado por el servidor oficial con la referencia oculta: NRMSE 0,057, y el 89 % de los píxeles cae dentro de ±1,645σ, cuando lo ideal es 90 %. Calibrar la σ bajó el error de calibración de 0,068 a 0,036."

**2:15 – 2:45 · Cómo funciona (sin jerga)**
> "No usamos una red neuronal. Cada imagen elige su propio método escondiendo datos que sí se midieron y viendo qué los predice mejor. Así también calibra su σ, sin ver nunca la respuesta. Los píxeles medidos no se tocan."

**2:45 – 3:00 · Límites y cierre**
> "Donde fallamos: escaneos detenidos y huecos muy grandes, donde no se puede saber qué grano viene después. Ahí la reconstrucción es lisa, pero la σ lo avisa. Siguiente paso: un modelo generativo para continuar granos y dominios. MicroRestore: rellenar, y decir cuánto confiar."

## Preguntas probables

- **¿Por qué no una U-Net?** Con 122 imágenes y sin referencias limpias para entrenar, un método que se valida contra sus propios datos es más honesto y ya está calibrado. Es el siguiente paso, no un requisito.
- **¿La σ está calibrada de verdad?** Sí, con el servidor oficial: cobertura 90 % = 0,889 y error de calibración 0,036 (ver la tabla del WRITEUP).
- **¿Las muestras de la web son reales?** Sí. El catálogo incluye las 122 mediciones oficiales con sus máscaras. Solo el evaluador del reto conoce los valores ocultos. La galería mide el error en una reserva adicional de píxeles observados.
