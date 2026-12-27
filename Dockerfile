# Imagen nginx sin root: escucha en 8080 y no corre como usuario privilegiado
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY --chown=nginx:nginx index.html style.css main.js theme.js /usr/share/nginx/html/
COPY --chown=nginx:nginx img/ /usr/share/nginx/html/img/

EXPOSE 8080
