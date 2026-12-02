FROM node:18-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
ENV PUBLIC_URL=/emp REACT_APP_API_URL=/emp/api DISABLE_ESLINT_PLUGIN=true
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html/emp
EXPOSE 80
