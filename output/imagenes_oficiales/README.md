# Imágenes oficiales del reto 1.27 y reconstrucciones MicroRestore

Descargadas del servidor de puntuación del reto (Hugging Face `adityaraghavan98/mic-hackathon-1.27-scoring`).
El servidor solo entrega las imágenes **enmascaradas**: las completas (referencia) nunca salen de él.

Estructura: `<dataset>/<id>/`
- `masked.npy`: imagen original en sus unidades (nm, V, cuentas), `NaN` donde falta. float32 256×256.
- `mask.npy`: 1 = falta, 0 = medido. uint8 256×256.
- `mean.npy` / `std.npy`: reconstrucción media y desviación por píxel del método v2 `structured` (std = 0 en píxeles medidos).
- `masked.png` (faltante en azul), `mean.png`, `std.png` (escala cálida, gris = medido) y `panel.png` (los tres juntos).
- `<dataset>/manifest.json`: tipo de máscara y fracción faltante de cada imagen. `<dataset>/scores.json`: métricas oficiales.

Las PNG usan el rango 1–99 % de los píxeles medidos de cada imagen; son solo para ver. Los datos científicos son los .npy.
Regenerar: `cd backend; npm run official -- --structured; npm run official:export`.
