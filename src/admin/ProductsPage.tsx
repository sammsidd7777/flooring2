import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ImageUploader, PageHeading } from './AdminComponents';
import { listCategories, listProducts, saveProduct, deleteProduct } from './repository';
import { loadSeoForEntity, saveSeoForEntity } from './seoRepository';
import type { CloudAsset, CmsCategory, CmsProduct, ProductStatus } from './types';
import { supabase } from '../lib/supabase';

interface ProductDraft {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  status: ProductStatus;
  images: CloudAsset[];
  featured_image_url: string;
  meta_title: string;
  meta_description: string;
  focus_keyword: string;
  secondary_keywords: string;
  image_alt_text: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  indexable: boolean;
  follow_links: boolean;
}

const emptyDraft: ProductDraft = {
  id: '',
  category_id: '',
  name: '',
  slug: '',
  description: '',
  status: 'draft',
  images: [],
  featured_image_url: '',
  meta_title: '',
  meta_description: '',
  focus_keyword: '',
  secondary_keywords: '',
  image_alt_text: '',
  canonical_url: '',
  og_title: '',
  og_description: '',
  og_image_url: '',
  indexable: true,
  follow_links: true,
};

function slugify(value: string) {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function ProductsPage() {
  const [products, setProducts] = useState<CmsProduct[]>([]);
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [preview, setPreview] = useState<ProductDraft | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [productRows, categoryRows] = await Promise.all([listProducts(), listCategories()]);
      setProducts(productRows);
      setCategories(categoryRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Products could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void refresh(); }, []);

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesText = `${product.name} ${product.description} ${product.slug}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || product.category_id === categoryFilter;
    return matchesText && matchesStatus && matchesCategory;
  }), [products, query, statusFilter, categoryFilter]);

  const startNew = () => {
    setError('');
    setNotice('');
    setDraft({ ...emptyDraft });
  };

  const editProduct = async (product: CmsProduct) => {
    setError('');
    setNotice('');
    const fallbackSeo = {
      meta_title: `${product.name} | Krishna Enterprises`,
      meta_description: product.description.slice(0, 160),
      focus_keyword: product.name.toLowerCase(),
      secondary_keywords: '',
      image_alt_text: product.name,
      canonical_url: `${window.location.origin}/products/${product.slug}`,
      og_title: product.name,
      og_description: product.description,
      og_image_url: product.featured_image_url || '',
      indexable: product.status === 'published',
      follow_links: true,
    };
    try {
      const seo = await loadSeoForEntity('product_seo', 'product_id', product.id);
      setDraft({
        ...emptyDraft,
        ...fallbackSeo,
        ...(seo || {}),
        indexable: typeof seo?.indexable === 'boolean' ? seo.indexable : product.status === 'published',
        follow_links: typeof seo?.follow_links === 'boolean' ? seo.follow_links : true,
        id: product.id,
        category_id: product.category_id || '',
        name: product.name,
        slug: product.slug,
        description: product.description,
        status: product.status,
        images: product.images || [],
        featured_image_url: product.featured_image_url || '',
        secondary_keywords: Array.isArray(seo?.secondary_keywords) ? (seo.secondary_keywords as string[]).join(', ') : '',
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Product SEO could not be loaded.');
    }
  };

  const update = (key: keyof ProductDraft, value: string | CloudAsset[] | boolean) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, [key]: value };
      if (key === 'name' && !current.id) {
        const slug = slugify(String(value));
        next.slug = slug;
        if (!current.meta_title || current.meta_title.endsWith(' | Krishna Enterprises')) {
          next.meta_title = slug ? `${String(value).trim()} | Krishna Enterprises` : '';
        }
        if (!current.og_title) next.og_title = String(value).trim();
        if (!current.focus_keyword) next.focus_keyword = String(value).trim().toLowerCase();
        if (!current.image_alt_text) next.image_alt_text = String(value).trim();
      }
      if (key === 'description' && !current.id) {
        next.meta_description = String(value).trim().slice(0, 160);
        next.og_description = String(value).trim();
      }
      if (key === 'images') {
        const images = value as CloudAsset[];
        if (!images.some((image) => image.secure_url === current.featured_image_url)) {
          next.featured_image_url = images[0]?.secure_url || '';
        }
        if (!current.og_image_url) next.og_image_url = images[0]?.secure_url || '';
      }
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const product = await saveProduct({
        id: draft.id,
        category_id: draft.category_id || null,
        name: draft.name,
        slug: draft.slug,
        description: draft.description,
        status: draft.status,
        images: draft.images,
        featured_image_url: draft.featured_image_url || draft.images[0]?.secure_url || null,
      });
      if (!supabase) throw new Error('Supabase is not configured.');
      await saveSeoForEntity('product_seo', {
        product_id: product.id,
        meta_title: draft.meta_title || `${draft.name} | Krishna Enterprises`,
        meta_description: draft.meta_description || draft.description.slice(0, 160),
        slug: draft.slug,
        focus_keyword: draft.focus_keyword,
        secondary_keywords: draft.secondary_keywords.split(',').map((word) => word.trim()).filter(Boolean),
        image_alt_text: draft.image_alt_text,
        canonical_url: draft.canonical_url || `${window.location.origin}/products/${draft.slug}`,
        og_title: draft.og_title || draft.name,
        og_description: draft.og_description || draft.description,
        og_image_url: draft.og_image_url || draft.featured_image_url,
        indexable: draft.indexable,
        follow_links: draft.follow_links,
      });
      setDraft(null);
      setNotice(draft.status === 'published' ? 'Product saved and published.' : 'Draft saved.');
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Product could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (product: CmsProduct) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError('');
    try {
      await deleteProduct(product.id);
      setNotice(`Deleted ${product.name}. Its media files remain in the Media Library.`);
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Product could not be deleted.');
    }
  };

  return (
    <section>
      <PageHeading kicker="CATALOGUE" title="Products" description="Create, edit, preview and publish product listings.">
        <button type="button" className="admin-button" onClick={startNew}><Plus size={15} /> Add product</button>
      </PageHeading>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}

      <div className="admin-toolbar admin-card">
        <label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products…" aria-label="Search products" /></label>
        <select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option>
        </select>
        <select className="admin-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
        </select>
      </div>

      <div className="admin-card admin-table-card">
        {loading ? <p className="admin-muted">Loading products…</p> : visibleProducts.length === 0 ? (
          <div className="admin-empty"><strong>{products.length ? 'No matching products' : 'Your catalogue is ready'}</strong><span>{products.length ? 'Adjust the filters or search terms.' : 'Add a product to get started.'}</span></div>
        ) : (
          <div className="admin-table-scroll"><table className="admin-table">
            <thead><tr><th>Product</th><th>Category</th><th>Status</th><th>Updated</th><th><span className="admin-visually-hidden">Actions</span></th></tr></thead>
            <tbody>{visibleProducts.map((product) => (
              <tr key={product.id}>
                <td><div className="admin-product-cell">
                  {product.featured_image_url ? <img src={product.featured_image_url} alt="" width="44" height="44" /> : <span className="admin-product-placeholder" />}
                  <span><strong>{product.name}</strong><small>/{product.slug}</small></span>
                </div></td>
                <td>{categories.find((category) => category.id === product.category_id)?.name || 'Unassigned'}</td>
                <td><span className={`admin-status admin-status--${product.status}`}>{product.status}</span></td>
                <td>{new Date(product.updated_at).toLocaleDateString()}</td>
                <td><div className="admin-row-actions">
                  <button type="button" title="Preview product" aria-label={`Preview ${product.name}`} onClick={() => setPreview({
                    ...emptyDraft,
                    id: product.id, category_id: product.category_id || '', name: product.name, slug: product.slug,
                    description: product.description, status: product.status, images: product.images || [],
                    featured_image_url: product.featured_image_url || '', meta_title: `${product.name} | Krishna Enterprises`,
                    meta_description: product.description.slice(0, 160), focus_keyword: '', secondary_keywords: '',
                    image_alt_text: product.name, canonical_url: '', og_title: product.name, og_description: product.description,
                    og_image_url: product.featured_image_url || '', indexable: product.status === 'published', follow_links: true,
                  })}><Eye size={15} /></button>
                  <button type="button" title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => void editProduct(product)}><Pencil size={15} /></button>
                  <button type="button" title="Delete product" aria-label={`Delete ${product.name}`} onClick={() => void removeProduct(product)}><Trash2 size={15} /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      {draft && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
          <div className="admin-modal__header"><div><p className="admin-kicker">PRODUCT DETAILS</p><h2 id="product-form-title">{draft.id ? 'Edit product' : 'Add product'}</h2></div><button type="button" className="admin-icon-button" onClick={() => setDraft(null)} aria-label="Close editor">×</button></div>
          <form className="admin-form" onSubmit={(event) => void submit(event)}>
            <div className="admin-form-grid">
              <label>Product name<input required value={draft.name} onChange={(event) => update('name', event.target.value)} /></label>
              <label>URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={draft.slug} onChange={(event) => update('slug', event.target.value)} /></label>
            </div>
            <label>Description<textarea required value={draft.description} onChange={(event) => update('description', event.target.value)} /></label>
            <div className="admin-form-grid">
              <label>Category<select value={draft.category_id} onChange={(event) => update('category_id', event.target.value)}><option value="">Unassigned</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
              <label>Status<select value={draft.status} onChange={(event) => update('status', event.target.value as ProductStatus)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
            </div>
            <ImageUploader assets={draft.images} onChange={(images) => update('images', images)} multiple label="Product gallery images" />
            {draft.images.length > 0 && <fieldset className="admin-featured-select"><legend>Featured image</legend>{draft.images.map((image) => <label key={image.public_id}><input type="radio" name="featured-image" checked={draft.featured_image_url === image.secure_url} onChange={() => update('featured_image_url', image.secure_url)} /><img src={image.secure_url} alt="" width="38" height="38" />{image.original_filename}</label>)}</fieldset>}
            <details className="admin-seo-details" open>
              <summary>Search and social metadata</summary>
              <div className="admin-form">
                <label>SEO title<input maxLength={70} value={draft.meta_title} onChange={(event) => update('meta_title', event.target.value)} /></label>
                <label>Meta description<textarea maxLength={170} value={draft.meta_description} onChange={(event) => update('meta_description', event.target.value)} /></label>
                <div className="admin-form-grid"><label>Focus keyword<input value={draft.focus_keyword} onChange={(event) => update('focus_keyword', event.target.value)} /></label><label>Secondary keywords<input value={draft.secondary_keywords} onChange={(event) => update('secondary_keywords', event.target.value)} placeholder="Separate with commas" /></label></div>
                <label>Image alt text<input value={draft.image_alt_text} onChange={(event) => update('image_alt_text', event.target.value)} /></label>
                <label>Canonical URL<input type="url" value={draft.canonical_url} onChange={(event) => update('canonical_url', event.target.value)} /></label>
                <label>Open Graph title<input value={draft.og_title} onChange={(event) => update('og_title', event.target.value)} /></label>
                <label>Open Graph description<textarea value={draft.og_description} onChange={(event) => update('og_description', event.target.value)} /></label>
                <label>Open Graph image URL<input type="url" value={draft.og_image_url} onChange={(event) => update('og_image_url', event.target.value)} /></label>
                <div className="admin-form-grid">
                  <label className="admin-checkbox"><input type="checkbox" checked={draft.indexable} onChange={(event) => update('indexable', event.target.checked)} /> Allow search indexing</label>
                  <label className="admin-checkbox"><input type="checkbox" checked={draft.follow_links} onChange={(event) => update('follow_links', event.target.checked)} /> Allow search engines to follow links</label>
                </div>
              </div>
            </details>
            <div className="admin-modal__actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => { setPreview(draft); setDraft(null); }}>Preview</button>
              <button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className="admin-button" disabled={saving}>{saving ? 'Saving…' : draft.status === 'published' ? 'Save & publish' : 'Save draft'}</button>
            </div>
          </form>
        </section>
      </div>}

      {preview && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}>
        <section className="admin-modal admin-preview-modal" role="dialog" aria-modal="true" aria-labelledby="product-preview-title">
          <div className="admin-modal__header"><div><p className="admin-kicker">PREVIEW</p><h2 id="product-preview-title">{preview.name || 'Product preview'}</h2></div><button type="button" className="admin-icon-button" onClick={() => setPreview(null)} aria-label="Close preview">×</button></div>
          {preview.featured_image_url && <img className="admin-preview-image" src={preview.featured_image_url} alt={preview.image_alt_text || preview.name} />}
          <p>{preview.description || 'Add a description to preview the product content.'}</p>
          <div className="admin-search-preview"><small>SEARCH PREVIEW</small><strong>{preview.meta_title || preview.name || 'Product title'}</strong><span>{preview.canonical_url || `${window.location.origin}/products/${preview.slug}`}</span><p>{preview.meta_description || 'Add a concise meta description for this product.'}</p></div>
        </section>
      </div>}
    </section>
  );
}
