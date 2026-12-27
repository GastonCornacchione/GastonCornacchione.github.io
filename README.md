# Gastón Cornacchione · Portfolio

Sitio personal: desarrollo web y DevOps. Publicado en **https://gastoncornacchione.github.io**.

El sitio muestra el proyecto principal, [retail-devops-aws](https://github.com/GastonCornacchione/retail-devops-aws), con dos piezas interactivas:

- **Una corrida del pipeline**: CI con gates de seguridad (Gitleaks, Semgrep, Trivy, SonarCloud, Newman) y CD Dev → Test → aprobación → Prod.
- **La arquitectura en AWS**: tres flujos animados sobre el diagrama (una compra, un deploy y una alarma) que explican cómo se mueve una request, una imagen y una alerta por el sistema.

Las animaciones se pausan cuando no están en pantalla y se desactivan con `prefers-reduced-motion`.

## Stack

- HTML, CSS y JavaScript sin frameworks ni build.
- Tipografías Source Serif 4, Inter y JetBrains Mono (Google Fonts).
- Tema claro y oscuro (`theme.js`, con tests en Vitest).
- Imagen `nginx-unprivileged` para correrlo en contenedor sin root.

## Pipeline

`.github/workflows/deploy.yml`, en cada push y Pull Request:

1. **Tests** con Vitest.
2. **Build y escaneo** de la imagen con Trivy (falla con vulnerabilidades altas o críticas).
3. **Deploy a GitHub Pages**, solo desde `main` y solo si los dos anteriores pasaron.

## Correr en local

```bash
docker compose up            # http://localhost:8080, con los archivos montados
# o
docker build -t portfolio . && docker run --rm -p 8080:8080 portfolio
# o, sin Docker
python3 -m http.server 8080
```

Tests:

```bash
npm install
npm test
```

## Estructura

```text
index.html     contenido del sitio
style.css      estilos (tema claro y oscuro)
main.js        pipeline animado, diagrama de arquitectura, listado de aportes
theme.js       cambio de tema, con theme.test.js
img/           capturas de proyectos
Dockerfile     imagen nginx sin root
```
