// Opencode Go header proxy for OpenMAIC.
//
// Opencode Go (https://opencode.ai/zen/go/v1) rejects chat requests that
// lack an `x-opencode-session` header (400 MissingSessionID), and its
// Cloudflare front bans non-browser user agents (403, error 1010).
// OpenMAIC's openai-compatible transport cannot add either header, so this
// sidecar sits between OpenMAIC and Opencode Go: it injects the session
// header, a browser user agent, and the real API key (from the
// OPENCODE_API_KEY environment variable), then streams the response back.
//
// OpenMAIC points its provider baseUrl at http://ocproxy:8791/v1 and may
// send any placeholder key; this proxy replaces the Authorization header.

import http from 'node:http';
import https from 'node:https';

const PORT = Number(process.env.PORT || 8791);
const UPSTREAM = (process.env.OPENCODE_UPSTREAM || 'https://opencode.ai/zen/go/v1').replace(/\/$/, '');
const API_KEY = process.env.OPENCODE_API_KEY || '';
const SESSION = process.env.OPENCODE_SESSION || 'openmaic-campus';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const upstreamUrl = new URL(UPSTREAM);
const transport = upstreamUrl.protocol === 'http:' ? http : https;

const server = http.createServer((req, res) => {
  if (req.url === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, keyConfigured: Boolean(API_KEY) && API_KEY !== 'paste-real-key-in-coolify' }));
    return;
  }

  // Strip the local /v1 prefix; UPSTREAM already ends with /v1.
  const path = req.url.replace(/^\/v1(?=\/|$)/, '') || '/';
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    const headers = {
      'content-type': req.headers['content-type'] || 'application/json',
      accept: req.headers.accept || 'application/json',
      authorization: `Bearer ${API_KEY}`,
      'x-opencode-session': SESSION,
      'user-agent': USER_AGENT,
      'content-length': body.length,
    };
    const upReq = transport.request(
      {
        protocol: upstreamUrl.protocol,
        hostname: upstreamUrl.hostname,
        port: upstreamUrl.port || (upstreamUrl.protocol === 'http:' ? 80 : 443),
        path: upstreamUrl.pathname.replace(/\/$/, '') + path,
        method: req.method,
        headers,
      },
      (upRes) => {
        const outHeaders = { ...upRes.headers };
        delete outHeaders['content-length'];
        delete outHeaders['transfer-encoding'];
        delete outHeaders['content-encoding'];
        res.writeHead(upRes.statusCode || 502, outHeaders);
        upRes.pipe(res);
      },
    );
    upReq.on('error', (err) => {
      if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: { message: `ocproxy upstream error: ${err.message}` } }));
    });
    // Long generations: no socket timeout on the upstream leg.
    upReq.setTimeout(0);
    upReq.end(body);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`ocproxy listening on :${PORT} -> ${UPSTREAM} (key ${API_KEY ? 'set' : 'MISSING'})`);
});
