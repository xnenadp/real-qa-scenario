FROM mcr.microsoft.com/playwright:v1.46.0-jammy

WORKDIR /tests

COPY package.json ./
RUN npm install

COPY . .

CMD ["npx", "playwright", "test"]
