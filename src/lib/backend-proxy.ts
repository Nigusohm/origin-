export async function proxyToBackend(request: Request, backendPath: string) {
  try {
    const backendUrl = process.env.BACKEND_URL?.trim()
      || (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:4000' : undefined);
    if (!backendUrl) {
      throw new Error('Set BACKEND_URL to the deployed backend origin in the cPanel application environment.');
    }

    const url = new URL(request.url);
    const target = `${backendUrl.replace(/\/+$/, '')}${backendPath}${url.search}`;
    const headers = new Headers();
    for (const name of ['accept', 'content-type', 'authorization', 'x-admin-session-token', 'cookie']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    const isGetOrHead = ['GET', 'HEAD'].includes(request.method);
    const body = isGetOrHead ? undefined : Buffer.from(await request.arrayBuffer());
    const res = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(30_000),
    });

    const responseHeaders = new Headers(res.headers);
    // fetch decompresses upstream bodies. Forwarding their old encoding or
    // length makes browsers reject otherwise successful proxy responses.
    const connectionHeaders = (responseHeaders.get('connection') || '').split(',');
    for (const name of [
      ...connectionHeaders, 'connection', 'keep-alive', 'proxy-authenticate',
      'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade',
      'content-encoding', 'content-length',
    ]) {
      if (name.trim()) responseHeaders.delete(name.trim());
    }

    // Keep separate cookies separate, including Expires attributes with commas.
    const cookies = res.headers.getSetCookie();
    responseHeaders.delete('set-cookie');
    for (const cookie of cookies) responseHeaders.append('set-cookie', cookie);

    const noBody = request.method === 'HEAD' || [204, 205, 304].includes(res.status);
    return new Response(noBody ? null : res.body, {
      status: res.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error(`[backend-proxy] ${backendPath}:`, error instanceof Error ? error.message : 'Request failed');
    return Response.json(
      { error: 'Backend service unavailable. Please try again in a moment.' },
      { status: 503 },
    );
  }
}
