FROM node:24-bookworm-slim AS build
WORKDIR /web
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /suite
COPY tests/browser/package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY --from=build /web/.output ./.output
COPY tests/browser/*.mjs ./
USER pwuser
CMD ["npm", "test"]
