# Resultados oficiales — Reto 1.27 "Trust the Fill"

> Evaluación sobre las **122 imágenes oficiales** enmascaradas, puntuadas por el servidor del desafío
> (Hugging Face: `adityaraghavan98/mic-hackathon-1.27-scoring`), que guarda la referencia oculta.
> Fecha: 2026-12-15. Método: baseline `local` del backend (interpolación clásica + σ calibrada), sin red neuronal.

## Cómo reproducirlo

```powershell
cd backend
npm run official                     # descarga, reconstruye y puntúa los 5 datasets
npm run official -- --no-calibrate   # misma media, σ sin calibrar (comparación)
npm run official -- kpfm --maps 3    # un dataset, 3 filas de mapas de error por tipo de máscara
```

- Datos descargados: `backend/data/official/` (no se suben a git).
- Resultados: `backend/outputs/official/<calibrated|raw>/` → `<dataset>_scores.json`, mapas de error PNG, `<dataset>_predictions.npz` y `summary.json`.
- El script (`backend/scripts/official.js`) usa la API REST de Gradio directamente (no requiere Python). Solo envía media y σ en los píxeles faltantes, igual que `scoring_client.py`.

## Método (resumen para el write-up)

1. **Media:** combinación de cuatro estimadores clásicos sobre los píxeles visibles: 55 % interpolación direccional (sigue el eje de menor contraste para no cruzar bordes), 25 % lineal en 4 ejes, 15 % promedio local cercano y 5 % amplio. Los píxeles medidos no se tocan.
2. **σ bruta:** dispersión entre los cuatro estimadores, más una penalización por distancia al dato medido más cercano, más un mínimo obtenido al ocultar ~10 % de los datos visibles.
3. **Calibración por imagen (`geometry-holdout`):** se copia la forma real de la máscara de esa imagen, desplazada, sobre píxeles **medidos** (4 ensayos), se reconstruye y se mide |error|/σ. Un factor de escala por imagen (cuantiles 68 % y 95 %, acotado a [0,5; 6]) corrige σ. No usa ninguna referencia oculta: solo los datos visibles de la propia imagen.

## Resultados por dataset (con calibración)

| dataset | n | NRMSE ↓ | SSIM ↑ | Pearson ↑ | CRPS ↓ | CalErr ↓ | Cov90 (→0,90) | UncErr r ↑ | factor σ |
|---|---|---|---|---|---|---|---|---|---|
| afm_height | 21 | 0,030 | 0,822 | 0,902 | 0,016 | 0,056 | 0,877 | 0,380 | 0,56–2,05 |
| pfm_amplitude | 21 | 0,062 | 0,664 | 0,751 | 0,034 | 0,043 | 0,889 | 0,287 | 0,71–1,74 |
| topography | 51 | 0,052 | 0,702 | 0,807 | 0,028 | 0,039 | 0,890 | 0,356 | 0,69–2,33 |
| kpfm | 10 | 0,068 | 0,609 | 0,755 | 0,038 | 0,026 | 0,907 | 0,199 | 0,98–2,01 |
| stem | 19 | 0,092 | 0,648 | 0,518 | 0,052 | 0,030 | 0,899 | 0,084 | 0,54–1,51 |
| **promedio** | 122 | **0,061** | **0,689** | **0,747** | **0,034** | **0,039** | **0,892** | **0,261** | |

PSNR medio: 28,0 dB. NMAE medio: 0,046.

## Resultados por tipo de máscara (promedio de los 5 datasets, con calibración)

| máscara | NRMSE | SSIM | Pearson | CRPS | CalErr | Cov90 | UncErr r |
|---|---|---|---|---|---|---|---|
| random_lines | 0,032 | 0,954 | 0,945 | 0,018 | 0,017 | 0,892 | 0,228 |
| dropped_pixels | 0,037 | 0,939 | 0,907 | 0,020 | 0,010 | 0,895 | 0,282 |
| scan_lines | 0,040 | 0,827 | 0,871 | 0,021 | 0,032 | 0,880 | 0,283 |
| blobs | 0,057 | 0,749 | 0,764 | 0,031 | 0,032 | 0,878 | 0,230 |
| lakes | 0,072 | 0,485 | 0,676 | 0,038 | 0,052 | 0,884 | 0,337 |
| cutoff | 0,127 | 0,180 | 0,318 | 0,073 | 0,092 | 0,924 | 0,207 |

## ¿Sirve la calibración? Sí

La media es idéntica en las dos corridas, así que NRMSE, SSIM y Pearson no cambian. Lo que cambia es la confianza:

| | CalErr ↓ | Cov90 (→0,90) | CRPS ↓ |
|---|---|---|---|
| σ sin calibrar | 0,068 | 0,857 | 0,0336 |
| **σ calibrada** | **0,039** | **0,892** | **0,0335** |

Donde más ayuda es en huecos grandes: en `lakes` la cobertura 90 % pasa de 0,754 a 0,884 y el CalErr baja de 0,172 a 0,052. En `cutoff` pasa de 0,850 a 0,924 (ahora algo sobredimensionada). En `scan_lines` y STEM empeora un poco (CalErr 0,021 → 0,032 y 0,026 → 0,030): ahí la σ bruta ya estaba bien y el factor la infla un poco.

## Dónde falla (modos de fallo)

1. **`cutoff` (escaneo detenido) es el peor caso en todos los datasets** (NRMSE 0,127, SSIM 0,18). El método interpola y no sabe extrapolar: rellena la zona no escaneada repitiendo la última fila medida, lo que deja **rayas verticales** en lugar de continuar dominios, granos o la red. La σ sí lo reconoce: es alta y la cobertura es correcta (0,92), pero casi uniforme, así que no indica *qué parte* de la extrapolación es más dudosa.
2. **STEM: la red atómica no se reconstruye.** En `blobs` y `lakes` el hueco se rellena con un gris liso (Pearson 0,15 en blobs). Interpolar localmente promedia picos atómicos vecinos y pierde la periodicidad. La σ está bien calibrada en escala (Cov90 ≈ 0,90), pero casi no sigue al error (UncErr r 0,08): es casi plana dentro de cada hueco.
3. **`lakes` (regiones grandes):** se pierden los bordes de dominio y la forma de los granos en el centro del hueco (SSIM 0,49). Es aquí donde mejor sube la σ hacia el centro (UncErr r 0,34, el más alto).
4. **PFM y KPFM, paredes de dominio:** en líneas y píxeles sueltos las paredes se mantienen nítidas (SSIM > 0,92). En huecos medianos o grandes la interpolación las suaviza.
5. **Lo que funciona bien:** `random_lines` y `dropped_pixels` (SSIM ≈ 0,94–0,95, Pearson ≥ 0,9) y AFM height en general (NRMSE 0,030).

## Siguientes mejoras con más impacto

- **`cutoff`:** extrapolar con un modelo (autoregresivo por filas, proceso gaussiano o red entrenada en los datos visibles) en lugar de copiar la última fila, y hacer que σ crezca con la distancia al borde del escaneo.
- **STEM:** prior periódico. Estimar la red con la FFT de la parte visible y rellenar con la componente periódica (síntesis de textura o inpainting en Fourier).
- **σ más informativa:** hoy la calibración escala la σ de forma global por imagen. Un factor por distancia al borde del hueco mejoraría `unc_err_corr` sin empeorar la cobertura.
