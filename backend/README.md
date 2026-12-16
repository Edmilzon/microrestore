

```powershell
npm ci
npm run demo:front
npm start
```
1. Se ocultan las mediciones señaladas antes de normalizar y estimar. Cada píxel visible conserva exactamente su valor en la salida numérica.
2. Se combinan una interpolación que favorece la dirección de menor contraste (55 %), interpolación lineal en cuatro ejes (25 %) y dos promedios locales (15 % y 5 %). El método híbrido combina 90 % de esa media con 10 % de la propuesta de Gemini, acotada al rango visible.
3. La desviación estimada combina la dispersión de los métodos y una penalización según la distancia al dato visible. Con suficiente información se aparta temporalmente cerca del 10 % de las observaciones. El error cuadrático medio de esa prueba interna, agrupado según la dispersión, fija un mínimo para la desviación estimada. En los píxeles medidos se asigna cero porque el modelo no estima ruido instrumental.
4. Cuando hay referencia, el error se calcula únicamente en los huecos. MAE y RMSE menores indican menos error. PSNR usa el rango de la referencia en dB. La cobertura mide la fracción de huecos con error absoluto menor o igual a dos desviaciones. La correlación mide la asociación entre el error absoluto y la desviación. Los indicadores indefinidos se guardan como null.
5. En la muestra sintética de granos, la cobertura fue 94,6 % en líneas aleatorias y 70,9 % en barrido interrumpido. No implica una fiabilidad universal. En huecos grandes puede perderse la forma de un grano o el período de una red. Gemini puede inventar detalles. El mapa necesita validación independiente con imágenes reales.
6. Para la presentación del reto compara los métodos en imágenes separadas por muestra y modalidad, usa las máscaras oficiales cuando estén disponibles e inspecciona bordes, límites de dominio y periodicidad. Declara qué imágenes son sintéticas y qué método produjo cada resultado.
