# Validación de MicroRestore (reto 1.27)

Respuesta a la evaluación como jurado (51/100). Todo lo de abajo se midió en código y datos; no se ajustó nada contra el evaluador oficial.

## Protocolo

- 122 imágenes oficiales × 6 formas de pérdida = 714 ejecuciones (18 omitidas por poco contexto).
- Proporciones ocultas como en el catálogo oficial: scan_lines 0,5; random_lines 0,08; large_region 0,04; small_holes 0,02; dropped_pixels 0,3; early_stop 0,3.
- Se reconstruye con el método entregado (`structured`). Error normalizado por el rango de las mediciones, solo en píxeles ocultos medidos.
- Incertidumbre fuera de muestra: 5 pliegues por imagen (`sha256('fold/'+id) % 5`), sin fugas entre máscaras de una misma imagen.
- IC 95 % por bootstrap por imagen (400 remuestreos).
- Referencias: vecino más cercano, lineal, biarmónica, local (v1).

## Resultados

| Método | NRMSE global |
|---|---|
| nearest | 0,082 |
| linear | 0,059 |
| biharmonic | 0,057 |
| local (v1) | 0,058 |
| **structured (v2)** | **0,054** [0,050 – 0,059] |

Hallazgo honesto: una biarmónica simple casi iguala al método anterior. La mejora de v2 es real pero modesta (mayor en huecos pequeños: 0,050 → 0,043).

**Incertidumbre (σ).** El modelo σ (log σ lineal + MLP de 10 unidades, NLL gaussiana, escala conforme por modalidad) mejora la correlación σ–error de 0,263 a 0,291 [0,268 – 0,315]; NLL −1,961 → −2,038; CRPS prácticamente igual (0,0299 → 0,0298); cobertura 90 % ≈ 0,90. La mejora es pequeña. En STEM la correlación sigue ≈ 0,10: el error es sobre todo ruido y es intrínsecamente impredecible.

**Fiabilidad.** Error medio por nivel de σ/rango: 0,7 % (fiable, 35 % de píxeles) → 16 % (no fiable). La respuesta de `/api/predict` incluye `reliability` y `reliability_image`; el visor avisa cuando hay zonas no fiables.

## Límites que NO se resolvieron

- **STEM sigue suavizado.** Rugosidad de la región reconstruida ≈ 0,26 de la real; los métodos por interpolación devuelven la media, no el ruido. El jurado tenía razón visualmente.
- La métrica de picos de Fourier (≈ 1,00 en todos los métodos) es débil: los picos dominantes provienen de la zona medida y no detecta el suavizado.
- **Cortes de escaneo (early_stop):** NRMSE ≈ 0,12 en todos los métodos; el 74 % de esas ejecuciones se marca como no fiable.
- Los errores no son gaussianos (cobertura 50 % ≈ 0,56).
- No se comparó contra ensembles / MC Dropout.
- La puntuación oficial solo la da el servidor del reto.

## Reproducir

```powershell
cd backend
npm run validate            # 714 ejecuciones en workers
npm run validate:report     # tablas con IC
npm run fit:sigma           # CV por imagen; --write guarda reto-127/sigma-model.json
node scripts/validate-summary.js outputs/validation3   # genera reto-127/validation.json
npm test
```

El dashboard (pestaña Benchmark → «Validación por máscara») lee `masked_validation` de `/api/benchmark`.
