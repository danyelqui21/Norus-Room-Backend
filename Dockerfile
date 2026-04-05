FROM node:20-alpine AS builder
ARG SERVICE=auth-service
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN ./node_modules/.bin/nest build ${SERVICE}

FROM node:20-alpine
ARG SERVICE=auth-service
ENV SERVICE=${SERVICE}
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
ENV NODE_ENV=production
CMD node dist/apps/${SERVICE}/main
