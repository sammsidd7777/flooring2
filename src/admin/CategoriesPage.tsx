import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ImageUploader, PageHeading } from './AdminComponents';
import { deleteCategory, listCategories, saveCategory } from './repository';
import { loadSeoForEntity, saveSeoForEntity } from './seoRepository';
import type { CloudAsset, CmsCategory } from './types';
import { supabase } from '../lib/supabase';

interface CategoryDraft {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_visible: boolean;
  cover_image_url: string;
  cover_image_alt: string;
  cover_asset: CloudAsset | null;
  meta_title: string;
  meta_description: string;
  focus_keyword: string;
  canonical_url: string;
  indexable: boolean;
  follow_links: boolean;
}

const blankDraft: CategoryDraft = {
  id: '',
  name: '',
  slug: '',
  description: '',
  is_visible: true,
  cover_image_url: '',
  cover_image_alt: '',
  cover_asset: null,
  meta_title: '',
  meta_description: '',
  focus_keyword: '',
  canonical_url: '',
  indexable: true,
  follow_links: true,
};

function slugify(value: string) {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<CmsCategory[]>([]);
  const [draft, setDraft] = useState<CategoryDraft | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try { setCategories(await listCategories()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Categories could not be loaded.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => categories.filter((category) => (
    `${category.name} ${category.description} ${category.slug}`.toLowerCase().includes(query.toLowerCase())
  )), [categories, query]);

  const edit = async (category?: CmsCategory) => {
    setError('');
    setNotice('');
    if (!category) {
      setDraft({ ...blankDraft });
      return;
    }
    try {
      const seo = await loadSeoForEntity('category_seo', 'category_id', category.id);
      setDraft({
        ...blankDraft,
        ...(seo || {}),
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        is_visible: category.is_visible,
        cover_image_url: category.cover_image_url || '',
        cover_image_alt: String(seo?.image_alt_text || category.cover_image_alt || ''),
        meta_title: String(seo?.meta_title || `${category.name} | Krishna Enterprises`),
        meta_description: String(seo?.meta_description || category.description.slice(0, 160)),
        focus_keyword: String(seo?.focus_keyword || category.name.toLowerCase()),
        canonical_url: String(seo?.canonical_url || `${window.location.origin}/collections/${category.slug}`),
        indexable: Boolean(seo?.indexable ?? category.is_visible),
        follow_links: Boolean(seo?.follow_links ?? true),
        cover_asset: null,
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Category SEO could not be loaded.');
    }
  };

  const change = (key: keyof CategoryDraft, value: string | boolean | CloudAsset[]) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current };
      if (key === 'name' && typeof value === 'string') {
        next.name = value;
        if (!current.id) {
          next.slug = slugify(value);
          next.meta_title = value ? `${value} | Krishna Enterprises` : '';
          next.focus_keyword = value.toLowerCase();
          next.cover_image_alt = value;
        }
      } else if (key === 'cover_asset' && Array.isArray(value)) {
        next.cover_asset = value[0] || null;
        next.cover_image_url = value[0]?.secure_url || '';
      } else if (key === 'is_visible' || key === 'indexable' || key === 'follow_links') {
        next[key] = Boolean(value);
      } else if (typeof value === 'string') {
        (next[key] as string) = value;
      }
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !supabase) return;
    setSaving(true);
    setError('');
    try {
      const saved = await saveCategory({
        id: draft.id,
        name: draft.name,
        slug: draft.slug,
        description: draft.description,
        is_visible: draft.is_visible,
        cover_image_url: draft.cover_image_url || null,
        cover_image_alt: draft.cover_image_alt,
        cover_asset: draft.cover_asset,
      });
      await saveSeoForEntity('category_seo', {
        category_id: saved.id,
        meta_title: draft.meta_title || `${draft.name} | Krishna Enterprises`,
        meta_description: draft.meta_description || draft.description.slice(0, 160),
        slug: draft.slug,
        focus_keyword: draft.focus_keyword,
        image_alt_text: draft.cover_image_alt,
        canonical_url: draft.canonical_url || `${window.location.origin}/collections/${draft.slug}`,
        indexable: draft.indexable && draft.is_visible,
        follow_links: draft.follow_links,
      });
      setDraft(null);
      setNotice(`Category "${draft.name}" saved.`);
      await refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Category could not be saved.');
    } finally { setSaving(false); }
  };

  const remove = async (category: CmsCategory) => {
    if (!window.confirm(`Delete "${category.name}"? Products in this category will become unassigned.`)) return;
    try {
      await deleteCategory(category.id);
      setNotice(`Deleted ${category.name}.`);
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Category could not be deleted.');
    }
  };

  return (
    <section>
      <PageHeading kicker="CATALOGUE STRUCTURE" title="Categories" description="Control how products are grouped and which categories appear publicly.">
        <button type="button" className="admin-button" onClick={() => void edit()}><Plus size={15} /> Add category</button>
      </PageHeading>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      <div className="admin-toolbar admin-card">
        <label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories…" aria-label="Search categories" /></label>
      </div>
      {loading ? <div className="admin-card admin-empty">Loading categories…</div> : filtered.length === 0 ? (
        <div className="admin-card admin-empty"><strong>No categories found</strong><span>Add a category or adjust the search.</span></div>
      ) : <div className="admin-category-grid">{filtered.map((category) => (
        <article className="admin-card admin-category-card" key={category.id}>
          {category.cover_image_url ? <img src={category.cover_image_url} alt={category.cover_image_alt} width="480" height="250" loading="lazy" /> : <div className="admin-category-card__image-placeholder">No cover image</div>}
          <div className="admin-category-card__body">
            <div className="admin-category-card__top"><h2>{category.name}</h2><span className={`admin-status ${category.is_visible ? 'admin-status--published' : 'admin-status--draft'}`}>{category.is_visible ? 'Visible' : 'Hidden'}</span></div>
            <p>{category.description || 'No description added.'}</p>
            <small>/{category.slug}</small>
            <div className="admin-row-actions">
              <button type="button" aria-label={`Edit ${category.name}`} onClick={() => void edit(category)}><Pencil size={15} /> Edit</button>
              <button type="button" aria-label={`Delete ${category.name}`} onClick={() => void remove(category)}><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </article>
      ))}</div>}

      {draft && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}>
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="category-form-title">
          <div className="admin-modal__header"><div><p className="admin-kicker">CATEGORY DETAILS</p><h2 id="category-form-title">{draft.id ? 'Edit category' : 'Add category'}</h2></div><button type="button" className="admin-icon-button" aria-label="Close editor" onClick={() => setDraft(null)}>×</button></div>
          <form className="admin-form" onSubmit={(event) => void submit(event)}>
            <div className="admin-form-grid"><label>Category name<input required value={draft.name} onChange={(event) => change('name', event.target.value)} /></label><label>SEO slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={draft.slug} onChange={(event) => change('slug', event.target.value)} /></label></div>
            <label>Description<textarea value={draft.description} onChange={(event) => change('description', event.target.value)} /></label>
            <ImageUploader assets={draft.cover_asset ? [draft.cover_asset] : []} onChange={(assets) => change('cover_asset', assets)} label="Category cover image" />
            <label>Cover image alt text<input value={draft.cover_image_alt} onChange={(event) => change('cover_image_alt', event.target.value)} /></label>
            <div className="admin-form-grid"><label>SEO title<input maxLength={70} value={draft.meta_title} onChange={(event) => change('meta_title', event.target.value)} /></label><label>Focus keyword<input value={draft.focus_keyword} onChange={(event) => change('focus_keyword', event.target.value)} /></label></div>
            <label>Meta description<textarea maxLength={170} value={draft.meta_description} onChange={(event) => change('meta_description', event.target.value)} /></label>
            <label>Canonical URL<input type="url" value={draft.canonical_url} onChange={(event) => change('canonical_url', event.target.value)} /></label>
            <div className="admin-checkbox-group">
              <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.is_visible} onChange={(event) => change('is_visible', event.target.checked)} /> Visible on the public website</label>
              <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.indexable} onChange={(event) => change('indexable', event.target.checked)} /> Allow search engines to index</label>
              <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={draft.follow_links} onChange={(event) => change('follow_links', event.target.checked)} /> Allow search engines to follow links</label>
            </div>
            <div className="admin-modal__actions"><button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button><button type="submit" className="admin-button" disabled={saving}>{saving ? 'Saving…' : 'Save category'}</button></div>
          </form>
        </section>
      </div>}
    </section>
  );
}
