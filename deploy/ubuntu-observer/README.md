# ERIMAR Ubuntu Observer

Servicio pequeño de observación HTTP para la infraestructura ERIMAR. Se ejecuta en Render y sirve la misma página HTML que Netlify puede publicar como Deploy Preview.

## Qué hace

- `GET /healthz`: comprueba que este observador Node.js está activo.
- `GET /api/status`: consulta, desde el servidor Render, el endpoint público HTTPS `/readyz` configurado para Ubuntu.
- Sirve `public/index.html`, con el panel visual en español.
- No ejecuta SSH, shell, systemd, Docker, instalaciones ni operaciones de escritura.
- No recibe ni expone tokens; el endpoint de readiness debe ser público y no sensible.

## Configuración en Render

Configura esta variable privada solo después de confirmar el DNS del VPS:

```dotenv
ERIMAR_UBUNTU_READYZ_URL=https://REA_HOST/readyz
```

Debe ser una URL HTTPS pública que termine exactamente en `/readyz`. No se aceptan IP directas, localhost, dominios internos, query strings ni credenciales.

Sin esta variable el servicio responde `not_configured`; no interpreta la salud del propio observador como prueba de que Ubuntu esté activo.

## Render

- Runtime: Node 22.
- Root directory: `deploy/ubuntu-observer`.
- Build: `npm install --omit=dev --no-audit --no-fund`.
- Start: `npm start`.
- Health check: `/healthz`.
- Plan sugerido: Free, solo para preview y validación. Los servicios Free pueden dormirse y no tienen almacenamiento persistente; no son un servidor REA de producción.

## Netlify

El `netlify.toml` de la raíz publica este HTML desde `deploy/ubuntu-observer/public`. Si Netlify ya está conectado a este repositorio, una Pull Request generará un Deploy Preview. Desde Netlify, pega la URL pública del observador Render en el campo de conexión del HTML.

## Estados que no se deben confundir

- `/healthz` verde: Render Observer está vivo.
- Ubuntu `READY`: el VPS responde a `/readyz`.
- REA MCP conectado: requiere handshake `initialize`, `tools/list` y una llamada de solo lectura.
- Terminal ERIMAR y SOMAX: requieren recibos propios; esta página no los comprueba automáticamente.
