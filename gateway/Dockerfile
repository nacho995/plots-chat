# Nest gateway. Two stages: compile with the dev dependencies, run without them.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist

# The image ships an unprivileged "node" user.
USER node
# Reachable from the other containers; the port is not published to the host.
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["node", "dist/main.js"]
