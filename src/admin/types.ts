export type ProductStatus = 'draft' | 'published';

export interface CloudAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  original_filename: string;
}

export interface CmsProduct {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  status: ProductStatus;
  images: CloudAsset[];
  featured_image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CmsCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_visible: boolean;
  cover_image_url: string | null;
  cover_image_alt: string;
  created_at: string;
  updated_at: string;
}

export interface CmsMedia extends CloudAsset {
  id: string;
  title: string;
  alt_text: string;
  caption: string;
  created_at: string;
  category_id: string | null;
  product_id: string | null;
  banner_id: string | null;
}

export interface CmsBanner {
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
  created_at: string;
  updated_at: string;
}

export interface SeoFields {
  meta_title: string;
  meta_description: string;
  focus_keyword: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  indexable: boolean;
  follow_links: boolean;
}
