FROM node:24-bookworm-slim AS development
WORKDIR /web
RUN chown node:node /web
USER node
COPY --chown=node:node package*.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node . .
EXPOSE 3001
CMD ["npm","run","dev","--","--host","0.0.0.0"]

FROM development AS publish
RUN npm run build

FROM node:24-bookworm-slim AS release
WORKDIR /web
COPY --from=publish /web/.output/ .output/
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
USER node
EXPOSE 3001
CMD ["node",".output/server/index.mjs"]

FROM development AS default
