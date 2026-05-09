FROM node:20-alpine AS builder

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --legacy-peer-deps

RUN ./node_modules/.bin/prisma generate

COPY . .

RUN npm run build

# ─── Production image ────────────────────────────────────────────────────────

FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci --legacy-peer-deps --omit=dev && ./node_modules/.bin/prisma generate

COPY --from=builder /app/dist ./dist

EXPOSE 3006

CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/main"]
