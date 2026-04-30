FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --legacy-peer-deps

COPY . .

RUN npm run build

# ─── Production image ────────────────────────────────────────────────────────

FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --legacy-peer-deps --omit=dev && npm run prisma:generate

COPY --from=builder /app/dist ./dist

EXPOSE 3005

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
