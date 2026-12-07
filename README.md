# Backend ligero para EventLogix

## Requisito

Node.js 24 o superior. Verifica tu versión con `node --version`.
Se utiliza `node:sqlite`, incluido en Node.js. No requiere instalar Python,
Visual Studio ni un servidor de base de datos por separado.

## Instalación y arranque

Desde esta carpeta:

```sh
npm install
npm run seed
npm start
```

La API escucha en `http://localhost:3000`.

`npm run seed` carga los datos de demostración y **borra los registros anteriores**
de eventos, asistentes, proveedores, accesos y logística. Ejecútalo al preparar
una demo nueva. Para conservar tus datos, en los siguientes arranques usa solo
`npm start`.

## Base de datos

El archivo `eventlogix.db` se guarda en esta carpeta. `db.js` crea las tablas
si no existen. Las operaciones de cada lote y la carga inicial conservan
transacciones: se confirman completas o se revierten si ocurre un error.

## Rutas

- `GET /api/eventos`
- `GET /api/asistentes`
- `GET /api/proveedores`
- `GET /api/metricas`
- `POST /api/accesos` (arreglo de registros)
- `POST /api/logistica` (arreglo de registros)

El frontend publicado en GitHub Pages necesita la URL HTTPS de una API desplegada.
`localhost:3000` sirve para pruebas locales y no publica el backend en internet.
