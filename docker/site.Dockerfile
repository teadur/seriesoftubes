# The game itself as a container, for a copy on your own address (docs/SELF-HOSTING.md). seriesoftub.es is GitHub Pages
# and never runs this (docs/adr/0001-github-pages-only.md). The site is built when the container starts, so the SOT_*
# settings are plain environment variables:
#   docker build -f docker/site.Dockerfile -t tubes-site .
#   docker run --rm -p 8080:8080 -e SOT_SITE_URL=https://tubes.example.org -e SOT_STATS_URL= -e SOT_RELAY_URL= tubes-site
FROM node:24-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

WORKDIR /series-of-tubes

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts && npm cache clean --force

# What scripts/build.js reads. Owned by root and read-only to the server, which runs as node.
COPY CHANGELOG.md ./
COPY src ./src
COPY site ./site
COPY scripts ./scripts
COPY federation ./federation
COPY relay/internal/authority/keys.json ./relay/internal/authority/keys.json

USER node
EXPOSE 8080
CMD ["node", "scripts/serve-site.js"]
