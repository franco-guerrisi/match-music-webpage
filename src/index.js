// Cloudflare Worker: reverse-proxy the public share pages to the backend while
// keeping the user-facing URL on gigly-app.com (never exposing the Railway host).
// All other requests are served by the static assets binding.

const BACKEND_ORIGIN = 'https://match-music-backend-production.up.railway.app';

const SHARE_ROUTES = [
  { prefix: '/band/', toBackend: (id) => `/api/bands/share/${id}` },
  { prefix: '/profile/', toBackend: (id) => `/api/users/share/${id}` },
  { prefix: '/event/', toBackend: (id) => `/api/events/share/${id}` },
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    if (request.method === 'GET' || request.method === 'HEAD') {
      for (const route of SHARE_ROUTES) {
        if (!pathname.startsWith(route.prefix)) continue;

        const rawId = pathname.slice(route.prefix.length).replace(/\/+$/, '');
        if (!rawId || rawId.includes('/')) break;

        const id = decodeURIComponent(rawId);
        if (!id) break;

        const backendUrl = `${BACKEND_ORIGIN}${route.toBackend(encodeURIComponent(id))}${search}`;

        let backendResponse;
        try {
          backendResponse = await fetch(backendUrl, {
            method: request.method,
            headers: {
              'user-agent': request.headers.get('user-agent') || 'GiglyShareProxy/1.0',
              accept: request.headers.get('accept') || 'text/html',
              'accept-language': request.headers.get('accept-language') || 'es',
            },
            redirect: 'manual',
          });
        } catch (error) {
          return new Response('No se pudo cargar la página. Inténtalo de nuevo.', {
            status: 502,
            headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
          });
        }

        // Rebuild headers so backend-specific headers (server, cookies, redirects, etc.)
        // are never leaked to the client.
        const headers = new Headers();
        headers.set('content-type', backendResponse.headers.get('content-type') || 'text/html; charset=utf-8');
        headers.set('cache-control', 'no-store, max-age=0');
        headers.set('x-content-type-options', 'nosniff');
        headers.set('referrer-policy', 'same-origin');

        return new Response(backendResponse.body, {
          status: backendResponse.status,
          headers,
        });
      }
    }

    // Everything else: normal static asset handling (including _redirects/_headers).
    return env.ASSETS.fetch(request);
  },
};
