# MicroRestore — Trust the Fill (Challenge 1.27)

**Uncertainty-aware inpainting of AFM, PFM, KPFM and STEM images with classical, self-validated estimators.**
Team MicroRestore · Microscopy Hackathon 2026 · Demo: https://microrestore-frontend.vercel.app

## 1. Summary

We return a mean image and a per-pixel standard deviation for all 122 masked images of the five datasets. All results were scored by the official server (hidden ground truth). We did not use a neural network. Every image picks its own reconstruction strategy and calibrates its own uncertainty, using only its measured pixels: we hide measured pixels that have the shape of the real mask and check how well each candidate predicts them.

| (mean over 5 datasets) | NRMSE ↓ | NMAE ↓ | PSNR ↑ | SSIM ↑ | Pearson ↑ | CRPS ↓ | CalErr ↓ | Cov90 (→0.90) | UncErr r ↑ |
|---|---|---|---|---|---|---|---|---|---|
| v1 local interpolation, raw σ | 0.061 | 0.046 | 27.99 | 0.689 | 0.747 | 0.0336 | 0.068 | 0.857 | 0.261 |
| v1 + σ calibration | 0.061 | 0.046 | 27.99 | 0.689 | 0.747 | 0.0335 | 0.039 | 0.892 | 0.261 |
| **v2 structured (final)** | **0.057** | **0.043** | **28.44** | **0.698** | **0.778** | **0.0311** | **0.036** | **0.889** | **0.262** |

## 2. Method

**Measured pixels are never changed.** The output is `mean = observed` wherever the mask is 0. Only missing pixels are estimated, and their values are never read: not even to normalise the image.

**v1 – local interpolation.** The mean is a fixed blend of four estimators:
- 55 % edge-directed interpolation, which follows the lowest-contrast direction so it does not average across domain walls;
- 25 % linear interpolation along 4 axes;
- 15 % small-window local mean;
- 5 % wide-window local mean.

The raw σ combines three terms: the spread of the four estimators, a penalty that grows with distance to the nearest measurement, and a floor estimated by hiding about 10 % of the visible pixels.

**Geometry hold-out calibration.** We copy the real mask of the image, shifted with wrap-around, onto measured pixels and reconstruct with those pixels hidden. We then collect |error|/σ on them. One factor per image matches the 68 % and 95 % quantiles of that ratio to a Gaussian, clamped to [0.5, 6]. This is what cuts CalErr from 0.068 to 0.039.

**v2 – structure-aware reconstruction (`backend/algorithms/structure.js`).**
- **Early-stopped scans (`cutoff`).** We detect a cutoff when every column (or row) loses a contiguous final segment, on any of the 4 sides; a half-scanned last line is allowed. We fit two families of predictors along the slow scan axis on the visible part:
  - AR(p) per column (Yule–Walker/Levinson, p = 2–48);
  - a ridge-regularised 2-D linear predictor that uses the previous p lines in a ±r column window, which averages out shot noise.

  The best predictor is chosen by hiding the last visible lines and forecasting them. It can be blended with a Fourier extrapolation, which continues periodic lattices. **σ is empirical:** we measure the forecast RMSE at each distance h from the last scanned line. Beyond the validated range it grows towards the image standard deviation, as for a stationary process. This step is then calibrated.
- **Holes (all other masks).** We fill holes by iterative hard thresholding in the 2-D Fourier domain: lattices and periodic textures are nearly sparse in frequency. This fill is blended with v1. The blend weight (0–1) and the thresholding stage are chosen on two shifted copies of the mask placed over measured pixels. σ combines the local σ with the disagreement between the Fourier and local fills, and is calibrated on the same copies.

**Physical plausibility.**
- The edge-directed term keeps PFM domain walls and grain boundaries sharp in thin defects. SSIM is about 0.95 on `random_lines` and `dropped_pixels`.
- The Fourier term continues the STEM lattice inside holes and into the unscanned area. STEM Pearson: `blobs` 0.15 → 0.35, `lakes` 0.40 → 0.55, `cutoff` 0.38 → 0.54.
- Mean values are clipped to the visible range, so the method cannot create out-of-range features.

## 3. Results per mask type (v1 calibrated → v2, mean over datasets)

| mask | NRMSE | Pearson | CRPS | CalErr | Cov90 |
|---|---|---|---|---|---|
| random_lines | 0.032 → 0.031 | 0.945 → 0.947 | 0.018 → 0.017 | 0.017 → 0.019 | 0.892 → 0.899 |
| dropped_pixels | 0.037 → 0.035 | 0.907 → 0.917 | 0.020 → 0.019 | 0.010 → 0.013 | 0.895 → 0.900 |
| scan_lines | 0.040 → 0.039 | 0.871 → 0.879 | 0.021 → 0.020 | 0.032 → 0.033 | 0.880 → 0.880 |
| blobs | 0.057 → 0.052 | 0.764 → 0.814 | 0.031 → 0.028 | 0.032 → 0.030 | 0.878 → 0.887 |
| lakes | 0.072 → 0.072 | 0.676 → 0.697 | 0.038 → 0.038 | 0.052 → 0.066 | 0.884 → 0.866 |
| cutoff | 0.127 → 0.113 | 0.318 → 0.412 | 0.073 → 0.064 | 0.092 → 0.055 | 0.924 → 0.903 |

Per dataset (v2), NRMSE / CRPS / Cov90:

| afm_height | pfm_amplitude | topography | kpfm | stem |
|---|---|---|---|---|
| 0.028 / 0.014 / 0.874 | 0.059 / 0.032 / 0.888 | 0.049 / 0.026 / 0.887 | 0.065 / 0.036 / 0.899 | 0.084 / 0.048 / 0.899 |

## 4. Where it fails

1. **`cutoff` is the hardest case** (NRMSE 0.113, SSIM 0.19). Far from the last scanned line, no linear predictor knows which grain or domain comes next: the mean relaxes to the local average and loses texture. This hurts PFM and KPFM most (SSIM < 0.1). The method *knows it is guessing* there: σ grows with distance and stays calibrated (Cov90 0.90).
2. **Large regions (`lakes`).** Domain walls and grain shapes are lost in the centre of big holes (SSIM 0.49). In v2 σ is slightly over-confident there (Cov90 0.866): the blend weight is chosen on shifted copies, which are partly cut by existing holes and are easier than the real lake.
3. **STEM uncertainty is not very informative inside a hole** (unc–err r 0.06), although its scale is right (Cov90 0.90). Most of the STEM error is shot noise, which no method can predict pixel by pixel.
4. **One global σ factor per image** cannot fix every region of that image at once, which limits `unc_err_corr` (≈ 0.26).

**What would help next:** a generative prior (a diffusion model or a small U-Net trained on the visible data with MC dropout) to continue grains and domains in `cutoff` and `lakes`, and a σ factor that depends on the distance to the hole boundary.

## 5. Reproduce

```bash
cd backend && npm ci
npm run official -- --structured   # download masked data, reconstruct, score on the official server (~5 min)
npm run official:export            # write mean.npy / std.npy / PNG panels per image to ../output/imagenes_oficiales
npm test                           # 63 tests
```

The scoring client calls the Gradio REST API of the official Hugging Face Space directly, so no Python is required. The web app (React + Vite + Tailwind) calls the same algorithm through `POST /api/predict` with `method: "structured"`. It shows the masked input, mean, σ, error and mask with synchronised zoom, a σ threshold ("trust filter"), an error-vs-σ diagnostic and a gallery of best and worst cases.
