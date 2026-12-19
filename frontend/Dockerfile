FROM node:22-alpine AS dependencies
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci

FROM dependencies AS build
COPY frontend/ .
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv
COPY infrastructure/Caddyfile /etc/caddy/Caddyfile
