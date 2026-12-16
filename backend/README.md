

## Método de reconstrucción y prueba local

```powershell
npm ci
npm run demo:front
npm start
```
1. Se ocultan las mediciones señaladas antes de normalizar y estimar. Cada píxel visible conserva exactamente su valor en la salida numérica.
2. Se combinan una interpolación que favorece la dirección de menor contraste (55 %), interpolación lineal en cuatro ejes (25 %) y dos promedios locales (15 % y 5 %). El método híbrido combina 90 % de esa media con 10 % de la propuesta de Gemini, acotada al rango visible.
3. La desviación estimada combina la dispersión de los métodos y una penalización según la distancia al dato visible. Con suficiente información se aparta temporalmente cerca del 10 % de las observaciones. El error cuadrático medio de esa prueba interna, agrupado según la dispersión, fija un mínimo para la desviación estimada. En los píxeles medidos se asigna cero porque el modelo no estima ruido instrumental.
4. Cuando hay referencia, el error se calcula únicamente en los huecos. MAE y RMSE menores indican menos error. PSNR usa el rango de la referencia en dB. La cobertura mide la fracción de huecos con error absoluto menor o igual a dos desviaciones. La correlación mide la asociación entre el error absoluto y la desviación. Los indicadores indefinidos se guardan como null.
5. Los huecos grandes pueden ocultar rasgos relevantes. La incertidumbre requiere calibración independiente y los resultados deben revisarse antes de usarlos con fines científicos.
