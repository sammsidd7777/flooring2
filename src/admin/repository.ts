import { requireSupabase } from '../lib/supabase';
import type { CloudAsset, CmsBanner, CmsCategory, CmsMedia, CmsProduct } from './types';

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listProducts() {
  const { data, error } = await requireSupabase().from('products').select('*').order('updated_at', { ascending: false });
  throwOnError(error);
  return (data || []) as CmsProduct[];
}

export async function saveProduct(input: Omit<CmsProduct, 'created_at' | 'updated_at'>) {
  const client = requireSupabase();
  const payload = {
    ...(input.id ? { id: input.id } : {}),
    category_id: input.category_id,
    name: input.name.trim(),
    slug: input.slug.trim(),
    description: input.description.trim(),
    status: input.status,
    images: input.images,
    featured_image_url: input.featured_image_url,
  };
  const { data, error } = await client.from('products').upsert(payload).select().single();
  throwOnError(error);
  const product = data as CmsProduct;
  const { error: unlinkError } = await client.from('media').update({ product_id: null }).eq('product_id', product.id);
  throwOnError(unlinkError);
  await saveMediaAssets(input.images, { product_id: product.id });
  return product;
}

export async function deleteProduct(id: string) {
  const { error } = await requireSupabase().from('products').delete().eq('id', id);
  throwOnError(error);
}

export async function listCategories() {
  const { data, error } = await requireSupabase().from('categories').select('*').order('name');
  throwOnError(error);
  return (data || []) as CmsCategory[];
}

export async function saveCategory(input: Omit<CmsCategory, 'created_at' | 'updated_at'> & { cover_asset?: CloudAsset | null }) {
  const client = requireSupabase();
  const { cover_asset: coverAsset, ...categoryInput } = input;
  const payload = {
    ...(categoryInput.id ? { id: categoryInput.id } : {}),
    name: categoryInput.name.trim(),
    slug: categoryInput.slug.trim(),
    description: categoryInput.description.trim(),
    is_visible: categoryInput.is_visible,
    cover_image_url: coverAsset?.secure_url || categoryInput.cover_image_url,
    cover_image_alt: categoryInput.cover_image_alt.trim(),
  };
  const { data, error } = await client.from('categories').upsert(payload).select().single();
  throwOnError(error);
  const category = data as CmsCategory;
  if (coverAsset) {
    const { error: unlinkError } = await client.from('media').update({ category_id: null }).eq('category_id', category.id);
    throwOnError(unlinkError);
  }
  if (coverAsset) {
    await saveMediaAssets([coverAsset], { category_id: category.id, alt_text: category.cover_image_alt });
  }
  return category;
}

export async function deleteCategory(id: string) {
  const { error } = await requireSupabase().from('categories').delete().eq('id', id);
  throwOnError(error);
}

export async function listMedia() {
  const { data, error } = await requireSupabase().from('media').select('*').order('created_at', { ascending: false });
  throwOnError(error);
  return (data || []) as CmsMedia[];
}

export async function saveMediaAssets(
  assets: CloudAsset[],
  relation: { product_id?: string; category_id?: string; banner_id?: string; alt_text?: string } = {},
) {
  if (!assets.length) return;
  const client = requireSupabase();
  const rows = assets.map((asset) => ({
    ...asset,
    ...relation,
    title: asset.original_filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
    alt_text: relation.alt_text || '',
  }));
  const { error } = await client.from('media').upsert(rows, { onConflict: 'public_id', ignoreDuplicates: true });
  throwOnError(error);
  const relationFields = Object.fromEntries(
    Object.entries(relation).filter(([key]) => key !== 'alt_text'),
  );
  if (!Object.keys(relationFields).length && relation.alt_text === undefined) return;
  for (const asset of assets) {
    const { error: relationError } = await client.from('media')
      .update({ ...relationFields, ...(relation.alt_text === undefined ? {} : { alt_text: relation.alt_text }) })
      .eq('public_id', asset.public_id);
    throwOnError(relationError);
  }
}

export async function updateMedia(id: string, input: Pick<CmsMedia, 'title' | 'alt_text' | 'caption'>) {
  const { error } = await requireSupabase().from('media').update(input).eq('id', id);
  throwOnError(error);
}

export async function replaceMediaAsset(id: string, asset: CloudAsset) {
  const { error } = await requireSupabase().from('media').update(asset).eq('id', id);
  throwOnError(error);
}

export async function deleteMedia(media: CmsMedia) {
  const client = requireSupabase();
  const references = await Promise.all([
    client.from('products').select('images,featured_image_url'),
    client.from('categories').select('cover_image_url'),
    client.from('banners').select('image_public_id,image_url'),
    client.from('page_seo').select('og_image_url'),
    client.from('product_seo').select('og_image_url'),
    client.from('category_seo').select('og_image_url'),
    client.from('seo_settings').select('default_og_image_url,favicon_url'),
  ]);
  for (const result of references) throwOnError(result.error);

  const hasPublicId = (value: unknown) => typeof value === 'string' && value.includes(media.public_id);
  const products = references[0].data || [];
  const isReferencedByProduct = products.some((product) => (
    hasPublicId(product.featured_image_url)
    || (Array.isArray(product.images) && product.images.some((image) => (
      typeof image === 'string' ? hasPublicId(image) : hasPublicId(image?.public_id) || hasPublicId(image?.secure_url)
    )))
  ));
  const isReferencedElsewhere = references.slice(1).some((result) => (
    (result.data || []).some((record) => Object.values(record).some(hasPublicId))
  ));
  if (isReferencedByProduct || isReferencedElsewhere) {
    throw new Error('This image is still referenced by a product, category, banner, or SEO image. Remove those references before deleting it.');
  }

  await deleteCloudinaryAsset(media.public_id);
  const { error } = await client.from('media').delete().eq('id', media.id);
  throwOnError(error);
}

export async function deleteCloudinaryAsset(publicId: string) {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  throwOnError(sessionError);
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error('Your admin session has expired. Sign in again to delete media.');

  const { error: functionError } = await client.functions.invoke('cloudinary-delete', {
    body: { publicId },
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  throwOnError(functionError);
}

export async function suggestMediaAltText(imageUrl: string, context: string) {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  throwOnError(sessionError);
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error('Your admin session has expired. Sign in again to request an alt-text suggestion.');

  const { data, error } = await client.functions.invoke('image-alt-suggestion', {
    body: { imageUrl, context },
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  throwOnError(error);
  if (typeof data?.altText !== 'string' || !data.altText.trim()) {
    throw new Error('The image-description provider returned no alt-text suggestion.');
  }
  return data.altText.trim();
}

export async function listBanners() {
  const { data, error } = await requireSupabase().from('banners').select('*').order('display_order');
  throwOnError(error);
  return (data || []) as CmsBanner[];
}

export async function saveBanner(input: Omit<CmsBanner, 'created_at' | 'updated_at'> & { asset?: CloudAsset | null }) {
  const client = requireSupabase();
  const { asset, ...bannerInput } = input;
  const payload = {
    ...(bannerInput.id ? { id: bannerInput.id } : {}),
    title: bannerInput.title.trim(),
    subtitle: bannerInput.subtitle.trim(),
    image_url: asset?.secure_url || bannerInput.image_url,
    image_alt: bannerInput.image_alt.trim(),
    image_public_id: asset?.public_id || bannerInput.image_public_id,
    cta_text: bannerInput.cta_text.trim(),
    destination_url: bannerInput.destination_url.trim(),
    is_enabled: bannerInput.is_enabled,
    display_order: bannerInput.display_order,
  };
  const { data, error } = await client.from('banners').upsert(payload).select().single();
  throwOnError(error);
  const banner = data as CmsBanner;
  if (asset) {
    const { error: unlinkError } = await client.from('media').update({ banner_id: null }).eq('banner_id', banner.id);
    throwOnError(unlinkError);
  }
  if (asset) await saveMediaAssets([asset], { banner_id: banner.id, alt_text: banner.image_alt });
  return banner;
}

export async function deleteBanner(id: string) {
  const { error } = await requireSupabase().from('banners').delete().eq('id', id);
  throwOnError(error);
}
