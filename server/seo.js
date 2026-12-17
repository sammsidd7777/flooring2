import { productsData } from '../src/data/productData.js';

const publicPageDefaults = {
  '/': ['Krishna Enterprises | Carpets & Flooring', 'Thoughtfully selected carpets and flooring with professional installation by Krishna Enterprises, New Delhi.'],
  '/about': ['About Krishna Enterprises | Carpets & Flooring', 'Learn about Krishna Enterprises and our carpet and flooring experience in New Delhi.'],
  '/services': ['Carpet & Flooring Services | Krishna Enterprises', 'Explore carpet, flooring, measurement, and installation services from Krishna Enterprises.'],
  '/collections': ['Carpet & Flooring Collections | Krishna Enterprises', 'Browse carpet, rugs, flooring, decking, and other collections from Krishna Enterprises.'],
  '/portfolio': ['Carpet & Flooring Projects | Krishna Enterprises', 'Explore selected carpet and flooring installation projects by Krishna Enterprises.'],
  '/contact': ['Contact Krishna Enterprises | New Delhi', 'Contact Krishna Enterprises for carpet and flooring enquiries in New Delhi.'],
  '/carpet-calculator': ['Carpet Area Calculator | Krishna Enterprises', 'Estimate carpet area for room measurements with the Krishna Enterprises area calculator.'],
  '/visualize': ['Room Carpet Visualizer | Krishna Enterprises', 'Preview carpet options in your room with the Krishna Enterprises room visualizer.'],
  '/visualizer': ['Room Carpet Visualizer | Krishna Enterprises', 'Preview carpet options in your room with the Krishna Enterprises room visualizer.'],
};

const publicPaths = Object.keys(publicPageDefaults);

function getPublicSupabaseConfig(env) {
  const url = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

async function fetchPublicRows(env, table, query, fetchImpl = fetch) {
  const config = getPublicSupabaseConfig(env);
  if (!config) return null;
  const response = await fetchImpl(`${config.url}/rest/v1/${table}?${query}`, {
    headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
  });
  if (!response.ok) throw new Error(`Supabase ${table} request failed (${response.status}).`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`Supabase ${table} returned an invalid response.`);
  return rows;
}

export async function resolveCmsRedirect(pathname, env, fetchImpl = fetch) {
  if (!getPublicSupabaseConfig(env)) return null;
  const rows = await fetchPublicRows(env, 'redirects', new URLSearchParams({
    select: 'from_path,to_path,status_code,enabled',
    from_path: `eq.${pathname}`,
    enabled: 'eq.true',
    limit: '1',
  }), fetchImpl);
  const redirect = rows?.[0];
  if (!redirect || ![301, 302].includes(redirect.status_code)) return null;
  if (typeof redirect.to_path !== 'string' || (!redirect.to_path.startsWith('/') && !/^https:\/\//i.test(redirect.to_path))) {
    throw new Error(`Redirect destination for ${pathname} must be a site path or HTTPS URL.`);
  }
  if (redirect.to_path === pathname) return null;
  return { location: redirect.to_path, status: redirect.status_code };
}

export function getRobotsText(origin) {
  return [
    'User-agent: *',
    'Allow: /',
    `Sitemap: ${origin.replace(/\/+$/, '')}/sitemap.xml`,
    '',
  ].join('\n');
}

export async function buildSitemap(env, requestOrigin, fetchImpl = fetch) {
  let settings = null;
  let pages = null;
  let products = null;
  let productSeo = null;
  let categories = null;
  let categorySeo = null;
  if (getPublicSupabaseConfig(env)) {
    [settings, pages, products, productSeo, categories, categorySeo] = await Promise.all([
      fetchPublicRows(env, 'seo_settings', 'select=canonical_domain&id=eq.1&limit=1', fetchImpl),
      fetchPublicRows(env, 'page_seo', 'select=path,indexable', fetchImpl),
      fetchPublicRows(env, 'products', 'select=id,slug,updated_at&status=eq.published', fetchImpl),
      fetchPublicRows(env, 'product_seo', 'select=product_id,indexable', fetchImpl),
      fetchPublicRows(env, 'categories', 'select=id,slug,updated_at&is_visible=eq.true', fetchImpl),
      fetchPublicRows(env, 'category_seo', 'select=category_id,indexable', fetchImpl),
    ]);
  }

  const preferredOrigin = typeof settings?.[0]?.canonical_domain === 'string'
    && /^https:\/\/[^/]+$/i.test(settings[0].canonical_domain)
    ? settings[0].canonical_domain
    : requestOrigin;
  const pageOverrides = new Map((pages || []).map((page) => [page.path, page.indexable]));
  const productIndex = new Map((productSeo || []).map((seo) => [seo.product_id, seo.indexable]));
  const categoryIndex = new Map((categorySeo || []).map((seo) => [seo.category_id, seo.indexable]));
  const urls = [];
  for (const path of publicPaths) {
    if (pageOverrides.get(path) === false) continue;
    urls.push({ path, lastmod: undefined });
  }
  for (const product of products || []) {
    if (productIndex.get(product.id) === false || !isSeoSlug(product.slug)) continue;
    urls.push({ path: `/products/${product.slug}`, lastmod: product.updated_at });
  }
  for (const category of categories || []) {
    if (categoryIndex.get(category.id) === false || !isSeoSlug(category.slug)) continue;
    urls.push({ path: `/collections/${category.slug}`, lastmod: category.updated_at });
  }

  const body = urls.map(({ path, lastmod }) => (
    `<url><loc>${xmlEscape(`${preferredOrigin}${path}`)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ''}</url>`
  )).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

export async function isKnownPublicRoute(pathname, env, fetchImpl = fetch) {
  const path = normalizePath(pathname);
  if (publicPageDefaults[path] || path === '/admin' || path.startsWith('/admin/')) return true;
  if (path.startsWith('/products/')) {
    const slug = path.slice('/products/'.length);
    if (!isSeoSlug(slug)) return false;
    if (getPublicSupabaseConfig(env)) {
      const rows = await fetchPublicRows(env, 'products', new URLSearchParams({
        select: 'id',
        slug: `eq.${slug}`,
        status: 'eq.published',
        limit: '1',
      }), fetchImpl);
      if (rows?.length) return true;
    }
    return productsData.some((product) => slugify(product.name) === slug);
  }
  if (path.startsWith('/collections/')) {
    const slug = path.slice('/collections/'.length);
    if (!isSeoSlug(slug)) return false;
    if (!getPublicSupabaseConfig(env)) {
      return productsData.some((product) => slugify(product.category) === slug);
    }
    const rows = await fetchPublicRows(env, 'categories', new URLSearchParams({
      select: 'id',
      slug: `eq.${slug}`,
      is_visible: 'eq.true',
      limit: '1',
    }), fetchImpl);
    return Boolean(rows?.length);
  }
  return false;
}

export async function renderSeoHead(pathname, requestOrigin, env, fetchImpl = fetch, routeStatus = 200) {
  const path = normalizePath(pathname);
  const isAdmin = path === '/admin' || path.startsWith('/admin/');
  if (isAdmin) {
    return '<title>Admin · Krishna Enterprises</title><meta name="robots" content="noindex,nofollow"><meta name="googlebot" content="noindex,nofollow">';
  }

  const canonicalPath = path || '/';
  const isNotFound = routeStatus === 404;
  const [settingsRows, pageRows] = await Promise.all([
    fetchPublicRows(env, 'seo_settings', 'select=*&id=eq.1&limit=1', fetchImpl).catch((error) => {
      console.error('SEO settings could not be loaded for server-rendered metadata:', error.message);
      return null;
    }),
    fetchPublicRows(env, 'page_seo', new URLSearchParams({ select: '*', path: `eq.${canonicalPath}`, limit: '1' }), fetchImpl).catch((error) => {
      console.error('Page SEO could not be loaded for server-rendered metadata:', error.message);
      return null;
    }),
  ]);
  const settings = settingsRows?.[0] || {};
  let page = pageRows?.[0] || {};
  let product = null;
  if (path.startsWith('/products/')) {
    const slug = path.split('/').at(-1);
    const productRows = await fetchPublicRows(env, 'products', new URLSearchParams({
      select: '*', slug: `eq.${slug}`, status: 'eq.published', limit: '1',
    }), fetchImpl).catch((error) => {
      console.error('Published product SEO data could not be loaded:', error.message);
      return null;
    });
    product = productRows?.[0] || null;
    if (product) {
      const seoRows = await fetchPublicRows(env, 'product_seo', new URLSearchParams({
        select: '*', product_id: `eq.${product.id}`, limit: '1',
      }), fetchImpl).catch((error) => {
        console.error('Product SEO fields could not be loaded:', error.message);
        return null;
      });
      page = seoRows?.[0] || {};
    }
    if (!product) {
      product = productsData.find((item) => slugify(item.name) === slug) || null;
      if (product) {
        product = { ...product, slug, featured_image_url: product.images[0] };
        page = {
          meta_title: `${product.name} | ${settings.site_title || 'Krishna Enterprises'}`,
          meta_description: product.description || '',
        };
      }
    }
  } else if (path.startsWith('/collections/')) {
    const slug = path.split('/').at(-1);
    const categoryRows = await fetchPublicRows(env, 'categories', new URLSearchParams({
      select: '*', slug: `eq.${slug}`, is_visible: 'eq.true', limit: '1',
    }), fetchImpl).catch((error) => {
      console.error('Public category SEO data could not be loaded:', error.message);
      return null;
    });
    const category = categoryRows?.[0];
    if (category) {
      const seoRows = await fetchPublicRows(env, 'category_seo', new URLSearchParams({
        select: '*', category_id: `eq.${category.id}`, limit: '1',
      }), fetchImpl).catch((error) => {
        console.error('Category SEO fields could not be loaded:', error.message);
        return null;
      });
      page = seoRows?.[0] || {};
      if (!page.meta_title) page.meta_title = `${category.name} | ${settings.site_title || 'Krishna Enterprises'}`;
      if (!page.meta_description) page.meta_description = category.description || '';
      product = { category };
    }
  }

  const fallback = publicPageDefaults[canonicalPath] || [
    product?.name ? `${product.name} | ${settings.site_title || 'Krishna Enterprises'}` : settings.site_title || 'Krishna Enterprises',
    product?.description || settings.meta_description || '',
  ];
  const title = page.meta_title || (canonicalPath === '/' ? settings.site_title : '') || fallback[0];
  const description = page.meta_description || (canonicalPath === '/' ? settings.meta_description : '') || fallback[1];
  const base = safeCanonicalDomain(settings.canonical_domain, requestOrigin);
  const canonical = safeCanonical(page.canonical_url, `${base}${canonicalPath}`);
  const image = page.og_image_url || settings.default_og_image_url || '';
  const defaultRobots = String(settings.robots_directives || 'index,follow').split(',');
  const robots = isNotFound
    ? 'noindex,nofollow'
    : `${page.indexable === undefined ? defaultRobots[0]?.trim() || 'index' : page.indexable ? 'index' : 'noindex'},${page.follow_links === undefined ? defaultRobots[1]?.trim() || 'follow' : page.follow_links ? 'follow' : 'nofollow'}`;
  const tags = [
    `<title>${htmlEscape(title)}</title>`,
    `<meta name="description" content="${htmlEscape(description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<meta name="googlebot" content="${robots}">`,
    `<link rel="canonical" href="${htmlEscape(canonical)}">`,
    `<meta property="og:type" content="${product?.name ? 'product' : 'website'}">`,
    `<meta property="og:title" content="${htmlEscape(page.og_title || title)}">`,
    `<meta property="og:description" content="${htmlEscape(page.og_description || description)}">`,
    `<meta property="og:url" content="${htmlEscape(canonical)}">`,
    ...(image ? [`<meta property="og:image" content="${htmlEscape(image)}">`] : []),
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${htmlEscape(page.og_title || title)}">`,
    `<meta name="twitter:description" content="${htmlEscape(page.og_description || description)}">`,
    ...(image ? [`<meta name="twitter:image" content="${htmlEscape(image)}">`] : []),
    ...(settings.default_keywords?.length ? [`<meta name="keywords" content="${htmlEscape(settings.default_keywords.join(', '))}">`] : []),
    ...(settings.favicon_url ? [`<link rel="icon" href="${htmlEscape(settings.favicon_url)}">`] : []),
    ...(settings.search_console_verification ? [`<meta name="google-site-verification" content="${htmlEscape(settings.search_console_verification)}">`] : []),
  ];
  const analyticsId = /^G-[A-Z0-9]+$/i.test(settings.google_analytics_id || '') ? settings.google_analytics_id : '';
  const tagManagerId = /^GTM-[A-Z0-9]+$/i.test(settings.google_tag_manager_id || '') ? settings.google_tag_manager_id : '';
  if (analyticsId) {
    tags.push(`<script async data-ke-google-tag="${analyticsId}" src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}"></script>`);
    tags.push(`<script data-ke-google-tag="${analyticsId}">window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(analyticsId)});</script>`);
  }
  if (tagManagerId) {
    tags.push(`<script data-ke-google-tag="${tagManagerId}">(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(tagManagerId)});</script>`);
  }
  const graph = createStructuredData({ product, path: canonicalPath, title, description, canonical, base, settings, page });
  tags.push(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`);
  return tags.join('');
}

function createStructuredData({ product, path, title, description, canonical, base, settings, page }) {
  const organization = settings.organization || {};
  const name = organization.name || settings.site_title || 'Krishna Enterprises';
  const socialUrls = Object.values(settings.social_urls || {}).filter((url) => /^https:\/\//.test(url));
  const address = {
    '@type': 'PostalAddress',
    streetAddress: organization.street_address || 'G/F, House No. I Ii-311/8, Sangam Vihar',
    addressLocality: organization.city || 'New Delhi',
    addressRegion: organization.region || 'Delhi',
    postalCode: organization.postal_code || '110062',
    addressCountry: organization.country || 'IN',
  };
  const breadcrumbs = path.startsWith('/products/')
    ? [{ name: 'Home', url: `${base}/` }, { name: 'Collections', url: `${base}/collections` }, { name: product?.name || title, url: canonical }]
    : path.startsWith('/collections/')
      ? [{ name: 'Home', url: `${base}/` }, { name: 'Collections', url: `${base}/collections` }, { name: title, url: canonical }]
      : [
        { name: 'Home', url: `${base}/` },
        ...(path === '/' ? [] : [{ name: title, url: canonical }]),
      ];
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name,
      url: `${base}/`,
      ...(organization.email ? { email: organization.email } : {}),
      ...(socialUrls.length ? { sameAs: socialUrls } : {}),
    },
    {
      '@type': 'LocalBusiness',
      '@id': `${base}/#localbusiness`,
      name,
      url: `${base}/`,
      ...(organization.phone ? { telephone: organization.phone } : {}),
      address,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem', position: index + 1, name: item.name, item: item.url,
      })),
    },
  ];
  if (product?.name) {
    const images = Array.isArray(product.images)
      ? product.images.map((image) => typeof image === 'string' ? image : image?.secure_url).filter(Boolean)
      : [];
    if (product.featured_image_url) images.unshift(product.featured_image_url);
    graph.push({
      '@type': 'Product',
      name: product.name,
      description: product.description || '',
      url: canonical,
      ...(images.length ? { image: [...new Set(images)] } : {}),
      brand: { '@type': 'Brand', name },
    });
  }
  return graph;
}

function safeCanonicalDomain(value, fallback) {
  if (typeof value !== 'string') return fallback;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return url.origin;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function safeCanonical(value, fallback) {
  if (typeof value !== 'string' || !value) return fallback;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function normalizePath(path) {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

function isSeoSlug(value) {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function slugify(value) {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function xmlEscape(value) {
  return String(value).replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
  })[character]);
}

function htmlEscape(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}
