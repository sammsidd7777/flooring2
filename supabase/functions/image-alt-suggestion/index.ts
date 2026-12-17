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
    const apiKey = Deno.env.get('AI_API_KEY');
    const baseUrl = (Deno.env.get('AI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const model = Deno.env.get('AI_MODEL') || 'gpt-4o-mini';
    if (!cloudName || !apiKey) {
      return jsonResponse({
        error: 'Image alt-text suggestions are unavailable. Configure CLOUDINARY_CLOUD_NAME and the server-side AI_API_KEY secret.',
        code: 'VISION_PROVIDER_NOT_CONFIGURED',
      }, 503, cors);
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Send a valid JSON image description request.' }, 400, cors);
    }

    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl : '';
    let image: URL;
    try {
      image = new URL(imageUrl);
    } catch {
      return jsonResponse({ error: 'Choose a valid image before requesting a suggestion.' }, 400, cors);
    }
    if (image.protocol !== 'https:' || image.hostname !== 'res.cloudinary.com' || !image.pathname.startsWith(`/${cloudName}/image/upload/`)) {
      return jsonResponse({ error: 'The image must be stored in this Cloudinary account.' }, 400, cors);
    }

    const context = typeof body.context === 'string' ? body.context.trim().slice(0, 400) : '';
    let endpoint: URL;
    try {
      endpoint = new URL(`${baseUrl}/chat/completions`);
    } catch {
      return jsonResponse({ error: 'The configured vision-provider URL is invalid.' }, 503, cors);
    }
    if (endpoint.protocol !== 'https:') {
      return jsonResponse({ error: 'The vision-provider URL must use HTTPS.' }, 503, cors);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 120,
          messages: [{
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Describe only visible image content in one concise, natural alt-text sentence. Do not guess hidden details, add keywords, or begin with "image of".${context ? ` Context for accurate naming: ${context}.` : ''} Return JSON only with the shape {"altText":"..."}.`,
              },
              { type: 'image_url', image_url: { url: image.href, detail: 'low' } },
            ],
          }],
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        return jsonResponse({ error: 'The vision provider could not analyze this image.', code: 'VISION_PROVIDER_ERROR' }, 502, cors);
      }

      const result = await response.json().catch(() => null);
      const content = result?.choices?.[0]?.message?.content;
      let altText = '';
      try {
        const parsed = JSON.parse(typeof content === 'string' ? content : '');
        altText = typeof parsed.altText === 'string' ? parsed.altText.trim() : '';
      } catch {
        altText = '';
      }
      if (!altText || altText.length > 180 || /[\r\n<>]/.test(altText)) {
        return jsonResponse({ error: 'The vision provider returned no usable alt-text suggestion.', code: 'VISION_INVALID_RESULT' }, 502, cors);
      }
      return jsonResponse({ altText }, 200, cors);
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === 'AbortError';
      return jsonResponse({
        error: timedOut ? 'Image description timed out. Try again shortly.' : 'The vision provider is unavailable.',
        code: timedOut ? 'VISION_TIMEOUT' : 'VISION_UNAVAILABLE',
      }, timedOut ? 504 : 502, cors);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (error instanceof Response) return jsonResponse({ error: await error.text() }, error.status, cors);
    return jsonResponse({ error: 'The alt-text suggestion could not be generated.' }, 500, cors);
  }
});
