import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { businessContact } from '../../config/businessContact';

const pageDefaults: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Krishna Enterprises | Carpets & Flooring',
    description: 'Thoughtfully selected carpets and flooring with professional installation by Krishna Enterprises, New Delhi.',
  },
  '/about': {
    title: 'About Krishna Enterprises | Carpets & Flooring',
    description: 'Learn about Krishna Enterprises and our carpet and flooring experience in New Delhi.',
  },
  '/services': {
    title: 'Carpet & Flooring Services | Krishna Enterprises',
    description: 'Explore carpet, flooring, measurement, and installation services from Krishna Enterprises.',
  },
  '/collections': {
    title: 'Carpet & Flooring Collections | Krishna Enterprises',
    description: 'Browse carpet, rugs, flooring, decking, and other collections from Krishna Enterprises.',
  },
  '/portfolio': {
    title: 'Carpet & Flooring Projects | Krishna Enterprises',
    description: 'Explore selected carpet and flooring installation projects by Krishna Enterprises.',
  },
  '/contact': {
    title: 'Contact Krishna Enterprises | New Delhi',
    description: 'Contact Krishna Enterprises for carpet and flooring enquiries in New Delhi.',
  },
  '/carpet-calculator': {
    title: 'Carpet Area Calculator | Krishna Enterprises',
    description: 'Estimate carpet area for room measurements with the Krishna Enterprises area calculator.',
  },
  '/visualize': {
    title: 'Room Carpet Visualizer | Krishna Enterprises',
    description: 'Preview carpet options in your room with the Krishna Enterprises room visualizer.',
  },
  '/visualizer': {
    title: 'Room Carpet Visualizer | Krishna Enterprises',
    description: 'Preview carpet options in your room with the Krishna Enterprises room visualizer.',
  },
};

interface SeoPageRecord {
  meta_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image_url?: string;
  indexable?: boolean;
  follow_links?: boolean;
}

interface SeoSettings {
  site_title?: string;
  meta_description?: string;
  canonical_domain?: string;
  default_og_image_url?: string;
  favicon_url?: string;
  robots_directives?: string;
  default_keywords?: string[];
  organization?: Record<string, string>;
  social_urls?: Record<string, string>;
  google_analytics_id?: string;
  google_tag_manager_id?: string;
  search_console_verification?: string;
}

export function PublicSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;
    const defaults = pageDefaults[pathname] || {
      title: 'Krishna Enterprises | Carpets & Flooring',
      description: 'Thoughtfully selected carpets and flooring with professional installation by Krishna Enterprises, New Delhi.',
    };

    const applySeo = (page: SeoPageRecord, settings: SeoSettings, product?: Record<string, unknown>, categoryName?: string) => {
      if (!active) return;
      const title = page.meta_title
        || (pathname === '/' && settings.site_title ? settings.site_title : '')
        || (typeof product?.name === 'string' ? `${product.name} | ${settings.site_title || 'Krishna Enterprises'}` : '')
        || (categoryName ? `${categoryName} | ${settings.site_title || 'Krishna Enterprises'}` : '')
        || defaults.title || settings.site_title || 'Krishna Enterprises';
      const description = page.meta_description
        || (pathname === '/' && settings.meta_description ? settings.meta_description : '')
        || (typeof product?.description === 'string' ? product.description : '')
        || defaults.description || settings.meta_description || '';
      const canonicalBase = settings.canonical_domain?.replace(/\/+$/, '') || window.location.origin;
      const canonical = page.canonical_url || `${canonicalBase}${pathname}`;
      const image = page.og_image_url || settings.default_og_image_url || '';
      const defaultRobots = settings.robots_directives || 'index,follow';
      const robots = `${page.indexable === undefined ? defaultRobots.split(',')[0].trim() : page.indexable ? 'index' : 'noindex'},${page.follow_links === undefined ? defaultRobots.split(',')[1]?.trim() || 'follow' : page.follow_links ? 'follow' : 'nofollow'}`;

      document.title = title;
      setMeta('name', 'description', description);
      setMeta('name', 'robots', robots);
      setMeta('name', 'googlebot', robots);
      setMeta('property', 'og:type', product ? 'product' : 'website');
      setMeta('property', 'og:title', page.og_title || title);
      setMeta('property', 'og:description', page.og_description || description);
      setMeta('property', 'og:url', canonical);
      setMeta('property', 'og:image', image);
      setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
      setMeta('name', 'twitter:title', page.og_title || title);
      setMeta('name', 'twitter:description', page.og_description || description);
      setMeta('name', 'twitter:image', image);
      setMeta('name', 'keywords', settings.default_keywords?.length ? settings.default_keywords.join(', ') : '');
      setLink('canonical', canonical);
      setLink('icon', settings.favicon_url || '');
      setMeta('name', 'google-site-verification', settings.search_console_verification || '');
      configureGoogleIntegrations(settings);

      const organization = settings.organization || {};
      const businessName = organization.name || 'Krishna Enterprises';
      const socialUrls = Object.values(settings.social_urls || {}).filter((url) => /^https:\/\//.test(url));
      const address = {
        '@type': 'PostalAddress',
        streetAddress: organization.street_address || 'G/F, House No. I Ii-311/8, Sangam Vihar',
        addressLocality: organization.city || 'New Delhi',
        addressRegion: organization.region || 'Delhi',
        postalCode: organization.postal_code || '110062',
        addressCountry: organization.country || 'IN',
      };
      const graph: Record<string, unknown>[] = [
        {
          '@type': 'Organization',
          '@id': `${canonicalBase}/#organization`,
          name: businessName,
          url: `${canonicalBase}/`,
          ...(organization.email || businessContact.email ? { email: organization.email || businessContact.email } : {}),
          ...(socialUrls.length ? { sameAs: socialUrls } : {}),
        },
        {
          '@type': 'LocalBusiness',
          '@id': `${canonicalBase}/#localbusiness`,
          name: businessName,
          url: `${canonicalBase}/`,
          telephone: organization.phone || businessContact.phone,
          address,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: createBreadcrumbs(pathname, defaults.title, canonicalBase),
        },
      ];
      if (product && typeof product.name === 'string') {
        const productImages = Array.isArray(product.images)
          ? product.images.map((item) => typeof item === 'object' && item !== null && 'secure_url' in item
            ? String(item.secure_url)
            : '').filter(Boolean)
          : [];
        const featuredImage = typeof product.featured_image_url === 'string' ? product.featured_image_url : '';
        graph.push({
          '@type': 'Product',
          name: product.name,
          description: typeof product.description === 'string' ? product.description : '',
          url: canonical,
          image: featuredImage ? [featuredImage, ...productImages.filter((url) => url !== featuredImage)] : productImages,
          brand: { '@type': 'Brand', name: businessName },
        });
      } else if (categoryName) {
        graph.push({
          '@type': 'CollectionPage',
          name: title,
          description,
          url: canonical,
        });
      }
      setJsonLd(graph);
    };

    const load = async () => {
      let settings: SeoSettings = {};
      let page: SeoPageRecord = {};
      let product: Record<string, unknown> | undefined;
      let categoryName: string | undefined;
      if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
        try {
          const { supabase } = await import('../../lib/supabase');
          if (!supabase) throw new Error('Supabase is not configured.');
          const settingsResult = await supabase.from('seo_settings').select('*').eq('id', 1).maybeSingle();
          if (settingsResult.error) throw new Error(settingsResult.error.message);
          settings = (settingsResult.data || {}) as SeoSettings;

          if (pathname.startsWith('/products/')) {
            const slug = pathname.split('/').filter(Boolean).at(-1) || '';
            const productResult = await supabase.from('products').select('*').eq('slug', slug).eq('status', 'published').maybeSingle();
            if (productResult.error) throw new Error(productResult.error.message);
            if (productResult.data) {
              product = productResult.data as Record<string, unknown>;
              const productSeo = await supabase.from('product_seo').select('*').eq('product_id', productResult.data.id).maybeSingle();
              if (productSeo.error) throw new Error(productSeo.error.message);
              page = (productSeo.data || {}) as SeoPageRecord;
            }
          } else if (pathname.startsWith('/collections/')) {
            const slug = pathname.split('/').filter(Boolean).at(-1) || '';
            const categoryResult = await supabase.from('categories').select('*').eq('slug', slug).eq('is_visible', true).maybeSingle();
            if (categoryResult.error) throw new Error(categoryResult.error.message);
            if (categoryResult.data) {
              categoryName = categoryResult.data.name;
              const categorySeo = await supabase.from('category_seo').select('*').eq('category_id', categoryResult.data.id).maybeSingle();
              if (categorySeo.error) throw new Error(categorySeo.error.message);
              page = {
                ...(categorySeo.data || {}),
                og_image_url: categorySeo.data?.og_image_url || categoryResult.data.cover_image_url || '',
              } as SeoPageRecord;
            }
          } else {
            const pageResult = await supabase.from('page_seo').select('*').eq('path', pathname).maybeSingle();
            if (pageResult.error) throw new Error(pageResult.error.message);
            page = (pageResult.data || {}) as SeoPageRecord;
          }
        } catch (error) {
          console.error('Public SEO settings could not be loaded:', error);
        }
      }
      applySeo(page, settings, product, categoryName);
    };

    void load();
    return () => { active = false; };
  }, [pathname]);

  return null;
}

export function NoIndexMetadata() {
  useEffect(() => {
    document.title = 'Admin · Krishna Enterprises';
    setMeta('name', 'robots', 'noindex,nofollow');
    setMeta('name', 'googlebot', 'noindex,nofollow');
    setLink('canonical', `${window.location.origin}/admin`);
  }, []);
  return null;
}

function setMeta(attribute: 'name' | 'property', key: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = value;
}

function setLink(rel: string, href: string) {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!href) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.append(element);
  }
  element.href = href;
}

function setJsonLd(graph: Record<string, unknown>[]) {
  document.head.querySelector('script[data-ke-structured-data]')?.remove();
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.keStructuredData = 'true';
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  document.head.append(script);
}

function configureGoogleIntegrations(settings: SeoSettings) {
  const analyticsId = /^G-[A-Z0-9]+$/i.test(settings.google_analytics_id || '')
    ? settings.google_analytics_id
    : '';
  const tagManagerId = /^GTM-[A-Z0-9]+$/i.test(settings.google_tag_manager_id || '')
    ? settings.google_tag_manager_id
    : '';

  document.head.querySelectorAll('script[data-ke-google-tag]').forEach((script) => {
    const id = script.getAttribute('data-ke-google-tag');
    if (id !== analyticsId && id !== tagManagerId) script.remove();
  });
  document.body.querySelectorAll('noscript[data-ke-google-tag]').forEach((script) => {
    if (script.getAttribute('data-ke-google-tag') !== tagManagerId) script.remove();
  });

  if (analyticsId && !document.head.querySelector(`script[data-ke-google-tag="${analyticsId}"]`)) {
    const loader = document.createElement('script');
    loader.async = true;
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`;
    loader.dataset.keGoogleTag = analyticsId;
    document.head.append(loader);
    const config = document.createElement('script');
    config.dataset.keGoogleTag = analyticsId;
    config.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(analyticsId)});`;
    document.head.append(config);
  }

  if (tagManagerId && !document.head.querySelector(`script[data-ke-google-tag="${tagManagerId}"]`)) {
    const loader = document.createElement('script');
    loader.dataset.keGoogleTag = tagManagerId;
    loader.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(tagManagerId)});`;
    document.head.append(loader);
  }

  if (tagManagerId && !document.body.querySelector(`noscript[data-ke-google-tag="${tagManagerId}"]`)) {
    const noScript = document.createElement('noscript');
    noScript.dataset.keGoogleTag = tagManagerId;
    const frame = document.createElement('iframe');
    frame.src = `https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(tagManagerId)}`;
    frame.height = '0';
    frame.width = '0';
    frame.style.display = 'none';
    frame.title = 'Google Tag Manager';
    noScript.append(frame);
    document.body.prepend(noScript);
  }
}

function createBreadcrumbs(pathname: string, currentTitle: string, canonicalBase: string) {
  const segments = pathname.split('/').filter(Boolean);
  const items = [{ name: 'Home', url: `${canonicalBase}/` }];
  const pathSegments: string[] = [];
  for (const segment of segments) {
    pathSegments.push(segment);
    const path = `/${pathSegments.join('/')}`;
    const knownName = publicPagesForBreadcrumb[path];
    items.push({
      name: knownName || (path === pathname ? currentTitle : segment.replace(/-/g, ' ')),
      url: `${canonicalBase}${path}`,
    });
  }
  return items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  }));
}

const publicPagesForBreadcrumb: Record<string, string> = {
  '/about': 'About',
  '/services': 'Services',
  '/collections': 'Collections',
  '/portfolio': 'Projects',
  '/contact': 'Contact',
  '/carpet-calculator': 'Carpet Area Calculator',
  '/visualize': 'Room Visualizer',
  '/visualizer': 'Room Visualizer',
};
