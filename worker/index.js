// Relays the only three GitHub calls the game makes, with a token and an edge cache,
// so visitors no longer share GitHub's 60 requests/hour unauthenticated limit.
const ALLOWED = /^\/api\/(users\/[\w-]+\/repos|repos\/[\w-]+\/[\w.-]+\/commits)$/;
const SEARCH = '/api/search/users';
const PASS = ['content-type', 'x-ratelimit-remaining', 'x-ratelimit-reset'];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' || !(ALLOWED.test(url.pathname) || url.pathname === SEARCH)) return new Response('Not found', { status: 404 });

    // fixed query strings: visitors cannot multiply cache entries
    let query = url.pathname.endsWith('/repos') ? '?per_page=100&sort=updated' : '?per_page=100';
    if (url.pathname === SEARCH) {
      const term = (url.searchParams.get('q') ?? '').toLowerCase();
      if (!/^[a-z0-9-]{2,39}$/.test(term)) return Response.json({ items: [] });
      query = `?q=${term}+in:login&per_page=8`;
    }
    const key = new Request(url.origin + url.pathname.toLowerCase() + query);
    const hit = await caches.default.match(key);
    if (hit) return hit;

    const headers = { 'User-Agent': 'space-invaders', Accept: 'application/vnd.github+json' };
    // must be a token limited to public repositories: anyone can call this route
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    const upstream = await fetch(`https://api.github.com${url.pathname.slice(4)}${query}`, { headers });

    const response = new Response(upstream.body, { status: upstream.status });
    for (const name of PASS) {
      const value = upstream.headers.get(name);
      if (value) response.headers.set(name, value);
    }
    if (upstream.ok) {
      response.headers.set('Cache-Control', 'public, max-age=3600');
      ctx.waitUntil(caches.default.put(key, response.clone()));
    }
    return response;
  },
};
