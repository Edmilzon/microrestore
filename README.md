# MicroRestore AI

Sistema web para **reconstrucción de imágenes de microscopía con estimación de incertidumbre**, desarrollado en el contexto del desafío:

**1.27 — Trust the Fill: Uncertainty-Aware Inpainting of AFM, PFM, KPFM and STEM Images**  
Microscopy Hackathon (Kalinin Group)

## Resumen

MicroRestore busca reconstruir regiones faltantes en imágenes de microscopía (AFM, PFM, KPFM, Topography y HAADF-STEM) sin limitarse a "rellenar" píxeles. El sistema debe entregar:

- una **imagen reconstruida**,
- un **mapa de incertidumbre por píxel**,
- y señales claras sobre qué zonas son confiables y cuáles no deberían usarse para conclusiones científicas.

La idea central es combinar reconstrucción + incertidumbre + plausibilidad física.

## Problema

En microscopía de exploración se pierden datos por causas comunes:

- líneas omitidas para acelerar el escaneo,
- escaneos interrumpidos antes de terminar,
- defectos o suciedad en la punta,
- píxeles/regiones dañadas o sin información.

Esto afecta el análisis científico. El objetivo es recuperar información faltante de forma útil, pero también **explicitar la confianza** de la predicción.

## Datos del desafío

Según la descripción oficial del desafío, el conjunto incluye **122 imágenes monocromáticas de 256×256**:

| Modalidad      | Cantidad |
|----------------|----------:|
| AFM Height     | 21 |
| PFM Amplitude  | 21 |
| Topography     | 51 |
| KPFM           | 10 |
| HAADF-STEM     | 19 |
| **Total**      | **122** |

### Qué representa cada modalidad

| Modalidad | Qué representa |
|---|---|
| AFM | Topografía de superficie a escala nanométrica |
| PFM | Respuesta piezoeléctrica de materiales |
| KPFM | Potencial de contacto / propiedades eléctricas superficiales |
| Topography | Relieve y características de la superficie |
| HAADF-STEM | Contraste de materiales en microscopía electrónica de transmisión de barrido |

## Tipos de datos faltantes (máscaras)

El sistema debe contemplar 6 patrones de pérdida:

| Tipo | Descripción |
|---|---|
| Scan lines | Líneas completas de escaneo ausentes |
| Random lines | Líneas aleatorias faltantes |
| Large regions | Regiones grandes eliminadas |
| Small holes | Pequeños agujeros dentro de la imagen |
| Dropped pixels | Píxeles individuales perdidos |
| Early stopped scans | Escaneos incompletos |

## Entregables esperados

1. **Imagen reconstruida** (relleno de regiones faltantes).
2. **Mapa de incertidumbre** (media reconstruida + desviación estándar por píxel).
3. **Reconstrucción físicamente plausible** (preservando estructuras como paredes de dominio, granos y patrones periódicos).
4. **Documento breve** con método y limitaciones.

## Enfoque propuesto

La propuesta es construir un pipeline modular de reconstrucción probabilística:

```text
Imagen original
      ↓
Generador de máscaras / entrada con datos faltantes
      ↓
Modelo de reconstrucción
      ↓
Múltiples predicciones
   ↙         ↘
Media      Incertidumbre (std)
   ↘         ↙
 Validación científica / métricas
      ↓
 Visualización y exportación
```

### Principios de diseño

- **Reconstrucción multimodal:** soportar las 5 modalidades.
- **Incertidumbre real:** la incertidumbre debe correlacionarse con el error.
- **Consistencia física:** evitar reconstrucciones visualmente "lindas" pero físicamente inválidas.
- **Generalización:** funcionar con distintos tipos de máscara.

### Stack tentativo

| Componente | Tecnología propuesta |
|---|---|
| Frontend | React + Vite |
| Backend | API de servicios (a definir por el equipo backend) |
| ML | Python, PyTorch |
| Imagen | NumPy, OpenCV, scikit-image |
| Visualización | Matplotlib / componentes web |
| Modelo base | U-Net (baseline) |
| Incertidumbre | Ensembles o Monte Carlo Dropout |

> Las tecnologías de ML/backend son propuestas de trabajo y pueden ajustarse según el avance del equipo.

## Visión del producto web

La app web (enfoque actual del equipo) permitirá:

1. Cargar una imagen de microscopía.
2. Seleccionar la modalidad.
3. Definir o detectar la región faltante.
4. Ejecutar la reconstrucción.
5. Visualizar imagen original, máscara, reconstrucción y mapa de incertidumbre.
6. Descargar resultados.
7. Ver advertencias sobre regiones no confiables.

Esto separa responsabilidades:

- **Frontend:** interfaz y visualización (este repositorio, carpeta `frontend/`).
- **Backend:** inferencia, procesamiento y endpoints (compañero de equipo).

## Estado del proyecto

**Estado actual:** fase inicial / setup.

- [x] Frontend React + Vite creado (`frontend/`).
- [x] Documentación base del proyecto (`README.md`, `AGENTS.md`).
- [ ] Definición de MVP y contrato API frontend-backend.
- [ ] UI funcional con datos mock.
- [ ] Backend de inferencia.
- [ ] Integración end-to-end.
- [ ] Modelo baseline de reconstrucción.
- [ ] Estimación de incertidumbre.
- [ ] Validación y métricas.

## Estructura del repositorio

```text
.
├── AGENTS.md          # Contexto vivo para agentes/colaboradores
├── README.md          # Este archivo
└── frontend/          # Aplicación web React + Vite
    ├── public/
    ├── src/
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Cómo ejecutar el frontend

Requisitos: Node.js y npm instalados.

```bash
cd frontend
npm install
npm run dev
```

Comandos útiles:

```bash
npm run build    # build de producción
npm run preview  # previsualizar build
npm run lint     # lint con oxlint
```

## Fases de desarrollo (plan)

### Fase 0 — Setup y alineación (completada)
- [x] Inicializar repo y frontend (React + Vite).
- [x] Crear documentación base (`README.md`, `AGENTS.md`).
- [x] Definir fases y MVP.

### Fase 1 — MVP web (frontend-first) **(siguiente)**
Objetivo: demo funcional en UI con datos mock, sin depender del backend.

- [ ] Limpiar plantilla inicial y crear layout base.
- [ ] Formulario de entrada: imagen + modalidad + tipo de dato faltante.
- [ ] Vista de resultados: original, máscara, reconstrucción, incertidumbre.
- [ ] Estados de UI: idle / cargando / éxito / error.
- [ ] Mock de API y estructura de respuesta alineada al contrato.
- [ ] Advertencias de confianza y limitaciones científicas.
- [ ] Exportación básica (imagen/JSON mock).

**Definición de listo (MVP v0):** se puede cargar una imagen, elegir modalidad y tipo de daño, ejecutar una reconstrucción simulada y visualizar resultado + mapa de incertidumbre + advertencias.

### Fase 2 — Integración backend/ML mínima
- [ ] Acordar contrato API final.
- [ ] Conectar frontend con `POST /api/reconstruct` y `GET /api/health`.
- [ ] Manejar errores reales y tiempos de procesamiento.

### Fase 3 — Calidad científica y robustez
- [ ] Soporte completo de los 6 tipos de máscaras.
- [ ] Mejorar visualización de incertidumbre (escala/leyenda/umbrales).
- [ ] Comparación con ground truth y métricas (cuando aplique).
- [ ] Documentar casos de fallo.

### Fase 4 — Demo y entrega
- [ ] Pulir UX para demo.
- [ ] Documentar método, límites y resultados.
- [ ] Preparar casos reproducibles.

## MVP v0 (lo que vamos a construir primero)

**Incluye:**
- Carga de imagen.
- Selección de modalidad (AFM Height, PFM Amplitude, Topography, KPFM, HAADF-STEM).
- Selección de tipo de dato faltante (scan lines, random lines, large regions, small holes, dropped pixels, early stopped scans).
- Botón "Reconstruir" (simulado con mock).
- Visualización en 4 paneles: Original / Máscara / Reconstrucción / Incertidumbre.
- Mensajes de confianza/advertencia.
- Descarga básica de resultados (mock).

**No incluye (todavía):**
- autenticación,
- historial,
- entrenamiento desde la web,
- detección automática real de máscara,
- métricas científicas reales en producción.

## Equipo y roles (propuesto)

| Área | Responsabilidad |
|---|---|
| Frontend | UI web, visualización, flujo de usuario |
| Backend | API, orquestación de servicios, inferencia |
| Machine Learning | Modelo de reconstrucción y optimización |
| Computer Vision | Máscaras, pre/postprocesamiento, evaluación visual |
| Incertidumbre | Calibración y generación de mapas de confianza |
| Ciencia de materiales | Validación de plausibilidad física |

## Referencias

- Desafío 1.27 (repo oficial): https://github.com/KalininGroup/Mic-hackathon-2025/tree/main/Projects/1.27-trust-the-fill
- Hackathon (Kalinin Group): https://github.com/KalininGroup/Mic-hackathon-2025
- PyTorch: https://pytorch.org/docs/stable/index.html
- U-Net (paper): https://arxiv.org/abs/1505.04597
- MONAI: https://monai.io/
- OpenCV: https://docs.opencv.org/

## Contacto del desafío

- **Aditya Raghavan** — University of Tennessee, Knoxville  
- Email: araghav@vols.utk.edu

## Nota importante

Este proyecto trabaja con imágenes digitales del desafío (no requiere microscopio físico). Las reconstrucciones generadas por IA son **estimaciones** y no deben interpretarse como mediciones experimentales originales sin validación.