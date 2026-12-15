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
- [x] Documentación base creada (`AGENTS.md`, `README.md`).
- [x] Fases de desarrollo y MVP definidos.
- [x] Análisis operativo del equipo revisado y documentado (con ajustes de realismo).
- [ ] Congelar contrato API (mock) para arrancar front/back en paralelo.
- [ ] Implementar MVP v0 del frontend (UI + mock).
- [ ] Acordar contrato API final con backend.
- [ ] Integrar frontend con backend real.
- [ ] Backend (servicios) pendiente (lo trabajará el compañero).
- [ ] Pipeline de ML (baseline, modelo, incertidumbre) pendiente.
- [ ] Datos del desafío no incorporados aún al repo.

**En qué estamos trabajando ahora:** listo para empezar desarrollo del **MVP v0 frontend** (interfaz con datos mock), usando contrato API congelado/mock.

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

## Análisis operativo (validado)

### Validación del análisis
- **Alineado con el desafío:** 122 imágenes monocanal 256x256; 5 modalidades (AFM Height 21, PFM Amplitude 21, Topography 51, KPFM 10, HAADF-STEM 19); 6 máscaras (scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans).
- **Entregables correctos:** imagen media reconstruida (mean), mapa de incertidumbre por píxel (std) calibrado, plausibilidad física (bordes de dominio, granos, redes periódicas) y reporte corto de método + modos de fallo.
- **División Front/Back correcta:** permite avanzar en paralelo.

### Ajustes recomendados (realismo hackathon)
- **Congelar contrato API en la primera hora** y usar mocks en frontend mientras el modelo evoluciona.
- **MVP primero, complejo después:** editor interactivo de máscaras, zoom/pan sincronizado y curvas de calibración en vivo quedan para después del flujo base.
- **Métricas reales solo con ground truth/pipeline definido:** en MVP se pueden mostrar placeholders etiquetados como "mock".
- **Batch 122x6 puede ser pesado:** preferir inferencia offline + resultados cacheados para demo.
- **"Físicamente plausible" debe demostrarse con evidencia visual y fallos documentados**, no solo declararse.

## División de responsabilidades (operativa)

| Área | Responsabilidades | Entregable clave |
|---|---|---|
| Backend + ML | Carga/normalización de imágenes, generador de 6 máscaras, pipeline probabilístico (mean + std), calibración/evaluación, API REST (FastAPI), inferencia batch | Endpoints (`/health`, `/samples`, `/predict`, `/metrics`) + export mean/std |
| Frontend | Selector de modalidad/imagen, selector de máscara, visor (original/enmascarada, mean, std, error si hay GT), control de umbral de confianza, métricas/calibración | Demo web interactiva que muestre reconstrucción e incertidumbre |

## Fases de desarrollo (con gates)

### Fase 0 — Setup y contrato (completada / en curso)
**Objetivo:** alinear datos, arquitectura y API sin bloqueos.
- [x] Repo y frontend base (React + Vite).
- [x] Documentación base (`README.md`, `AGENTS.md`).
- [x] Definición de fases y MVP.
- [ ] Congelar contrato API (request/response) y mock.
- [ ] Validar formato del dataset (cuando se incorpore).
- [ ] Definir generador reproducible de 6 máscaras (backend).
**Gate:** front y back conectados de punta a punta con mock (misma estructura que la versión final).

### Fase 1 — MVP punta a punta (siguiente)
**Objetivo:** solución usable y evaluable rápido.
- [ ] Front: limpiar plantilla y crear layout base.
- [ ] Front: flujo de entrada (imagen + modalidad + tipo de daño).
- [ ] Front: 4 paneles (original/enmascarada, reconstrucción mean, incertidumbre std, error/placeholder).
- [ ] Front: estados loading/success/error + mock API.
- [ ] Front: advertencias de confianza y exportación básica.
- [ ] Back/ML: baseline con mean+std (ej. U-Net + MC Dropout) y `/predict` real.
- [ ] Back/ML: métricas iniciales (PSNR/SSIM/NLL/correlación error-std) cuando aplique.
**Gate:** se puede elegir caso y ver reconstrucción + incertidumbre en la web.

### Fase 2 — Núcleo científico y calibración
**Objetivo:** incertidumbre confiable y plausibilidad física.
- [ ] Mejorar fidelidad por modalidad (bordes, periodicidad, granos).
- [ ] Calibrar std (cobertura ~68%/95%, curva de calibración).
- [ ] Identificar fallos por modalidad x máscara.
- [ ] Front: "Trust filter" (umbral de confianza).
- [ ] Front: diagnóstico (error vs incertidumbre / calibración).
- [ ] Front: zoom/pan sincronizado (mejora).
**Gate:** la incertidumbre sube en regiones difíciles y está calibrada cuantitativamente.

### Fase 3 — Evaluación batch y casos de fallo
**Objetivo:** cumplir entregables del jurado.
- [ ] Inferencia masiva 122x6 y export de resultados (mean, std, CSV/JSON).
- [ ] Documentar modos de fallo con ejemplos.
- [ ] Front: vista benchmark global (modalidad x máscara).
- [ ] Front: galería éxito vs fallo (resultados precalculados).
**Gate:** benchmark completo y exportable para demo/reporte.

### Fase 4 — Reporte, pulido y demo
**Objetivo:** cierre de entrega.
- [ ] Write-up corto: arquitectura, calibración de std, métricas, fallos.
- [ ] Demo ensayada (3 min), narrativa visual clara.
- [ ] Reproducibilidad (README/scripts) y video de respaldo.
**Gate:** demo estable + reporte entregado.

## MVP v0 (alcance concreto para empezar)

### Incluye (ahora)
- Pantalla única (o flujo simple) con:
  - panel de entrada: upload de imagen, selector de modalidad, selector de tipo de daño, botón "Reconstruir".
  - panel de estado: idle / cargando / error / listo.
  - panel de salida: Original, Máscara, Reconstruida, Incertidumbre.
  - bloque de "Confianza y advertencias" (texto claro, no técnico).
  - botón de descarga (PNG/JSON mock).
- Datos mock realistas para no bloquear desarrollo por backend.
- Diseño claro tipo herramienta científica (prioridad: legibilidad de resultados).

### No incluye (por ahora)
- Autenticación/usuarios.
- Historial de ejecuciones.
- Entrenamiento de modelo desde la web.
- Detección automática real de máscara.
- Métricas avanzadas en tiempo real (PSNR/SSIM reales) salvo mock.

### Flujo MVP (usuario)
1. Cargar imagen de microscopía.
2. Seleccionar modalidad (AFM Height, PFM Amplitude, Topography, KPFM, HAADF-STEM).
3. Seleccionar tipo de dato faltante (6 tipos del desafío).
4. Presionar "Reconstruir".
5. Ver original/máscara/reconstrucción/incertidumbre.
6. Leer advertencias de confianza.
7. Descargar resultado.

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
