FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY public public
COPY server server
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
