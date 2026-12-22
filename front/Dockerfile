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
RUN --network=none RAYON_NUM_THREADS=2 npm run build

FROM node:24-bookworm-slim AS release
WORKDIR /web
COPY --from=publish /web/.output/ .output/
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
USER node
EXPOSE 3001
CMD ["node",".output/server/index.mjs"]

FROM mcr.microsoft.com/playwright:v1.66.0-noble AS browser
WORKDIR /suite
COPY tests/browser/package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY --from=publish /web/.output ./.output
COPY tests/browser/*.mjs ./
USER pwuser
CMD ["npm", "test"]

# Railway builds the last stage. Local Compose selects development explicitly.
FROM release AS railway
COPY railway.mjs ./
ENV UAITATU_EVENTS=1
CMD ["node","railway.mjs"]
