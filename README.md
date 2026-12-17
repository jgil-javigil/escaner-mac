# Escáner MAC

App web (Android e iPhone) para inventariar equipos: escanea con la cámara la **MAC** y el **número de serie** de cada equipo y los guarda en una hoja de Google Drive, con nombre e IP para OpenGnsys (a4fes00 = profesor, a4fes01…).

- `index.html` — la app (cámara en directo con ZXing / BarcodeDetector).
- `config.js` — URL del script de la hoja y enlace a la hoja.
- `apps-script/Codigo.gs` — script que se pega en la hoja (Extensiones → Apps Script) y se implementa como aplicación web.
- `ICONO/` — iconos de la app.
