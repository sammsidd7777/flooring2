import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { productsData } from '../../data/productData';
import { createWhatsAppLink } from '../../config/businessContact';

interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_url: string | null;
  cover_image_alt: string;
}

interface PublicProduct {
  id: string | number;
  category_id: string | null;
  category: string;
  name: string;
  slug: string;
  description: string;
  images: string[];
  featured_image_url: string;
  status: string;
}

function slugify(value: string) {
  return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function normalizeProduct(product: Record<string, unknown>, categoryName = ''): PublicProduct {
  const rawImages = Array.isArray(product.images) ? product.images : [];
  const images = rawImages.map((item) => {
    if (typeof item === 'string') return item;
    if (typeof item === 'object' && item !== null && 'secure_url' in item) return String(item.secure_url);
    return '';
  }).filter(Boolean);
  const featured = typeof product.featured_image_url === 'string' ? product.featured_image_url : '';
  return {
    id: (product.id as string | number) || '',
    category_id: typeof product.category_id === 'string' ? product.category_id : null,
    category: categoryName || (typeof product.category === 'string' ? product.category : ''),
    name: String(product.name || ''),
    slug: String(product.slug || slugify(String(product.name || ''))),
    description: String(product.description || ''),
    images: featured ? [featured, ...images.filter((image) => image !== featured)] : images,
    featured_image_url: featured || images[0] || '',
    status: String(product.status || 'published'),
  };
}

export function CmsCollectionsLanding({ onClose }: { onClose: () => void }) {
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      setLoading(false);
      return;
    }
    let active = true;
    void import('../../lib/supabase').then(({ supabase }) => {
      if (!supabase) return;
      return Promise.all([
        supabase.from('categories').select('*').eq('is_visible', true).order('name'),
        supabase.from('products').select('*').eq('status', 'published').order('created_at', { ascending: false }),
      ]);
    }).then((results) => {
      if (!results) return;
      const [categoryResult, productResult] = results;
      if (categoryResult.error) throw new Error(categoryResult.error.message);
      if (productResult.error) throw new Error(productResult.error.message);
      if (!active) return;
      const visibleCategories = (categoryResult.data || []) as PublicCategory[];
      setCategories(visibleCategories);
      setProducts((productResult.data || []).map((product) => normalizeProduct(
        product as Record<string, unknown>,
        visibleCategories.find((category) => category.id === product.category_id)?.name || '',
      )));
    }).catch((loadError: unknown) => {
      if (active) {
        setError(loadError instanceof Error ? loadError.message : 'Published catalogue could not be loaded.');
        console.error('Published catalogue could not be loaded:', loadError);
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <main className="public-cms-catalog"><p className="eyebrow">KRISHNA ENTERPRISES</p><h1>Loading our collections</h1></main>;
  if (error) return <main className="public-cms-catalog"><p className="eyebrow">CATALOGUE</p><h1>Collections are temporarily unavailable</h1><p role="alert">{error}</p><button type="button" className="button button--light" onClick={onClose}>View existing collections</button></main>;
  if (products.length === 0) return <main className="public-cms-catalog"><p className="eyebrow">CATALOGUE</p><h1>No published products yet</h1><p>Our published catalogue will appear here when products are ready.</p><button type="button" className="button button--light" onClick={onClose}>View existing collections</button></main>;

  return (
    <main className="public-cms-catalog">
      <header className="public-cms-catalog__hero">
        <p className="eyebrow">CONSIDERED MATERIALS · THOUGHTFUL SPACES</p>
        <h1>Collections for<br /><em>the way you live.</em></h1>
        <p>Explore our current collection of carpets and flooring, selected for comfort, craft, and lasting use.</p>
      </header>
      <nav className="public-cms-category-nav" aria-label="Product categories">
        <span>Browse</span>
        {categories.map((category) => <Link key={category.id} to={`/collections/${category.slug}`}>{category.name}</Link>)}
      </nav>
      <div className="public-cms-product-grid">
        {products.map((product) => (
          <article className="public-cms-product-card" key={product.id}>
            <Link to={`/products/${product.slug}`} className="public-cms-product-card__image">
              {product.featured_image_url
                ? <img src={product.featured_image_url} alt={product.name} width="700" height="780" loading="lazy" decoding="async" />
                : <span><ImageIcon size={28} /></span>}
            </Link>
            <div className="public-cms-product-card__content">
              <p>{product.category || 'Krishna Enterprises collection'}</p>
              <h2><Link to={`/products/${product.slug}`}>{product.name}</Link></h2>
              <span>{product.description}</span>
              <Link className="public-cms-product-card__link" to={`/products/${product.slug}`}>Discover details <ArrowUpRight size={15} /></Link>
            </div>
          </article>
        ))}
      </div>
      <Link to="/contact" className="public-cms-catalog__cta">Need guidance? Speak with our team <ArrowUpRight size={15} /></Link>
      {categories.length === 0 && <p className="public-cms-catalog__notice">No public categories have been enabled yet.</p>}
    </main>
  );
}

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
          const { supabase } = await import('../../lib/supabase');
          if (!supabase) throw new Error('Supabase is not configured.');
          const result = await supabase.from('products').select('*').eq('slug', slug).eq('status', 'published').maybeSingle();
          if (result.error) throw new Error(result.error.message);
          if (result.data) {
            const categoryResult = result.data.category_id
              ? await supabase.from('categories').select('name').eq('id', result.data.category_id).maybeSingle()
              : { data: null, error: null };
            if (categoryResult.error) throw new Error(categoryResult.error.message);
            if (active) setProduct(normalizeProduct(result.data as Record<string, unknown>, categoryResult.data?.name || ''));
            return;
          }
        }

        const staticProduct = productsData.find((item) => slugify(item.name) === slug);
        if (staticProduct && active) {
          setProduct(normalizeProduct({
            ...staticProduct,
            slug,
            images: staticProduct.images,
            featured_image_url: staticProduct.images[0],
            status: 'published',
          }, staticProduct.category));
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Product could not be loaded.');
      } finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [slug]);

  if (loading) return <main className="public-cms-detail"><p>Loading product…</p></main>;
  if (error) return <main className="public-cms-detail"><p role="alert">{error}</p><Link to="/collections">Back to collections</Link></main>;
  if (!product) return <main className="public-cms-detail"><h1>Product not found</h1><Link to="/collections">Back to collections</Link></main>;

  const whatsappUrl = createWhatsAppLink(`Hello, I would like to enquire about ${product.name}. Please share more details.`);
  return (
    <main className="public-cms-detail">
      <Link className="public-cms-back" to="/collections"><ArrowLeft size={15} /> All collections</Link>
      <div className="public-cms-detail__grid">
        <div className="public-cms-detail__gallery">
          {product.images.map((image, index) => <img key={`${image}-${index}`} src={image} alt={index === 0 ? product.name : `${product.name}, image ${index + 1}`} width="820" height="900" loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />)}
        </div>
        <section className="public-cms-detail__copy">
          <p className="eyebrow">{product.category || 'KRISHNA ENTERPRISES'}</p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          {whatsappUrl && <a className="button button--light" href={whatsappUrl} target="_blank" rel="noopener noreferrer">Enquire about this product <ArrowUpRight size={15} /></a>}
        </section>
      </div>
    </main>
  );
}

export function CategoryDetailPage() {
  const { categorySlug = '' } = useParams();
  const [category, setCategory] = useState<PublicCategory | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
          const staticProducts = productsData.filter((item) => slugify(item.category) === categorySlug)
            .map((item) => normalizeProduct({ ...item, slug: slugify(item.name), images: item.images, featured_image_url: item.images[0] }, item.category));
          if (active) {
            setCategory({ id: categorySlug, name: staticProducts[0]?.category || categorySlug.replace(/-/g, ' '), slug: categorySlug, description: '', cover_image_url: null, cover_image_alt: '' });
            setProducts(staticProducts);
          }
          return;
        }
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) throw new Error('Supabase is not configured.');
        const categoryResult = await supabase.from('categories').select('*').eq('slug', categorySlug).eq('is_visible', true).maybeSingle();
        if (categoryResult.error) throw new Error(categoryResult.error.message);
        if (!categoryResult.data) return;
        const productResult = await supabase.from('products').select('*').eq('category_id', categoryResult.data.id).eq('status', 'published').order('created_at', { ascending: false });
        if (productResult.error) throw new Error(productResult.error.message);
        if (active) {
          setCategory(categoryResult.data as PublicCategory);
          setProducts((productResult.data || []).map((product) => normalizeProduct(product as Record<string, unknown>, categoryResult.data.name)));
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Category could not be loaded.');
          console.error('Public category could not be loaded:', loadError);
        }
      } finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [categorySlug]);

  if (loading) return <main className="public-cms-detail"><p>Loading category…</p></main>;
  if (error) return <main className="public-cms-detail"><p role="alert">{error}</p><Link to="/collections">Back to collections</Link></main>;
  if (!category) return <main className="public-cms-detail"><h1>Category not found</h1><Link to="/collections">Back to collections</Link></main>;

  return (
    <main className="public-cms-catalog">
      <Link className="public-cms-back" to="/collections"><ArrowLeft size={15} /> All collections</Link>
      <header className="public-cms-catalog__hero">
        <p className="eyebrow">KRISHNA ENTERPRISES · COLLECTION</p>
        <h1>{category.name}</h1>
        <p>{category.description}</p>
      </header>
      {products.length ? <div className="public-cms-product-grid">{products.map((product) => (
        <article className="public-cms-product-card" key={product.id}>
          <Link to={`/products/${product.slug}`} className="public-cms-product-card__image">
            {product.featured_image_url ? <img src={product.featured_image_url} alt={product.name} width="700" height="780" loading="lazy" decoding="async" /> : <span><ImageIcon size={28} /></span>}
          </Link>
          <div className="public-cms-product-card__content"><h2><Link to={`/products/${product.slug}`}>{product.name}</Link></h2><span>{product.description}</span><Link className="public-cms-product-card__link" to={`/products/${product.slug}`}>Discover details <ArrowUpRight size={15} /></Link></div>
        </article>
      ))}</div> : <p className="public-cms-catalog__notice">There are no published products in this category yet.</p>}
    </main>
  );
}
