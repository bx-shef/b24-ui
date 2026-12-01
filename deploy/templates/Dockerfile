FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS nuxt
WORKDIR /app
COPY --from=build --chown=node:node /src/.output ./
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node","server/index.mjs"]

FROM nginxinc/nginx-unprivileged:stable-alpine AS vue
COPY --from=build /src/dist /usr/share/nginx/html
RUN printf 'server { listen 3000; root /usr/share/nginx/html; location ^~ /chat/ { add_header X-Robots-Tag noindex always; try_files /index.html =404; } location / { try_files $uri $uri/ /index.html; } }\n' > /etc/nginx/conf.d/default.conf
EXPOSE 3000
