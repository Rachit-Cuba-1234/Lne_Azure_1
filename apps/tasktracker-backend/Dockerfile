FROM node:18-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=3001
EXPOSE 3001
CMD ["node", "src/index.js"]
