# MicroRestore — Trust the Fill (Challenge 1.27)

Uncertainty-aware inpainting of AFM, PFM, KPFM and HAADF-STEM images. For each of the 122 masked images of the challenge we return a **mean** image and a per-pixel **std**, scored on the official server against the hidden ground truth.

- **Write-up (method, results, failure modes):** [WRITEUP.md](WRITEUP.md)
- **Web demo:** https://microrestore-frontend.vercel.app · **API:** https://microrestore-backend.vercel.app/api/health
- **Challenge:** [KalininGroup 1.27](https://github.com/KalininGroup/2026_ML_for_Microscopy/tree/main/1.%20Data%20Analysis%20%26%20Reconstruction/1.27_Trust%20the%20Fill%20-%20Uncertainty-Aware%20Inpainting%20of%20AFM%2C%20PFM%2C%20KPFM%20and%20STEM%20Images) · [scoring server](https://huggingface.co/spaces/adityaraghavan98/mic-hackathon-1.27-scoring)

## Deliverables in this repository

| Deliverable asked by the challenge | Where |
|---|---|
| Mean + std for every masked image (122) | `output/imagenes_oficiales/<dataset>/<id>/mean.npy`, `std.npy` (with `masked.npy`, `mask.npy` and PNG panels) |
| Official scores, overall and per mask type | `backend/reto-127/official.json` and the *Benchmark* tab of the web app |
| Check on the uncertainty | [WRITEUP.md §4](WRITEUP.md#4-uncertainty-check) and `backend/reto-127/validation.json` |
| Short write-up of the method and where it fails | [WRITEUP.md](WRITEUP.md) |

`mean.npy` / `std.npy` are float32 256 × 256 arrays in the units of the measurement (nm, V or counts). Measured pixels keep their value and have std = 0. PNGs are for viewing only.

## Reproduce

Requires Node.js 24 (no Python, no GPU).

```powershell
cd backend
npm ci
npm test                              # 94 tests
npm run official -- --structured      # download the masked data, reconstruct, score on the official server
npm run official:export               # write mean/std/panels to ../output/imagenes_oficiales
npm run validate                      # local validation: 6 mask shapes × 122 images, baselines, uncertainty
```

Web app (optional):

```powershell
cd backend
npm start
```

```powershell
cd frontend
npm ci
npm run dev
```

The frontend calls `http://127.0.0.1:3000` by default (`VITE_API_URL`). Every push to `main` deploys both projects to Vercel through `.github/workflows/microrestore.yml`.

## Repository layout

- `backend/algorithms/` — reconstruction (`structure.js`, `inpainting.js`, `shift.js`, `biharmonic.js`), uncertainty (`uncertainty.js`, `calibration.js`, `sigmaModel.js`, `reliability.js`).
- `backend/validation/`, `backend/scripts/` — local validation protocol, official scoring client and exports.
- `backend/reto-127/` — the 122 masked images and masks, the trained σ model and the result summaries.
- `frontend/` — React + TypeScript + Tailwind viewer: masked input, mean, σ, reliability, trust filter and benchmark dashboards.

## Team

Edmilzon (frontend) and Juan Diego Romero (backend and algorithm). Data and scoring server by the challenge organizers (Aditya Raghavan, UTK); the complete reference images stay on their server.
