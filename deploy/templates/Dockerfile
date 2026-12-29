FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN node .docker-demo-notice.mjs && npm run build

FROM node:24-bookworm-slim AS nuxt
WORKDIR /app
COPY --from=build --chown=node:node /src/.output ./
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node","server/index.mjs"]

FROM nuxt AS chat
USER root
RUN install -d -o node -g node -m 0700 /app/data
COPY --from=build /src/.docker-chat-entry.mjs /app/chat-entry.mjs
VOLUME ["/app/data"]
ENV CHAT_DATA_DIR=/app/data
USER node
CMD ["node","chat-entry.mjs"]

FROM nginxinc/nginx-unprivileged:stable-alpine AS vue
COPY --from=build /src/dist /usr/share/nginx/html
RUN printf 'server { listen 3000; root /usr/share/nginx/html; location ^~ /chat/ { add_header X-Robots-Tag noindex always; try_files /index.html =404; } location / { try_files $uri $uri/ /index.html; } }\n' > /etc/nginx/conf.d/default.conf
EXPOSE 3000

FROM vue AS starter-vue
RUN printf '%s\n' \
  'server {' \
  '  listen 3000;' \
  '  root /usr/share/nginx/html;' \
  '  location = /mock-first { try_files /mock-first/index.html =404; }' \
  '  location = /mock-first/ { try_files /mock-first/index.html =404; }' \
  '  location = /mock-first/index.html { internal; }' \
  '  location ~ ^/llms(-full)?\.txt$ { charset utf-8; charset_types text/plain; try_files $uri =404; }' \
  '  location / { try_files $uri $uri/ =404; }' \
  '  error_page 404 /index.html;' \
  '}' > /etc/nginx/conf.d/default.conf

FROM vue AS dashboard-vue
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
