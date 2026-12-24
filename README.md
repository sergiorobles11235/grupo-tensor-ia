# Grupo Tensor IA

Sitio web video-first de **Grupo Tensor IA** (React 19 + Vite 6 + GitHub Pages), diseñado para mostrar demos técnicas reales, líneas del Laboratorio I+D, servicios de Consultoría y contacto directo.

## Desarrollo local

```bash
npm install
npm run dev
```

Compilar versión de producción:

```bash
npm run build
```

## Cómo agregar o publicar videos

Edita `src/data/videos.js`. Cuando subas un video a YouTube (público o no listado), pega el ID de la URL en el campo `youtubeId` (por ejemplo `https://youtu.be/AbCdEf12345` → `youtubeId: 'AbCdEf12345'`).

## Formulario de contacto (Web3Forms)

La clave de acceso está centralizada en `src/config.js` (`WEB3FORMS_ACCESS_KEY`) para cambiarla en una sola línea cuando lo necesites.

## Publicar en GitHub Pages (`sergiorobles11235/grupo-tensor-ia`)

1. Crea un repositorio vacío llamado `grupo-tensor-ia` en tu cuenta `sergiorobles11235`.
2. Sube la rama principal:

```bash
git push -u origin main
```

3. En **Settings → Pages → Build and deployment**, elige **Source: GitHub Actions**. El flujo `.github/workflows/deploy.yml` compila y publica automáticamente en `https://sergiorobles11235.github.io/grupo-tensor-ia/`.
