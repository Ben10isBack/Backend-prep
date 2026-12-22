FROM node:26.15.0-bookworm-slim
WORKDIR /opt/trail
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --workspaces=false --ignore-scripts --no-audit --no-fund
COPY services/runner/entry.mjs services/runner/driver.mjs services/runner/regression.mjs services/runner/service.mjs ./
USER 1000:1000
ENV NODE_ENV=production
ENTRYPOINT ["node","/opt/trail/entry.mjs"]
