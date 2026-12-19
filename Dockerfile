# Build the site, then serve it (and the contact form API) with Node.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# public address for the sitemap and canonical links (Railway passes service variables as build args)
ARG SITE_URL
ARG VITE_SITE_URL
ENV SITE_URL=$SITE_URL VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
COPY src/content/contact-services.json src/content/seo.json ./src/content/
EXPOSE 8080
CMD ["node", "server/index.mjs"]
