FROM node:22-alpine
WORKDIR /proxy
COPY server.mjs ./
ENV PORT=8791
EXPOSE 8791
CMD ["node", "server.mjs"]
