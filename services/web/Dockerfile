FROM node:20-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
COPY shared ./shared
COPY services/web ./services/web
RUN npm install && npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["node", "dist/services/web/src/server.js"]
