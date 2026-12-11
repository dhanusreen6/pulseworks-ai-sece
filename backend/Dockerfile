FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY index.js ./

ENV NODE_ENV=production
ENV PORT=3001
ENV LOG_TO_FILE=false

RUN mkdir -p /app/logs && chown -R node:node /app/logs && chmod 0755 /app/logs

EXPOSE 3001

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]