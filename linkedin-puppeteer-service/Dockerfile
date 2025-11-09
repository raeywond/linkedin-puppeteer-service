FROM node:20-slim

# Install Chromium for Puppeteer
RUN apt-get update && apt-get install -y chromium && rm -rf /var/lib/apt/lists/*

WORKDIR /app
# copy only package.json first (so Docker caches deps)
COPY package.json ./
RUN npm install --omit=dev

# now copy the rest of the app
COPY . .

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV NODE_ENV=production

EXPOSE 3000
CMD ["npm","start"]
