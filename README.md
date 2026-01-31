# Cronometro

Aplicacion web de cronometro con vista de control y vista de display, sincronizadas en tiempo real.

## Requisitos

- Node.js (recomendado 18+)

## Instalacion

```bash
npm install
```

## Ejecutar en local

```bash
npm start
```

Luego abre en el navegador:
- Controlador: `http://localhost:3000/`
- Display: `http://localhost:3000/display?room=TU_SALA`

## Estructura

- `server.js`: servidor HTTP y WebSocket.
- `public/`: archivos estaticos (HTML, CSS, JS).

## Despliegue

Este proyecto incluye configuracion para Fly (`fly.toml`) y Docker (`Dockerfile`).

## Licencia

MIT
