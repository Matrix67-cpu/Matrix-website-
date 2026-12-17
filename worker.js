// MATRIX Worker: serves static assets, and decodes the Android APK
// (stored base64 in the repo) into a real .apk download at /matrix.apk.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/matrix.apk') {
      const asset = await env.ASSETS.fetch(new URL('/matrix.apk.b64', url));
      if (!asset.ok) return new Response('APK not found', { status: 404 });
      const b64 = (await asset.text()).trim();
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Response(bytes, {
        headers: {
          'Content-Type': 'application/vnd.android.package-archive',
          'Content-Disposition': 'attachment; filename="matrix.apk"',
          'Cache-Control': 'public, max-age=300',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
