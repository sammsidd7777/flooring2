import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { ImageUploader, PageHeading } from './AdminComponents';
import { deleteBanner, listBanners, saveBanner } from './repository';
import type { CloudAsset, CmsBanner } from './types';

interface BannerDraft {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  image_alt: string;
  image_public_id: string;
  cta_text: string;
  destination_url: string;
  is_enabled: boolean;
  display_order: number;
  asset: CloudAsset | null;
}

const blank: BannerDraft = {
  id: '',
  title: '',
  subtitle: '',
  image_url: '',
  image_alt: '',
  image_public_id: '',
  cta_text: '',
  destination_url: '',
  is_enabled: false,
  display_order: 0,
  asset: null,
};

export function BannersPage() {
  const [banners, setBanners] = useState<CmsBanner[]>([]);
  const [draft, setDraft] = useState<BannerDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try { setBanners(await listBanners()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Banners could not be loaded.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);

  const startEdit = (banner?: CmsBanner) => {
    setError('');
    setNotice('');
    setDraft(banner ? { ...banner, asset: null } : { ...blank, display_order: banners.length });
  };

  const update = (key: keyof BannerDraft, value: string | boolean | number | CloudAsset[]) => {
    setDraft((current) => {
      if (!current) return current;
      if (key === 'asset' && Array.isArray(value)) {
        const asset = value[0] || null;
        return { ...current, asset, image_url: asset?.secure_url || '', image_public_id: asset?.public_id || '' };
      }
      return { ...current, [key]: value } as BannerDraft;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError('');
    try {
      await saveBanner({
        id: draft.id,
        title: draft.title,
        subtitle: draft.subtitle,
        image_url: draft.image_url,
        image_alt: draft.image_alt,
        image_public_id: draft.image_public_id,
        cta_text: draft.cta_text,
        destination_url: draft.destination_url,
        is_enabled: draft.is_enabled,
        display_order: draft.display_order,
        asset: draft.asset,
      });
      setDraft(null);
      setNotice('Banner saved.');
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Banner could not be saved.');
    } finally { setSaving(false); }
  };

  const toggle = async (banner: CmsBanner) => {
    try {
      await saveBanner({ ...banner, asset: null, is_enabled: !banner.is_enabled });
      setNotice(`Banner ${banner.is_enabled ? 'disabled' : 'enabled'}.`);
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Banner status could not be changed.');
    }
  };

  const reorder = async (banner: CmsBanner, delta: number) => {
    const reordered = [...banners].sort((a, b) => a.display_order - b.display_order);
    const index = reordered.findIndex((entry) => entry.id === banner.id);
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= reordered.length) return;
    [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
    try {
      await Promise.all(reordered.map((entry, order) => saveBanner({ ...entry, display_order: order, asset: null })));
      await refresh();
      setNotice('Banner order updated.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Banner order could not be saved.');
    }
  };

  const remove = async (banner: CmsBanner) => {
    if (!window.confirm(`Delete "${banner.title || 'this banner'}"? The image will remain in the Media Library.`)) return;
    try {
      await deleteBanner(banner.id);
      setNotice('Banner deleted.');
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Banner could not be deleted.');
    }
  };

  return (
    <section>
      <PageHeading kicker="HOMEPAGE" title="Banners" description="Manage hero slides, calls to action, visibility, and display order.">
        <button type="button" className="admin-button" onClick={() => startEdit()}><Plus size={15} /> Add banner</button>
      </PageHeading>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      <div className="admin-banner-toolbar">
        <span className="admin-kicker">LAYOUT PREVIEW</span>
        <div className="admin-view-toggle"><button type="button" className={previewMode === 'desktop' ? 'is-active' : ''} onClick={() => setPreviewMode('desktop')}>Desktop</button><button type="button" className={previewMode === 'mobile' ? 'is-active' : ''} onClick={() => setPreviewMode('mobile')}>Mobile</button></div>
      </div>
      {loading ? <div className="admin-card admin-empty">Loading banners…</div> : banners.length === 0 ? (
        <div className="admin-card admin-empty"><strong>No banners yet</strong><span>Add a banner to prepare a homepage slide.</span></div>
      ) : <div className={`admin-banner-list is-${previewMode}`}>{[...banners].sort((a, b) => a.display_order - b.display_order).map((banner) => (
        <article className="admin-card admin-banner-card" key={banner.id}>
          <div className="admin-banner-card__preview" style={{ backgroundImage: `linear-gradient(90deg,rgba(20,18,15,.78),rgba(20,18,15,.08)),url("${banner.image_url}")` }}>
            <div><small>KRISHNA ENTERPRISES</small><h2>{banner.title || 'Banner title'}</h2><p>{banner.subtitle || 'Banner subtitle'}</p>{banner.cta_text && <span>{banner.cta_text}</span>}</div>
            <span className="admin-banner-preview-label">{previewMode} preview</span>
          </div>
          <div className="admin-banner-card__details">
            <div><strong>{banner.title || 'Untitled banner'}</strong><small>Order {banner.display_order + 1} · {banner.destination_url || 'No CTA destination'}</small></div>
            <span className={`admin-status ${banner.is_enabled ? 'admin-status--published' : 'admin-status--draft'}`}>{banner.is_enabled ? 'Enabled' : 'Disabled'}</span>
            <div className="admin-row-actions">
              <button type="button" aria-label="Move banner up" onClick={() => void reorder(banner, -1)}><ArrowUp size={14} /></button>
              <button type="button" aria-label="Move banner down" onClick={() => void reorder(banner, 1)}><ArrowDown size={14} /></button>
              <button type="button" onClick={() => void toggle(banner)}>{banner.is_enabled ? 'Disable' : 'Enable'}</button>
              <button type="button" aria-label="Edit banner" onClick={() => startEdit(banner)}><Pencil size={14} /></button>
              <button type="button" aria-label="Delete banner" onClick={() => void remove(banner)}><Trash2 size={14} /></button>
            </div>
          </div>
        </article>
      ))}</div>}

      {draft && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="banner-form-title">
          <div className="admin-modal__header"><div><p className="admin-kicker">HOMEPAGE SLIDE</p><h2 id="banner-form-title">{draft.id ? 'Edit banner' : 'Add banner'}</h2></div><button type="button" className="admin-icon-button" aria-label="Close editor" onClick={() => setDraft(null)}>×</button></div>
          <form className="admin-form" onSubmit={(event) => void submit(event)}>
            <label>Banner title<input value={draft.title} onChange={(event) => update('title', event.target.value)} /></label>
            <label>Subtitle<textarea value={draft.subtitle} onChange={(event) => update('subtitle', event.target.value)} /></label>
            <ImageUploader assets={draft.asset ? [draft.asset] : []} onChange={(assets) => update('asset', assets)} label="Banner image" />
            <label>Banner image alt text<input value={draft.image_alt} onChange={(event) => update('image_alt', event.target.value)} /></label>
            {draft.image_url && <div className="admin-banner-form-preview"><img src={draft.image_url} alt="Banner preview" width="640" height="260" /></div>}
            <div className="admin-form-grid"><label>CTA text<input value={draft.cta_text} onChange={(event) => update('cta_text', event.target.value)} /></label><label>CTA destination<input type="url" value={draft.destination_url} onChange={(event) => update('destination_url', event.target.value)} placeholder="https:// or /page" /></label></div>
            <div className="admin-form-grid"><label>Display order<input type="number" min="0" value={draft.display_order} onChange={(event) => update('display_order', Number(event.target.value))} /></label><label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.is_enabled} onChange={(event) => update('is_enabled', event.target.checked)} /> Enable this banner</label></div>
            <div className="admin-modal__actions"><button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button><button type="submit" className="admin-button" disabled={saving || !draft.image_url}>{saving ? 'Saving…' : 'Save banner'}</button></div>
          </form>
        </section>
      </div>}
    </section>
  );
}
