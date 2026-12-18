FROM node:24-bookworm-slim
WORKDIR /app
COPY server.cjs ./
COPY public ./public
RUN mkdir /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=3000 DB=/data/gymnexagen.sqlite NO_DEMO=1
VOLUME ["/data"]
EXPOSE 3000
CMD ["node","server.cjs"]
