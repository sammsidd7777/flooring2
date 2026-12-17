import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeading } from './AdminComponents';
import {
  deleteKeywordTarget,
  loadKeywordTargets,
  loadPageSeo,
  loadSeoSettings,
  saveKeywordTarget,
  savePageSeo,
  saveSeoSettings,
  type KeywordTarget,
  type PageSeoRecord,
  type SeoSettingsRecord,
} from './seoRepository';
import { listMedia } from './repository';
import type { CmsMedia } from './types';
import { requireSupabase } from '../lib/supabase';

const publicPages = [
  { path: '/', label: 'Homepage', defaultTitle: 'Krishna Enterprises | Carpets & Flooring', description: 'Thoughtfully selected carpets and flooring with professional installation by Krishna Enterprises, New Delhi.' },
  { path: '/about', label: 'About Us', defaultTitle: 'About Krishna Enterprises', description: 'Learn about Krishna Enterprises and our carpet and flooring experience.' },
  { path: '/services', label: 'Services', defaultTitle: 'Carpet & Flooring Services', description: 'Explore carpet, flooring, measurement, and installation services from Krishna Enterprises.' },
  { path: '/collections', label: 'Collections', defaultTitle: 'Carpet & Flooring Collections', description: 'Browse carpet, rugs, flooring, decking, and other collections.' },
  { path: '/portfolio', label: 'Projects / Portfolio', defaultTitle: 'Carpet & Flooring Projects', description: 'Explore selected carpet and flooring installation projects.' },
  { path: '/contact', label: 'Contact', defaultTitle: 'Contact Krishna Enterprises', description: 'Contact Krishna Enterprises for carpet and flooring enquiries.' },
  { path: '/carpet-calculator', label: 'Carpet Calculator', defaultTitle: 'Carpet Area Calculator', description: 'Estimate carpet area for your room measurements.' },
  { path: '/visualize', label: 'Room Visualizer', defaultTitle: 'Room Carpet Visualizer', description: 'Preview carpet options in a room using the local room visualizer.' },
];

type SeoTab = 'global' | 'pages' | 'keywords' | 'redirects' | 'analysis';
interface RedirectRecord { from_path: string; to_path: string; status_code: 301 | 302; enabled: boolean }

const emptySeo: PageSeoRecord = {
  path: '/',
  meta_title: '',
  meta_description: '',
  focus_keyword: '',
  canonical_url: '',
  og_title: '',
  og_description: '',
  og_image_url: '',
  indexable: true,
  follow_links: true,
};

const emptySettings: SeoSettingsRecord = {
  id: 1,
  site_title: 'Krishna Enterprises',
  meta_description: '',
  canonical_domain: '',
  default_keywords: [],
  default_og_image_url: '',
  favicon_url: '',
  robots_directives: 'index,follow',
  organization: {},
  social_urls: {},
  google_analytics_id: '',
  google_tag_manager_id: '',
  search_console_verification: '',
};

const tabs: { id: SeoTab; label: string }[] = [
  { id: 'global', label: 'Global SEO' },
  { id: 'pages', label: 'Pages' },
  { id: 'analysis', label: 'Live checklist' },
  { id: 'keywords', label: 'Keywords' },
  { id: 'redirects', label: 'Redirects' },
];

function isValidCanonical(value: string) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.pathname.startsWith('/admin');
  } catch {
    return false;
  }
}

export function SeoPage() {
  const [tab, setTab] = useState<SeoTab>('global');
  const [settings, setSettings] = useState<SeoSettingsRecord>(emptySettings);
  const [pageRows, setPageRows] = useState<PageSeoRecord[]>([]);
  const [pagePath, setPagePath] = useState('/');
  const [draft, setDraft] = useState<PageSeoRecord>(emptySeo);
  const [keywords, setKeywords] = useState<KeywordTarget[]>([]);
  const [keywordDraft, setKeywordDraft] = useState<Partial<KeywordTarget>>({});
  const [redirects, setRedirects] = useState<RedirectRecord[]>([]);
  const [redirectDraft, setRedirectDraft] = useState<RedirectRecord>({ from_path: '', to_path: '', status_code: 301, enabled: true });
  const [media, setMedia] = useState<CmsMedia[]>([]);
  const [frameAudit, setFrameAudit] = useState<{ headings: number | null; missingAlt: number | null; schema: boolean | null }>({ headings: null, missingAlt: null, schema: null });
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [settingsData, pageData, keywordData, mediaData] = await Promise.all([
        loadSeoSettings(), loadPageSeo(), loadKeywordTargets(), listMedia(),
      ]);
      setSettings({ ...emptySettings, ...(settingsData || {}) });
      setPageRows(pageData);
      setKeywords(keywordData);
      setMedia(mediaData);
      const { data: redirectData, error: redirectError } = await requireSupabase().from('redirects').select('*').order('from_path');
      if (redirectError) throw new Error(redirectError.message);
      setRedirects((redirectData || []) as RedirectRecord[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'SEO data could not be loaded.');
    } finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);

  useEffect(() => {
    const existing = pageRows.find((record) => record.path === pagePath);
    const page = publicPages.find((record) => record.path === pagePath);
    setDraft({
      ...emptySeo,
      path: pagePath,
      meta_title: page?.defaultTitle || '',
      meta_description: page?.description || '',
      canonical_url: `${window.location.origin}${pagePath}`,
      og_title: page?.defaultTitle || '',
      og_description: page?.description || '',
      og_image_url: settings.default_og_image_url,
      ...(existing || {}),
    });
  }, [pagePath, pageRows, settings.default_og_image_url]);

  useEffect(() => {
    setFrameAudit({ headings: null, missingAlt: null, schema: null });
    const timeout = window.setTimeout(() => {
      try {
        const document = frameRef.current?.contentDocument;
        if (!document) throw new Error('Public page preview could not be inspected.');
        setFrameAudit({
          headings: document.querySelectorAll('h1').length,
          missingAlt: [...document.querySelectorAll('img')].filter((image) => !image.hasAttribute('alt') || !image.getAttribute('alt')?.trim()).length,
          schema: document.querySelector('script[type="application/ld+json"]') !== null,
        });
      } catch {
        setFrameAudit({ headings: null, missingAlt: null, schema: null });
      }
    }, 1400);
    return () => window.clearTimeout(timeout);
  }, [pagePath]);

  const currentPage = publicPages.find((page) => page.path === pagePath);
  const duplicates = useMemo(() => pageRows.filter((record) => record.path !== pagePath), [pageRows, pagePath]);
  const duplicateTitle = Boolean(draft.meta_title && duplicates.some((row) => row.meta_title.toLowerCase() === draft.meta_title.toLowerCase()));
  const duplicateDescription = Boolean(draft.meta_description && duplicates.some((row) => row.meta_description.toLowerCase() === draft.meta_description.toLowerCase()));
  const canonicalValid = isValidCanonical(draft.canonical_url);
  const pathSeoFriendly = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/?)*$/.test(pagePath);
  const oversizedImageCount = media.filter((item) => item.bytes > 1024 * 1024).length;

  const savePage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await savePageSeo({
        ...draft,
        meta_title: draft.meta_title.trim(),
        meta_description: draft.meta_description.trim(),
        og_title: draft.og_title || draft.meta_title,
        og_description: draft.og_description || draft.meta_description,
      });
      setNotice(`SEO settings saved for ${currentPage?.label || pagePath}.`);
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Page SEO could not be saved.');
    } finally { setSaving(false); }
  };

  const saveGlobal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await saveSeoSettings(settings);
      setNotice('Global SEO defaults saved.');
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Global SEO settings could not be saved.');
    } finally { setSaving(false); }
  };

  const addKeyword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!keywordDraft.primary_keyword || !keywordDraft.target_path) return;
    try {
      await saveKeywordTarget({
        ...(keywordDraft.id ? { id: keywordDraft.id } : {}),
        primary_keyword: keywordDraft.primary_keyword,
        secondary_keywords: (keywordDraft.secondary_keywords || []).filter(Boolean),
        location_keywords: (keywordDraft.location_keywords || []).filter(Boolean),
        target_path: keywordDraft.target_path,
        notes: keywordDraft.notes || '',
      });
      setKeywordDraft({});
      setNotice('Keyword target saved.');
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Keyword target could not be saved.');
    }
  };

  const addRedirect = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      const { error: saveError } = await requireSupabase().from('redirects').upsert(redirectDraft);
      if (saveError) throw new Error(saveError.message);
      setRedirectDraft({ from_path: '', to_path: '', status_code: 301, enabled: true });
      setNotice('Redirect saved. Server-side redirect handling requires the Node production server.');
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Redirect could not be saved.');
    }
  };

  const removeRedirect = async (path: string) => {
    try {
      const { error: deleteError } = await requireSupabase().from('redirects').delete().eq('from_path', path);
      if (deleteError) throw new Error(deleteError.message);
      await refresh();
      setNotice('Redirect deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Redirect could not be deleted.');
    }
  };

  if (loading) return <div className="admin-loading">Loading SEO workspace…</div>;

  return (
    <section>
      <PageHeading kicker="SEARCH PRESENCE" title="SEO management" description="Manage metadata and technical signals. Automated checks describe the current site; they do not predict Google rankings." />
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      <div className="admin-tabs" role="tablist" aria-label="SEO management sections">
        {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)}>{item.label}</button>)}
      </div>

      {tab === 'global' && <form className="admin-card admin-seo-form" onSubmit={(event) => void saveGlobal(event)}>
        <div className="admin-section-heading"><div><p className="admin-kicker">DEFAULTS</p><h2>Global SEO settings</h2></div><button className="admin-button" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save defaults'}</button></div>
        <div className="admin-form">
          <label>Website SEO title<input maxLength={70} value={settings.site_title} onChange={(event) => setSettings({ ...settings, site_title: event.target.value })} /></label>
          <label>Default meta description<textarea maxLength={170} value={settings.meta_description} onChange={(event) => setSettings({ ...settings, meta_description: event.target.value })} /></label>
          <label>Canonical domain<input type="url" placeholder="https://www.example.com" value={settings.canonical_domain} onChange={(event) => setSettings({ ...settings, canonical_domain: event.target.value.replace(/\/$/, '') })} /></label>
          <label>Default keywords<input value={settings.default_keywords.join(', ')} onChange={(event) => setSettings({ ...settings, default_keywords: event.target.value.split(',').map((word) => word.trim()).filter(Boolean) })} placeholder="Separate with commas; avoid keyword stuffing" /></label>
          <div className="admin-form-grid"><label>Default Open Graph image<input type="url" value={settings.default_og_image_url} onChange={(event) => setSettings({ ...settings, default_og_image_url: event.target.value })} /></label><label>Favicon URL<input type="url" value={settings.favicon_url} onChange={(event) => setSettings({ ...settings, favicon_url: event.target.value })} /></label></div>
          <label>Default robots directive<select value={settings.robots_directives} onChange={(event) => setSettings({ ...settings, robots_directives: event.target.value })}><option value="index,follow">index, follow</option><option value="noindex,follow">noindex, follow</option><option value="index,nofollow">index, nofollow</option><option value="noindex,nofollow">noindex, nofollow</option></select></label>
          <p className="admin-help-text">Admin routes are always marked noindex, nofollow independently of this setting. Product and category SEO fields are edited with their content records.</p>
        </div>
      </form>}

      {tab === 'pages' && <div className="admin-seo-columns">
        <nav className="admin-card admin-seo-page-list" aria-label="Public pages">
          <p className="admin-kicker">PUBLIC PAGES</p>
          {publicPages.map((page) => <button type="button" key={page.path} className={pagePath === page.path ? 'is-active' : ''} onClick={() => setPagePath(page.path)}><span>{page.label}</span><small>{page.path}</small></button>)}
        </nav>
        <form className="admin-card admin-seo-form" onSubmit={(event) => void savePage(event)}>
          <div className="admin-section-heading"><div><p className="admin-kicker">PAGE METADATA</p><h2>{currentPage?.label}</h2></div><button className="admin-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save page SEO'}</button></div>
          <div className="admin-form">
            <label>Meta title<input maxLength={70} value={draft.meta_title} onChange={(event) => setDraft({ ...draft, meta_title: event.target.value })} /></label>
            <label>Meta description<textarea maxLength={170} value={draft.meta_description} onChange={(event) => setDraft({ ...draft, meta_description: event.target.value })} /></label>
            <label>Focus keyword<input value={draft.focus_keyword} onChange={(event) => setDraft({ ...draft, focus_keyword: event.target.value })} /></label>
            <label>Canonical URL<input type="url" value={draft.canonical_url} onChange={(event) => setDraft({ ...draft, canonical_url: event.target.value })} /></label>
            <div className="admin-form-grid"><label>Open Graph title<input value={draft.og_title} onChange={(event) => setDraft({ ...draft, og_title: event.target.value })} /></label><label>Open Graph image URL<input type="url" value={draft.og_image_url} onChange={(event) => setDraft({ ...draft, og_image_url: event.target.value })} /></label></div>
            <label>Open Graph description<textarea value={draft.og_description} onChange={(event) => setDraft({ ...draft, og_description: event.target.value })} /></label>
            <div className="admin-checkbox-group">
              <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.indexable} onChange={(event) => setDraft({ ...draft, indexable: event.target.checked })} /> Allow indexing</label>
              <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.follow_links} onChange={(event) => setDraft({ ...draft, follow_links: event.target.checked })} /> Allow link following</label>
            </div>
          </div>
          <div className="admin-search-preview"><small>SEARCH PREVIEW</small><strong>{draft.meta_title || settings.site_title}</strong><span>{draft.canonical_url}</span><p>{draft.meta_description || settings.meta_description}</p></div>
        </form>
      </div>}

      {tab === 'analysis' && <div className="admin-seo-analysis">
        <div className="admin-card admin-analysis-selector">
          <label>Page to inspect<select className="admin-select" value={pagePath} onChange={(event) => setPagePath(event.target.value)}>{publicPages.map((page) => <option value={page.path} key={page.path}>{page.label} · {page.path}</option>)}</select></label>
          <p>These are automated technical checks against saved metadata and the live same-origin page. They are not ranking predictions.</p>
          <LinkExternal href={pagePath} />
        </div>
        <div className="admin-card admin-checklist">
          <h2>Technical checklist</h2>
          <CheckRow ok={Boolean(draft.meta_title.trim())} label="Meta title is present" recommendation="Add a concise page title." />
          <CheckRow ok={!duplicateTitle} label="Meta title is unique" recommendation="Use a distinct title for this page." />
          <CheckRow ok={Boolean(draft.meta_description.trim())} label="Meta description is present" recommendation="Add a useful page-specific description." />
          <CheckRow ok={!duplicateDescription} label="Meta description is unique" recommendation="Avoid reusing another page description." />
          <CheckRow ok={canonicalValid} label="Canonical URL is valid" recommendation="Use a complete absolute http(s) URL and choose the preferred URL." />
          <CheckRow ok={pathSeoFriendly} label="URL path is readable" recommendation="Prefer short lowercase words separated by hyphens." />
          <CheckRow ok={Boolean(draft.og_image_url || settings.default_og_image_url)} label="Open Graph image is configured" recommendation="Add a relevant social preview image." />
          <CheckRow ok={frameAudit.headings === 1} pending={frameAudit.headings === null} label={frameAudit.headings === null ? 'H1 heading check pending' : `${frameAudit.headings} H1 heading${frameAudit.headings === 1 ? '' : 's'} found`} recommendation={frameAudit.headings === 0 ? 'Add one descriptive H1.' : 'Use a single main H1 heading on the page.'} />
          <CheckRow ok={frameAudit.missingAlt === 0} pending={frameAudit.missingAlt === null} label={frameAudit.missingAlt === null ? 'Image alt check pending' : `${frameAudit.missingAlt} image${frameAudit.missingAlt === 1 ? '' : 's'} missing alt text`} recommendation="Write concise, accurate alt text for meaningful images." />
          <CheckRow ok={frameAudit.schema === true} pending={frameAudit.schema === null} label="Structured data detected" recommendation="Add schema only for information actually displayed on the page." />
          <CheckRow ok={oversizedImageCount === 0} label={`${oversizedImageCount} library image${oversizedImageCount === 1 ? '' : 's'} over 1 MB`} recommendation="Use Cloudinary f_auto,q_auto delivery and upload appropriately sized images." />
        </div>
        <iframe ref={frameRef} className="admin-seo-audit-frame" src={pagePath} title={`Live audit of ${pagePath}`} tabIndex={-1} aria-hidden="true" />
      </div>}

      {tab === 'keywords' && <div className="admin-keyword-layout">
        <form className="admin-card admin-form admin-keyword-form" onSubmit={(event) => void addKeyword(event)}>
          <p className="admin-kicker">TARGET PLANNING</p><h2>{keywordDraft.id ? 'Edit target' : 'Add keyword target'}</h2>
          <label>Primary keyword<input required value={keywordDraft.primary_keyword || ''} onChange={(event) => setKeywordDraft({ ...keywordDraft, primary_keyword: event.target.value })} /></label>
          <label>Secondary keywords<input value={(keywordDraft.secondary_keywords || []).join(', ')} onChange={(event) => setKeywordDraft({ ...keywordDraft, secondary_keywords: event.target.value.split(',').map((word) => word.trim()).filter(Boolean) })} /></label>
          <label>Location-based keywords<input value={(keywordDraft.location_keywords || []).join(', ')} onChange={(event) => setKeywordDraft({ ...keywordDraft, location_keywords: event.target.value.split(',').map((word) => word.trim()).filter(Boolean) })} placeholder="For example, New Delhi" /></label>
          <label>Target page<select required value={keywordDraft.target_path || ''} onChange={(event) => setKeywordDraft({ ...keywordDraft, target_path: event.target.value })}><option value="">Select a page</option>{publicPages.map((page) => <option key={page.path} value={page.path}>{page.label}</option>)}</select></label>
          <label>Notes<textarea value={keywordDraft.notes || ''} onChange={(event) => setKeywordDraft({ ...keywordDraft, notes: event.target.value })} /></label>
          <button type="submit" className="admin-button"><Plus size={14} /> Save target</button>
          <p className="admin-help-text">Suggestions are planning prompts based on the visible page and carpet/flooring business category—not ranking data.</p>
        </form>
        <div className="admin-card admin-keyword-table">
          <h2>Keyword targets</h2>
          {keywords.length === 0 ? <p className="admin-muted">No keyword targets yet.</p> : keywords.map((item) => <article key={item.id}>
            <div><strong>{item.primary_keyword}</strong><small>{item.target_path}</small><p>{[...item.secondary_keywords, ...item.location_keywords].join(' · ') || item.notes || 'No related keywords'}</p></div>
            <button type="button" aria-label={`Delete keyword ${item.primary_keyword}`} onClick={() => void deleteKeywordTarget(item.id).then(refresh).catch((deleteError: unknown) => setError(deleteError instanceof Error ? deleteError.message : 'Keyword could not be deleted.'))}><Trash2 size={15} /></button>
          </article>)}
        </div>
      </div>}

      {tab === 'redirects' && <div className="admin-redirect-layout">
        <form className="admin-card admin-form admin-redirect-form" onSubmit={(event) => void addRedirect(event)}>
          <p className="admin-kicker">URL MANAGEMENT</p><h2>Add redirect</h2>
          <label>From path<input required value={redirectDraft.from_path} onChange={(event) => setRedirectDraft({ ...redirectDraft, from_path: event.target.value })} placeholder="/old-page" /></label>
          <label>To path or URL<input required value={redirectDraft.to_path} onChange={(event) => setRedirectDraft({ ...redirectDraft, to_path: event.target.value })} placeholder="/new-page" /></label>
          <label>Status<select value={redirectDraft.status_code} onChange={(event) => setRedirectDraft({ ...redirectDraft, status_code: Number(event.target.value) as 301 | 302 })}><option value={301}>301 · Permanent</option><option value={302}>302 · Temporary</option></select></label>
          <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={redirectDraft.enabled} onChange={(event) => setRedirectDraft({ ...redirectDraft, enabled: event.target.checked })} /> Enable redirect</label>
          <button type="submit" className="admin-button"><Plus size={14} /> Save redirect</button>
          <p className="admin-help-text">Redirect rules take effect on the Node production server after deployment. Static hosting needs an equivalent host-level redirect rule.</p>
        </form>
        <div className="admin-card admin-redirect-table">
          <h2>Configured redirects</h2>
          {redirects.length === 0 ? <p className="admin-muted">No redirects configured.</p> : redirects.map((redirect) => <article key={redirect.from_path}>
            <code>{redirect.from_path}</code><span>{redirect.status_code}</span><code>{redirect.to_path}</code>
            <button type="button" aria-label={`Delete redirect from ${redirect.from_path}`} onClick={() => void removeRedirect(redirect.from_path)}><Trash2 size={14} /></button>
          </article>)}
        </div>
      </div>}
    </section>
  );
}

function CheckRow({ ok, pending = false, label, recommendation }: { ok: boolean; pending?: boolean; label: string; recommendation: string }) {
  return <div className={`admin-check-row${ok ? ' is-ok' : pending ? ' is-pending' : ' is-warning'}`}>
    <span className="admin-check-row__icon">{ok ? <Check size={14} /> : pending ? '…' : '!'}</span>
    <div><strong>{label}</strong>{!ok && !pending && <p>{recommendation}</p>}</div>
  </div>;
}

function LinkExternal({ href }: { href: string }) {
  return <a className="admin-text-link" href={href} target="_blank" rel="noopener noreferrer">Open public page <ExternalLink size={14} /></a>;
}
