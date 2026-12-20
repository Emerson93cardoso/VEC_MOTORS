FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV API_URL=http://backend:8080
RUN npm run build
USER node
CMD ["npm","start"]
