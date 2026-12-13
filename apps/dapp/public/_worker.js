/**
 * Cloudflare Pages advanced mode worker.
 *
 * A static Next export writes the React Server Component payload for each
 * route as `<route>/index.txt`. Next's client router asks for the same route
 * with `?_rsc=...` and expects `text/x-component`, but a plain static host
 * answers with index.html, so client navigation silently fails. Serve the
 * generated payload for those requests and fall back to the assets otherwise.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.searchParams.has("_rsc")) {
      const path = url.pathname.endsWith("/") ? `${url.pathname}index.txt` : `${url.pathname}/index.txt`;
      const asset = await env.ASSETS.fetch(new URL(path, url.origin));
      if (asset.ok) {
        return new Response(asset.body, {
          status: 200,
          headers: { "content-type": "text/x-component; charset=utf-8", "cache-control": "no-store" },
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
