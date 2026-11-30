# Build stage: compile JS/SCSS and copy assets into dist/
FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY gulpfile.js ./
COPY src/ ./src/
COPY scss/ ./scss/
COPY images/ ./images/
COPY sound/ ./sound/
RUN npx gulp build

# Runtime stage: serve the static files with nginx
FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html/dist
COPY index.html /usr/share/nginx/html/

EXPOSE 80
