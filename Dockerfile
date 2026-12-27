# Imagen nginx sin root: escucha en 8080 y no corre como usuario privilegiado
FROM nginxinc/nginx-unprivileged:1.31.7-alpine3.24

# Aplicar los parches de seguridad publicados después de construida la imagen base
USER root
RUN apk upgrade --no-cache
USER 101

COPY --chown=nginx:nginx index.html style.css main.js theme.js /usr/share/nginx/html/
COPY --chown=nginx:nginx img/ /usr/share/nginx/html/img/

EXPOSE 8080
