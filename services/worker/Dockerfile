FROM node:20-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
COPY shared ./shared
COPY services/worker ./services/worker
RUN npm install && npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4002
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist
EXPOSE 4002
CMD ["node", "dist/services/worker/src/server.js"]
