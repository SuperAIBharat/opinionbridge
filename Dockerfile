# =============================================================================
# OpinionBridge — Production Multi-Stage Dockerfile (GCP Cloud Run Ready)
# Privacy-first clinical consultation note comparison platform
# =============================================================================

# --- Stage 1: Build Environment ---
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and configuration
COPY . .

# Run TypeScript typecheck and build production assets
RUN npm run build

# --- Stage 2: Hardened Production Runtime ---
FROM nginx:alpine-slim

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy compiled SPA production assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Custom hardened NGINX configuration with security headers & SPA fallback
RUN cat <<'EOF' > /etc/nginx/conf.d/default.conf
server {
    listen 8080;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # Security Headers
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self' https: data: blob: 'unsafe-inline'; connect-src 'self' https://*.firebaseio.com https://*.googleapis.com;" always;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # SPA routing fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Health check probe for GCP Cloud Run
    location /healthz {
        access_log off;
        return 200 "healthy\n";
    }
}
EOF

# Expose Cloud Run default container port
EXPOSE 8080

# Run nginx in foreground as non-daemon
CMD ["nginx", "-g", "daemon off;"]
