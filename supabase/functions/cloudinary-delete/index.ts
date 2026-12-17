import { allowedOrigin, corsHeaders, jsonResponse, requireApprovedAdmin } from '../_shared/admin.ts';

Deno.serve(async (request) => {
  const origin = allowedOrigin(request);
  const cors = corsHeaders(origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405, cors);
  if (request.headers.has('Origin') && !origin) return jsonResponse({ error: 'Origin is not allowed.' }, 403, cors);

  try {
    await requireApprovedAdmin(request);
    const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
    const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
    const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');
    if (!cloudName || !apiKey || !apiSecret) {
      return jsonResponse({ error: 'Cloudinary deletion is not configured. Set the server-side Cloudinary credentials.' }, 503, cors);
    }

    const body = await request.json().catch(() => null);
    const publicId = typeof body?.publicId === 'string' ? body.publicId.trim() : '';
    if (!publicId || publicId.length > 240 || !/^[A-Za-z0-9/_-]+$/.test(publicId)) {
      return jsonResponse({ error: 'A valid Cloudinary public ID is required.' }, 400, cors);
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signatureSource = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(signatureSource));
    const signature = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const form = new URLSearchParams({ public_id: publicId, timestamp, api_key: apiKey, signature });
    const cloudinaryResponse = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const result = await cloudinaryResponse.json().catch(() => ({}));
    if (!cloudinaryResponse.ok || result.result !== 'ok' && result.result !== 'not found') {
      return jsonResponse({ error: 'Cloudinary could not delete this image.' }, 502, cors);
    }
    return jsonResponse({ deleted: result.result === 'ok', result: result.result }, 200, cors);
  } catch (error) {
    if (error instanceof Response) return jsonResponse({ error: await error.text() }, error.status, cors);
    return jsonResponse({ error: 'Image deletion failed unexpectedly. Please try again.' }, 500, cors);
  }
});
