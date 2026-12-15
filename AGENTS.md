# AGENTS.md — Contexto del proyecto (MicroRestore)

> Documento de contexto para agentes y colaboradores.  
> **Mantener actualizado** cuando cambien decisiones, estado o prioridades.

## Proyecto

- **Desafío:** 1.27 — *Trust the Fill: Uncertainty-Aware Inpainting of AFM, PFM, KPFM and STEM Images* (Microscopy Hackathon, Kalinin Group).
- **Nombre de trabajo:** MicroRestore / MicroRestore AI.
- **Objetivo:** reconstruir regiones faltantes en imágenes de microscopía y entregar, junto con la imagen reconstruida, un **mapa de incertidumbre por píxel** y una evaluación de plausibilidad física.

## Idea central

No queremos una IA que "invente" píxeles. Queremos una reconstrucción **probabilísticamente plausible** que indique **dónde se puede confiar** y dónde la predicción es riesgosa para conclusiones científicas.

## Estado actual (actualizado: 2026-04-15)

- [x] Carpeta base del repo creada.
- [x] Frontend inicializado con **React + Vite** en `frontend/`.
- [ ] Definir alcance del MVP web (pantallas, flujo, contrato API).
- [ ] Diseñar/implementar UI base del frontend.
- [ ] Backend (servicios) pendiente (lo trabajará el compañero).
- [ ] Integración frontend-backend pendiente.
- [ ] Pipeline de ML (baseline, modelo, incertidumbre) pendiente.
- [ ] Datos del desafío no incorporados aún al repo.

**En qué estamos trabajando ahora:** puesta en marcha del proyecto web (frontend React) y definición de contexto/documentación base.

## Estructura del repositorio

```text
microrestore/
├── AGENTS.md          # Contexto vivo para agentes/colaboradores (este archivo)
├── README.md          # Documentación general del proyecto
├── frontend/          # App web (React + Vite) - interfaz de usuario
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
└── (futuro) backend/  # API/servicios de inferencia (responsable: compañero backend)
└── (futuro) ml/       # Experimentos, entrenamiento, evaluación (si se separa)
```

## División de trabajo (acordada por ahora)

- **Frontend (este repo / `frontend`):** interfaces web, experiencia de usuario, visualización de resultados (imagen original, reconstruida, máscara, incertidumbre).
- **Backend (compañero):** servicios/API para carga de imágenes, ejecución de inferencia, entrega de resultados y metadatos.
- **ML/Ciencia (a definir en equipo):** modelo de inpainting, incertidumbre, métricas y validación física.

## Producto web propuesto (MVP)

Flujo pensado para la demo:

1. Cargar imagen de microscopía.
2. Seleccionar modalidad (AFM Height, PFM Amplitude, Topography, KPFM, HAADF-STEM).
3. Indicar/seleccionar región faltante o tipo de máscara (o detección automática en versiones futuras).
4. Ejecutar reconstrucción.
5. Mostrar: imagen original, máscara, reconstrucción (media), mapa de incertidumbre.
6. Permitir descarga de resultados y advertencias sobre zonas de baja confianza.

## Contrato API (borrador, a confirmar con backend)

> Borrador inicial para alinear frontend/backend. Ajustar cuando el backend lo defina.

- `POST /api/reconstruct`
  - Input: imagen + modalidad + máscara/tipo de daño (formato a definir).
  - Output: imagen reconstruida + mapa de incertidumbre (std) + metadatos (modelo, confianza global, warnings).
- `GET /api/health`
  - Estado del servicio.

Formato de respuesta sugerido (ejemplo):

```json
{
  "modality": "AFM",
  "reconstructed_image": "<url|base64>",
  "uncertainty_map": "<url|base64>",
  "uncertainty_stats": { "mean": 0.0, "max": 0.0 },
  "warnings": ["High uncertainty in large masked region"],
  "model_info": { "name": "baseline-unet", "version": "0.1" }
}
```

## Datos del desafío (referencia)

- 122 imágenes monocromáticas **256x256**.
- Modalidades: AFM Height (21), PFM Amplitude (21), Topography (51), KPFM (10), HAADF-STEM (19).
- 6 tipos de datos faltantes: scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans.

## Entregables esperados por el desafío

- Imagen reconstruida.
- Mapa de incertidumbre (incluye media reconstruida y desviación estándar por píxel).
- Reconstrucciones físicamente plausibles (paredes de dominios, granos, estructuras periódicas).
- Documento breve con método y limitaciones.

## Enfoque técnico propuesto (no obligatorio)

- Baseline primero (comparación clara antes de modelos complejos).
- Arquitectura inicial sugerida: U-Net.
- Incertidumbre: ensembles o Monte Carlo Dropout.
- Validación: error de reconstrucción + calibración de incertidumbre + revisión de plausibilidad física.
- Stack tentativo: Python, PyTorch, NumPy/OpenCV, scikit-image, Matplotlib; demo web con React (frontend) + API backend.

## Convenciones de trabajo

- Mantener cambios pequeños y trazables.
- No borrar trabajo ajeno sin revisar.
- Si se cambia una decisión importante (API, estructura, flujo), actualizar este `AGENTS.md` y el `README.md`.
- Frontend: priorizar una UI clara para uso científico (mostrar incertidumbre y advertencias, no solo la imagen "bonita").

## Próximos pasos sugeridos

1. Definir MVP de UI (pantallas/componentes y estados: carga, procesando, resultado, error).
2. Acordar contrato API con backend.
3. Implementar maqueta funcional en frontend con datos mock.
4. Integrar endpoint real cuando backend esté listo.
5. Incorporar visualización de incertidumbre (mapa + leyenda + umbrales).
6. Agregar sección de limitaciones/advertencias científicas en la UI.

## Referencias

- Repo del desafío: https://github.com/KalininGroup/Mic-hackathon-2025/tree/main/Projects/1.27-trust-the-fill
- Organización: https://github.com/KalininGroup/Mic-hackathon-2025
- Contacto desafío: Aditya Raghavan (araghav@vols.utk.edu)
- PyTorch: https://pytorch.org/docs/stable/index.html
- U-Net paper: https://arxiv.org/abs/1505.04597
- MONAI: https://monai.io/
- OpenCV: https://docs.opencv.org/
