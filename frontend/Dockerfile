# GCN Frontend Dockerfile
# Multi-stage build for optimized production image

# Build stage
FROM node:22-alpine as builder

WORKDIR /app

# Copy package files
COPY package.json yarn.lock ./

# Install dependencies
RUN yarn install --network-timeout 100000

# Copy application code
COPY . .

# Build arguments for environment variables
ARG REACT_APP_BACKEND_URL
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL

# Build the application
RUN yarn build

# Production stage with nginx
FROM nginx:alpine

# Copy custom nginx configuration
COPY nginx.test.conf /etc/nginx/nginx.conf

# Copy built assets from builder stage
COPY --from=builder /app/build /usr/share/nginx/html

# Copy PWA files
COPY --from=builder /app/build/sw.js /usr/share/nginx/html/sw.js
COPY --from=builder /app/build/manifest.json /usr/share/nginx/html/manifest.json

# Set proper permissions (run as root for simplicity in test env)
RUN chmod -R 755 /usr/share/nginx/html

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:3000/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
