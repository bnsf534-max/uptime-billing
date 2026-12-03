FROM node:22-alpine AS base
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# Uncomment if using TypeScript or a frontend build step:
# RUN npm run build

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

# Replace server.js / dist/index.js with your actual entry point
CMD ["node", "server.js"]
