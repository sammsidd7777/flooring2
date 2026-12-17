import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Copy, Download, Grid2X2, List, Search, Sparkles, Trash2, X } from 'lucide-react';
import { EmptyState, ImageUploader, PageHeading } from './AdminComponents';
import { deleteMedia, listCategories, listMedia, listProducts, suggestMediaAltText, updateMedia } from './repository';
import { formatFileSize } from './cloudinary';
import type { CloudAsset, CmsCategory, CmsMedia, CmsProduct } from './types';

export function MediaPage() {
  const [media, setMedia] = useState<CmsMedia[]>([]);
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [products, setProducts] = useState<CmsProduct[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selected, setSelected] = useState<CmsMedia | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const [suggestingAlt, setSuggestingAlt] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uploadingAssets, setUploadingAssets] = useState<CloudAsset[]>([]);

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [mediaRows, categoryRows, productRows] = await Promise.all([listMedia(), listCategories(), listProducts()]);
      setMedia(mediaRows);
      setCategories(categoryRows);
      setProducts(productRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Media could not be loaded.');
    } finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);

  const visible = useMemo(() => media
    .filter((item) => {
      const relatedProduct = products.find((product) => product.id === item.product_id);
      const matchesCategory = categoryFilter === 'all'
        || item.category_id === categoryFilter
        || relatedProduct?.category_id === categoryFilter;
      const matchesSearch = `${item.original_filename} ${item.title} ${item.alt_text} ${item.caption}`.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => sort === 'newest'
      ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      : new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
  [media, products, categoryFilter, search, sort]);

  const copyUrl = async (item: CmsMedia) => {
    setError('');
    try {
      await navigator.clipboard.writeText(item.secure_url);
      setNotice('Image URL copied.');
    } catch (copyError) {
      setError(copyError instanceof Error ? `Could not copy image URL: ${copyError.message}` : 'Clipboard access was denied.');
    }
  };

  const openDetails = (item: CmsMedia) => {
    setSelected(item);
    setAltDraft(item.alt_text);
  };

  const suggestAlt = async () => {
    if (!selected) return;
    setSuggestingAlt(true);
    setError('');
    try {
      const relatedProduct = products.find((product) => product.id === selected.product_id);
      const categoryId = selected.category_id || relatedProduct?.category_id;
      const category = categories.find((entry) => entry.id === categoryId);
      const context = [relatedProduct?.name, category?.name].filter(Boolean).join(' · ');
      setAltDraft(await suggestMediaAltText(selected.secure_url, context));
      setNotice('Review the image-based suggestion, then save it with the other metadata.');
    } catch (suggestionError) {
      setError(suggestionError instanceof Error ? suggestionError.message : 'Alt text could not be suggested.');
    } finally {
      setSuggestingAlt(false);
    }
  };

  const saveMetadata = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    try {
      await updateMedia(selected.id, {
        title: String(form.get('title') || ''),
        alt_text: String(form.get('alt_text') || ''),
        caption: String(form.get('caption') || ''),
      });
      setNotice('Media metadata saved.');
      setSelected(null);
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Media metadata could not be saved.');
    }
  };

  const remove = async (item: CmsMedia) => {
    const isUsed = Boolean(item.product_id || item.category_id || item.banner_id);
    if (isUsed) {
      setError('This image is assigned to public content. Remove it from that content before deleting it.');
      return;
    }
    if (!window.confirm(`Permanently delete "${item.original_filename}" from Cloudinary?`)) return;
    setError('');
    try {
      await deleteMedia(item);
      setNotice(`Deleted ${item.original_filename} from Cloudinary and the library.`);
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'The Cloudinary asset could not be deleted.');
    }
  };

  const handleUpload = async (assets: CloudAsset[]) => {
    try {
      await refresh();
      setUploadingAssets(assets);
      setNotice(`${assets.length} image${assets.length === 1 ? '' : 's'} uploaded.`);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'The uploaded media could not be refreshed.');
    }
  };

  return (
    <section>
      <PageHeading kicker="ASSET MANAGEMENT" title="Media library" description="Review, search, organize, and edit image metadata.">
        <ImageUploader assets={[]} onChange={(assets) => void handleUpload(assets)} multiple label="Upload media" />
      </PageHeading>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      {uploadingAssets.length > 0 && <div className="admin-card admin-upload-previews">{uploadingAssets.map((asset) => <img key={asset.public_id} src={asset.secure_url} alt={asset.original_filename} width="80" height="60" />)}</div>}
      <div className="admin-toolbar admin-card">
        <label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search filenames and metadata…" aria-label="Search media" /></label>
        <select className="admin-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <select className="admin-select" value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'oldest')} aria-label="Sort media">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
        <div className="admin-view-toggle" aria-label="Media view">
          <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-label="Grid view" onClick={() => setView('grid')}><Grid2X2 size={16} /></button>
          <button type="button" className={view === 'list' ? 'is-active' : ''} aria-label="List view" onClick={() => setView('list')}><List size={16} /></button>
        </div>
      </div>
      {loading ? <div className="admin-card admin-empty">Loading media…</div> : visible.length === 0 ? (
        <div className="admin-card"><EmptyState title={media.length ? 'No matching images' : 'Your media library is empty'}><span>Upload JPEG, PNG, WebP or AVIF images to begin.</span></EmptyState></div>
      ) : <div className={`admin-media-grid${view === 'list' ? ' is-list' : ''}`}>{visible.map((item) => {
        const categoryId = item.category_id || products.find((product) => product.id === item.product_id)?.category_id;
        const category = categories.find((entry) => entry.id === categoryId)?.name;
        return (
          <article className="admin-card admin-media-item" key={item.id}>
            <button type="button" className="admin-media-item__image" onClick={() => openDetails(item)} aria-label={`Preview ${item.original_filename}`}>
              <img src={item.secure_url} alt={item.alt_text} width={item.width} height={item.height} loading="lazy" />
            </button>
            <div className="admin-media-item__body">
              <strong title={item.original_filename}>{item.title || item.original_filename}</strong>
              <small>{item.width} × {item.height} · {formatFileSize(item.bytes)} · {item.format.toUpperCase()}</small>
              {category && <small className="admin-media-category">{category}</small>}
              <div className="admin-row-actions">
                <button type="button" aria-label={`Preview and edit ${item.original_filename}`} onClick={() => openDetails(item)}>Details</button>
                <button type="button" aria-label={`Copy URL for ${item.original_filename}`} onClick={() => void copyUrl(item)}><Copy size={14} /></button>
                <a aria-label={`Download ${item.original_filename}`} href={item.secure_url.replace('/image/upload/', '/image/upload/fl_attachment/')} download target="_blank" rel="noopener noreferrer"><Download size={14} /></a>
                <button type="button" aria-label={`Delete ${item.original_filename}`} disabled={Boolean(item.product_id || item.category_id || item.banner_id)} onClick={() => void remove(item)}><Trash2 size={14} /></button>
              </div>
            </div>
          </article>
        );
      })}</div>}

      {selected && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section className="admin-modal admin-media-modal" role="dialog" aria-modal="true" aria-labelledby="media-details-title">
          <div className="admin-modal__header"><div><p className="admin-kicker">MEDIA DETAILS</p><h2 id="media-details-title">{selected.original_filename}</h2></div><button type="button" className="admin-icon-button" onClick={() => setSelected(null)} aria-label="Close preview"><X size={17} /></button></div>
          <img className="admin-media-modal__image" src={selected.secure_url} alt={selected.alt_text} width={selected.width} height={selected.height} />
          <p className="admin-media-dimensions">{selected.width} × {selected.height} px · {formatFileSize(selected.bytes)} · {selected.format.toUpperCase()}</p>
          <form className="admin-form" onSubmit={(event) => void saveMetadata(event)}>
            <label>Image title<input name="title" defaultValue={selected.title} /></label>
            <label>Alt text<input name="alt_text" value={altDraft} onChange={(event) => setAltDraft(event.target.value)} placeholder="Describe the visible image content" /></label>
            <div className="admin-row-actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => void suggestAlt()} disabled={suggestingAlt}>
                <Sparkles size={14} /> {suggestingAlt ? 'Analyzing image…' : 'Suggest from image'}
              </button>
            </div>
            <p className="admin-help-text">Suggestions analyze this image with the configured server-side vision provider. Review for accuracy before saving; the provider is not called unless you request a suggestion.</p>
            <label>Caption<textarea name="caption" defaultValue={selected.caption} /></label>
            <div className="admin-modal__actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => void copyUrl(selected)}><Copy size={14} /> Copy URL</button>
              <a className="admin-button admin-button--secondary" href={selected.secure_url.replace('/image/upload/', '/image/upload/fl_attachment/')} download target="_blank" rel="noopener noreferrer"><Download size={14} /> Download</a>
              <button type="submit" className="admin-button"><Check size={14} /> Save metadata</button>
            </div>
          </form>
        </section>
      </div>}
    </section>
  );
}
