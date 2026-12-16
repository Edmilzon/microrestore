# Resultados oficiales — Reto 1.27 "Trust the Fill"

> Evaluación sobre las **122 imágenes oficiales** enmascaradas, puntuadas por el servidor del desafío
> (Hugging Face: `adityaraghavan98/mic-hackathon-1.27-scoring`), que guarda la referencia oculta.
> Fecha: 2026-12-15. Sin redes neuronales: métodos clásicos con validación interna.

## Cómo reproducirlo

```powershell
cd backend
npm run official -- --structured     # método v2 (el mejor): ~5 min para las 122 imágenes
npm run official                     # método v1 (interpolación local + σ calibrada), ~20 s
npm run official -- --no-calibrate   # v1 con σ sin calibrar (comparación)
npm run official -- stem --structured --maps 3   # un dataset, 3 filas de mapas de error por máscara
```

- Datos descargados: `backend/data/official/` (no se suben a git).
- Resultados: `backend/outputs/official/<structured|calibrated|raw>/` → `<dataset>_scores.json`, mapas de error PNG, `<dataset>_predictions.npz` y `summary.json`.
- El script (`backend/scripts/official.js`) usa la API REST de Gradio directamente (no requiere Python). Solo envía media y σ en los píxeles faltantes, igual que `scoring_client.py`.
- En la API: `POST /api/predict` con `"method": "structured"` (la web lo usa por defecto). Devuelve además `strategy`.

## Método

### v1 — interpolación local (`algorithms/inpainting.js`)
1. **Media:** combinación de cuatro estimadores sobre los píxeles visibles: 55 % interpolación direccional (sigue el eje de menor contraste para no cruzar bordes), 25 % lineal en 4 ejes, 15 % promedio local cercano y 5 % amplio. Los píxeles medidos no se tocan.
2. **σ bruta:** dispersión entre estimadores, más una penalización por distancia al dato medido, más un mínimo obtenido ocultando ~10 % de los datos visibles.
3. **Calibración por imagen (`geometry-holdout`):** se copia la forma real de la máscara, desplazada, sobre píxeles **medidos**, se reconstruye y se mide |error|/σ. Con eso sale un factor que ajusta σ a la cobertura gaussiana. No usa la referencia oculta.

### v2 — estructura (`algorithms/structure.js`)
Cada imagen elige su estrategia con validación interna, sin ver la referencia:

- **Escaneo detenido (`cutoff`):** se detecta cuando cada columna pierde un tramo final contiguo (cualquiera de los 4 lados; tolera una última línea a medias). Se ajustan dos familias de predictores a lo largo del eje de barrido con los datos visibles:
  - AR(p) por columna (Yule-Walker / Levinson, p de 2 a 48);
  - predictor lineal 2D por mínimos cuadrados, que usa las p filas anteriores en una ventana de ±r columnas y reduce el ruido.

  Se queda el que mejor predice las últimas filas visibles ocultadas a propósito, y opcionalmente se mezcla con la extrapolación de Fourier. **σ es empírica:** se mide el error en esas filas para cada distancia a la última línea y, más allá, crece hasta la desviación de la imagen.
- **Huecos (resto de máscaras):** relleno por umbral iterativo en Fourier (la red de STEM y las texturas periódicas son casi dispersas en frecuencia), mezclado con la interpolación v1. El peso (0–100 %) y el nivel de umbral salen de 2 copias desplazadas de la máscara sobre píxeles medidos. **σ** = σ local ⊕ desacuerdo entre Fourier y la interpolación local, calibrada con esas mismas copias.

## Resultados por dataset (v2 `structured`)

| dataset | n | NRMSE ↓ | SSIM ↑ | Pearson ↑ | CRPS ↓ | CalErr ↓ | Cov90 (→0,90) | UncErr r ↑ |
|---|---|---|---|---|---|---|---|---|
| afm_height | 21 | 0,028 | 0,827 | 0,908 | 0,014 | 0,051 | 0,874 | 0,393 |
| pfm_amplitude | 21 | 0,059 | 0,663 | 0,771 | 0,032 | 0,043 | 0,888 | 0,292 |
| topography | 51 | 0,049 | 0,704 | 0,824 | 0,026 | 0,039 | 0,887 | 0,361 |
| kpfm | 10 | 0,065 | 0,621 | 0,767 | 0,036 | 0,025 | 0,899 | 0,205 |
| stem | 19 | 0,084 | 0,677 | 0,618 | 0,048 | 0,022 | 0,899 | 0,060 |

## v1 frente a v2 (promedio de los 5 datasets)

| método | NRMSE ↓ | NMAE ↓ | PSNR ↑ | SSIM ↑ | Pearson ↑ | CRPS ↓ | CalErr ↓ | Cov90 | UncErr r ↑ |
|---|---|---|---|---|---|---|---|---|---|
| v1 σ sin calibrar | 0,061 | 0,046 | 27,99 | 0,689 | 0,747 | 0,0336 | 0,068 | 0,857 | 0,261 |
| v1 calibrado | 0,061 | 0,046 | 27,99 | 0,689 | 0,747 | 0,0335 | 0,039 | 0,892 | 0,261 |
| **v2 structured** | **0,057** | **0,043** | **28,44** | **0,698** | **0,778** | **0,0311** | **0,036** | **0,889** | **0,262** |

## Por tipo de máscara (promedio de los 5 datasets): v1 calibrado → v2

| máscara | NRMSE | Pearson | CRPS | CalErr | Cov90 |
|---|---|---|---|---|---|
| random_lines | 0,032 → 0,031 | 0,945 → 0,947 | 0,018 → 0,017 | 0,017 → 0,019 | 0,892 → 0,899 |
| dropped_pixels | 0,037 → 0,035 | 0,907 → 0,917 | 0,020 → 0,019 | 0,010 → 0,013 | 0,895 → 0,900 |
| scan_lines | 0,040 → 0,039 | 0,871 → 0,879 | 0,021 → 0,020 | 0,032 → 0,033 | 0,880 → 0,880 |
| blobs | 0,057 → 0,052 | 0,764 → 0,814 | 0,031 → 0,028 | 0,032 → 0,030 | 0,878 → 0,887 |
| lakes | 0,072 → 0,072 | 0,676 → 0,697 | 0,038 → 0,038 | 0,052 → 0,066 | 0,884 → 0,866 |
| **cutoff** | **0,127 → 0,113** | **0,318 → 0,412** | **0,073 → 0,064** | **0,092 → 0,055** | 0,924 → 0,903 |

**STEM, donde más se nota:**
- `blobs`: NRMSE 0,126 → 0,113 y Pearson 0,15 → 0,35.
- `lakes`: NRMSE 0,063 → 0,057 y Pearson 0,40 → 0,55.
- `cutoff`: NRMSE 0,149 → 0,130 y Pearson 0,38 → 0,54.

## Dónde sigue fallando

1. **`cutoff` sigue siendo el peor caso** (NRMSE 0,113). Lejos de la última línea medida, ningún predictor lineal sabe qué grano o dominio viene después: la media tiende al promedio y σ a la desviación de la imagen. Ahora la σ crece con la distancia y está mejor calibrada (CalErr 0,092 → 0,055), es decir, el método **sabe que adivina**. En PFM/KPFM la estructura de dominios no se continúa (SSIM < 0,1).
2. **`lakes`:** el centro de huecos grandes queda liso: se pierden bordes de dominio y granos (SSIM 0,49). Con v2 la σ queda algo baja (Cov90 0,866): la mezcla con Fourier elegida en copias desplazadas más pequeñas que el hueco real es optimista.
3. **STEM, σ poco informativa:** escala correcta (Cov90 0,90), pero casi no sigue al error dentro de cada hueco (UncErr r 0,06). El error en STEM es sobre todo ruido de conteo, que nadie puede predecir.
4. **Lo que funciona bien:** `random_lines` y `dropped_pixels` (SSIM ≈ 0,95, Pearson > 0,9), AFM height en general (NRMSE 0,028) y la calibración global (Cov90 0,889 frente a 0,90 ideal).

## Siguientes mejoras posibles

- Modelo generativo o red entrenada en los propios datos visibles para continuar granos y dominios en `cutoff` y `lakes`.
- σ por distancia al borde del hueco (factor dependiente de la distancia) para mejorar `unc_err_corr` y la cobertura en `lakes`.
- Velocidad: v2 tarda ~2–3 s por imagen (FFT en JavaScript); en la API sigue dentro del límite de 60 s de Vercel.
