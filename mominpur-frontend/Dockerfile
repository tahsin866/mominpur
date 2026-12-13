# syntax=docker/dockerfile:1

# Base image
FROM node:20-alpine AS base

# Dependency stage — package.json না বদলালে এই ধাপ ক্যাশ থেকে আসে
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline --no-audit --no-fund

# Build stage
FROM base AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# .next/cache রেখে দেওয়া হয়, তাই পরের build-এ শুধু বদলানো অংশ আবার compile হয়
RUN --mount=type=cache,target=/app/.next/cache npm run build

# Runner stage
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

ENV PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
