import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSitemap, getRobotsText, renderSeoHead } from './seo.js';

function createSupabaseFetch(rowsByTable) {
  return async (input) => {
    const url = new URL(input);
    const table = url.pathname.split('/').at(-1);
    return {
      ok: true,
      json: async () => rowsByTable[table] || [],
    };
  };
}

test("robots text points crawlers to the site's XML sitemap", () => {
  assert.equal(
    getRobotsText('https://krishna.example/'),
    'User-agent: *\nAllow: /\nSitemap: https://krishna.example/sitemap.xml\n',
  );
});

test('sitemap includes only published/indexable content and uses the configured canonical origin', async () => {
  const rows = {
    seo_settings: [{ canonical_domain: 'https://krishna.example' }],
    page_seo: [{ path: '/about', indexable: false }],
    products: [{ id: 'p1', slug: 'published-rug', updated_at: '2026-01-02T00:00:00Z' }],
    product_seo: [{ product_id: 'p1', indexable: true }],
    categories: [{ id: 'c1', slug: 'visible-rugs', updated_at: '2026-01-03T00:00:00Z' }],
    category_seo: [{ category_id: 'c1', indexable: false }],
  };
  const sitemap = await buildSitemap(
    { VITE_SUPABASE_URL: 'https://project.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key' },
    'http://localhost:8787',
    createSupabaseFetch(rows),
  );

  assert.match(sitemap, /https:\/\/krishna\.example\/products\/published-rug/);
  assert.doesNotMatch(sitemap, /https:\/\/krishna\.example\/about/);
  assert.doesNotMatch(sitemap, /https:\/\/krishna\.example\/collections\/visible-rugs/);
  assert.match(sitemap, /<lastmod>2026-01-02T00:00:00\.000Z<\/lastmod>/);
});

test('page robots controls take precedence over global directives and metadata is server rendered', async () => {
  const fetchImpl = createSupabaseFetch({
    seo_settings: [{
      site_title: 'Krishna Enterprises',
      robots_directives: 'noindex,nofollow',
      canonical_domain: 'https://krishna.example',
    }],
    page_seo: [{
      path: '/about',
      meta_title: 'About the business',
      meta_description: 'A unique page description.',
      canonical_url: '',
      indexable: true,
      follow_links: true,
    }],
  });
  const head = await renderSeoHead(
    '/about',
    'http://localhost:8787',
    { VITE_SUPABASE_URL: 'https://project.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key' },
    fetchImpl,
  );

  assert.match(head, /<title>About the business<\/title>/);
  assert.match(head, /name="robots" content="index,follow"/);
  assert.match(head, /rel="canonical" href="https:\/\/krishna\.example\/about"/);
  assert.match(head, /name="description" content="A unique page description\."/);
});

test('admin metadata is always noindex and does not request public SEO records', async () => {
  const head = await renderSeoHead('/admin/products', 'https://krishna.example', {}, async () => {
    throw new Error('Admin metadata should not query Supabase.');
  });
  assert.match(head, /name="robots" content="noindex,nofollow"/);
  assert.match(head, /name="googlebot" content="noindex,nofollow"/);
});
