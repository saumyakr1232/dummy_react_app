# syntax=docker/dockerfile:1

# ---- Stage 1: build the static files ----
# We use the full Node image only to compile the app. None of this ends up
# in the final image, which keeps the shipped image tiny and free of build tools.
FROM node:22-alpine AS build
WORKDIR /app

# Copy only the manifest first so Docker can cache `npm ci` as long as
# dependencies haven't changed (a big speedup on rebuilds).
COPY package*.json ./
RUN npm ci

# Now copy the rest of the source and produce the production build in /app/dist
COPY . .
RUN npm run build

# ---- Stage 2: serve the static files with nginx ----
# This is the only image that gets shipped. It contains nginx + your built
# files, nothing else. ~50MB instead of ~1GB.
FROM nginx:1.27-alpine AS runtime

# Our SPA-aware nginx config (see nginx.conf)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the compiled assets from the build stage
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
