FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libreoffice \
    ffmpeg \
    poppler-utils \
    imagemagick \
    ghostscript \
    p7zip-full \
    zip \
    unzip \
    tar \
    gzip \
    ca-certificates \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

# ImageMagick blocks some PDF operations by policy in many distributions.
# FileShift only uses it for controlled temporary conversion files.
RUN sed -i 's/rights="none" pattern="PDF"/rights="read|write" pattern="PDF"/' /etc/ImageMagick-6/policy.xml || true

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .

ENV NODE_ENV=production
EXPOSE 5000
CMD ["npm", "start"]
