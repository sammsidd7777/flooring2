import { requireSupabase } from '../lib/supabase';

export interface PageSeoRecord {
  path: string;
  meta_title: string;
  meta_description: string;
  focus_keyword: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  indexable: boolean;
  follow_links: boolean;
  updated_at?: string;
}

export interface SeoSettingsRecord {
  id: number;
  site_title: string;
  meta_description: string;
  canonical_domain: string;
  default_keywords: string[];
  default_og_image_url: string;
  favicon_url: string;
  robots_directives: string;
  organization: Record<string, string>;
  social_urls: Record<string, string>;
  google_analytics_id: string;
  google_tag_manager_id: string;
  search_console_verification: string;
}

export interface KeywordTarget {
  id: string;
  primary_keyword: string;
  secondary_keywords: string[];
  location_keywords: string[];
  target_path: string;
  notes: string;
}

export async function loadPageSeo() {
  const { data, error } = await requireSupabase().from('page_seo').select('*').order('path');
  if (error) throw new Error(error.message);
  return (data || []) as PageSeoRecord[];
}

export async function savePageSeo(input: PageSeoRecord) {
  const { error } = await requireSupabase().from('page_seo').upsert({ ...input, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export async function loadSeoSettings() {
  const { data, error } = await requireSupabase().from('seo_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw new Error(error.message);
  return data as SeoSettingsRecord | null;
}

export async function saveSeoSettings(input: SeoSettingsRecord) {
  const { error } = await requireSupabase().from('seo_settings').upsert({ ...input, id: 1, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export async function loadKeywordTargets() {
  const { data, error } = await requireSupabase().from('keyword_targets').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as KeywordTarget[];
}

export async function saveKeywordTarget(input: Omit<KeywordTarget, 'id'> & { id?: string }) {
  const { error } = await requireSupabase().from('keyword_targets').upsert(input);
  if (error) throw new Error(error.message);
}

export async function deleteKeywordTarget(id: string) {
  const { error } = await requireSupabase().from('keyword_targets').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function loadSeoForEntity(table: 'product_seo' | 'category_seo', idColumn: 'product_id' | 'category_id', id: string) {
  const { data, error } = await requireSupabase().from(table).select('*').eq(idColumn, id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Record<string, unknown> | null;
}

export async function saveSeoForEntity(table: 'product_seo' | 'category_seo', input: Record<string, unknown>) {
  const { error } = await requireSupabase().from(table).upsert({ ...input, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
