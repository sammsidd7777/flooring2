import { allowedOrigin, corsHeaders, jsonResponse, requireApprovedAdmin } from '../_shared/admin.ts';

const qualityOptions = new Set(['standard', 'high', 'ultra']);
const scaleOptions = new Set([2, 4]);

Deno.serve(async (request) => {
  const origin = allowedOrigin(request);
  const cors = corsHeaders(origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405, cors);
  if (request.headers.has('Origin') && !origin) return jsonResponse({ error: 'Origin is not allowed.' }, 403, cors);

  try {
    await requireApprovedAdmin(request);
    const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
    const providerUrl = Deno.env.get('IMAGE_ENHANCER_ENDPOINT');
    const providerKey = Deno.env.get('IMAGE_ENHANCER_API_KEY');
    const allowedOutputHosts = (Deno.env.get('IMAGE_ENHANCER_OUTPUT_HOSTS') || '')
      .split(',').map((host) => host.trim().toLowerCase()).filter(Boolean);
    if (!cloudName || !providerUrl || !providerKey || allowedOutputHosts.length === 0) {
      return jsonResponse({
        error: 'AI enhancement is not configured. Deploy this function and set the provider endpoint, server-side API key, Cloudinary cloud name, and allowed output hosts.',
        code: 'AI_ENHANCER_NOT_CONFIGURED',
      }, 503, cors);
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Send a valid JSON enhancement request.' }, 400, cors);
    }

    const sourceUrl = typeof body.imageUrl === 'string' ? body.imageUrl : '';
    let parsedSource: URL;
    try {
      parsedSource = new URL(sourceUrl);
    } catch {
      return jsonResponse({ error: 'Choose a valid source image before enhancement.' }, 400, cors);
    }
    if (
      parsedSource.protocol !== 'https:'
      || parsedSource.hostname !== 'res.cloudinary.com'
      || !parsedSource.pathname.startsWith(`/${cloudName}/image/upload/`)
    ) {
      return jsonResponse({ error: 'The source image must be stored in this Cloudinary account.' }, 400, cors);
    }

    const settings = body.settings && typeof body.settings === 'object'
      ? body.settings as Record<string, unknown>
      : {};
    const quality = settings.quality;
    const scale = settings.scale;
    if (!qualityOptions.has(String(quality)) || !scaleOptions.has(Number(scale))) {
      return jsonResponse({ error: 'Choose a supported quality and 2x or 4x upscale setting.' }, 400, cors);
    }
    const adjustment = (key: string) => {
      const value = Number(settings[key] ?? 0);
      return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
    };

    let provider;
    try {
      provider = new URL(providerUrl);
    } catch {
      return jsonResponse({ error: 'The configured enhancement provider endpoint is invalid.' }, 503, cors);
    }
    if (provider.protocol !== 'https:') {
      return jsonResponse({ error: 'The enhancement provider endpoint must use HTTPS.' }, 503, cors);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);
    try {
      const providerResponse = await fetch(provider, {
        method: 'POST',
        headers: { Authorization: `Bearer ${providerKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: parsedSource.href,
          settings: {
            quality,
            scale: Number(scale),
            noiseReduction: adjustment('noiseReduction'),
            sharpening: adjustment('sharpening'),
            blurReduction: adjustment('blurReduction'),
            colourCorrection: settings.colourCorrection === true,
          },
        }),
        signal: controller.signal,
      });
      if (!providerResponse.ok) {
        return jsonResponse({ error: 'The image enhancement provider could not process this image.', code: 'AI_PROVIDER_ERROR' }, 502, cors);
      }

      const result = await providerResponse.json().catch(() => null);
      const enhancedImageUrl = typeof result?.enhancedImageUrl === 'string' ? result.enhancedImageUrl : '';
      let output: URL;
      try {
        output = new URL(enhancedImageUrl);
      } catch {
        return jsonResponse({ error: 'The enhancement provider returned no valid image result.', code: 'AI_INVALID_RESULT' }, 502, cors);
      }
      if (output.protocol !== 'https:' || !allowedOutputHosts.includes(output.hostname.toLowerCase())) {
        return jsonResponse({ error: 'The enhancement provider returned an unapproved image host.', code: 'AI_INVALID_RESULT' }, 502, cors);
      }
      return jsonResponse({ enhancedImageUrl: output.href, provider: provider.hostname }, 200, cors);
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === 'AbortError';
      return jsonResponse({
        error: timedOut ? 'Image enhancement timed out. Try a smaller image.' : 'The enhancement provider is unavailable.',
        code: timedOut ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE',
      }, timedOut ? 504 : 502, cors);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    if (error instanceof Response) return jsonResponse({ error: await error.text() }, error.status, cors);
    return jsonResponse({ error: 'Image enhancement failed unexpectedly.' }, 500, cors);
  }
});
