import { extname, resolve } from 'node:path';
import express from 'express';

export function serveWeb() {
  const webDir = resolve(__dirname, '../../web/dist');
  const indexFile = resolve(webDir, 'index.html');
  const web = express.Router();

  web.use(express.static(webDir, { index: false, redirect: false }));
  web.get(/.*/, (request, response, next) => {
    if (/^\/assets(?:\/|$)/i.test(request.path) || extname(request.path) || !request.accepts('html')) {
      return next();
    }

    return response.sendFile(indexFile);
  });

  return (request, response, next) => {
    if (/^\/(?:api|admin)(?:\/|$)/i.test(request.path)) {
      return next();
    }

    return web(request, response, next);
  };
}
