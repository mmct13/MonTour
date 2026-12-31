# Outils de fabrication des vidéos : navigateur, FFmpeg et Node. Rien n'est installé sur l'ordinateur.
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /outils
RUN npm init -y >/dev/null && npm install --no-audit --no-fund puppeteer-core@24
ENV NODE_PATH=/outils/node_modules
WORKDIR /film
