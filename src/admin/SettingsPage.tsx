import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { PageHeading } from './AdminComponents';
import { loadSeoSettings, saveSeoSettings, type SeoSettingsRecord } from './seoRepository';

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

export function SettingsPage() {
  const [settings, setSettings] = useState<SeoSettingsRecord>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void loadSeoSettings().then((data) => {
      if (active && data) setSettings({ ...emptySettings, ...data });
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Settings could not be loaded.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = (key: keyof SeoSettingsRecord, value: string) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };
  const updateOrganization = (key: string, value: string) => {
    setSettings((current) => ({ ...current, organization: { ...current.organization, [key]: value } }));
  };
  const updateSocial = (key: string, value: string) => {
    setSettings((current) => ({ ...current, social_urls: { ...current.social_urls, [key]: value } }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (settings.google_analytics_id && !/^G-[A-Z0-9]+$/i.test(settings.google_analytics_id)) {
      setError('Google Analytics ID must use the G-XXXXXXXX format.');
      return;
    }
    if (settings.google_tag_manager_id && !/^GTM-[A-Z0-9]+$/i.test(settings.google_tag_manager_id)) {
      setError('Google Tag Manager ID must use the GTM-XXXXXXX format.');
      return;
    }
    if (settings.canonical_domain && !/^https:\/\/[^/]+$/i.test(settings.canonical_domain)) {
      setError('Canonical domain must be the HTTPS origin only, without a path.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveSeoSettings({
        ...settings,
      });
      setNotice('Website settings saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Settings could not be saved.');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="admin-loading">Loading settings…</div>;

  return (
    <section>
      <PageHeading kicker="SITE CONFIGURATION" title="Settings" description="Manage organization details, social links, and measurement IDs.">
        <button form="site-settings-form" type="submit" className="admin-button" disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save settings'}</button>
      </PageHeading>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      <form id="site-settings-form" className="admin-settings-grid" onSubmit={(event) => void submit(event)}>
        <section className="admin-card admin-settings-card">
          <p className="admin-kicker">BUSINESS INFORMATION</p><h2>Organization details</h2>
          <div className="admin-form">
            <label>Public website title<input value={settings.site_title} onChange={(event) => update('site_title', event.target.value)} /></label>
            <div className="admin-form-grid"><label>Business name<input value={settings.organization.name || ''} onChange={(event) => updateOrganization('name', event.target.value)} /></label><label>Phone<input type="tel" value={settings.organization.phone || ''} onChange={(event) => updateOrganization('phone', event.target.value)} /></label></div>
            <div className="admin-form-grid"><label>Email<input type="email" value={settings.organization.email || ''} onChange={(event) => updateOrganization('email', event.target.value)} /></label><label>Postal code<input value={settings.organization.postal_code || ''} onChange={(event) => updateOrganization('postal_code', event.target.value)} /></label></div>
            <label>Street address<input value={settings.organization.street_address || ''} onChange={(event) => updateOrganization('street_address', event.target.value)} /></label>
            <div className="admin-form-grid"><label>City<input value={settings.organization.city || ''} onChange={(event) => updateOrganization('city', event.target.value)} /></label><label>Region<input value={settings.organization.region || ''} onChange={(event) => updateOrganization('region', event.target.value)} /></label></div>
            <label>Country<input value={settings.organization.country || ''} onChange={(event) => updateOrganization('country', event.target.value)} /></label>
            <p className="admin-help-text">Structured business information uses only values entered here and existing published site details. Do not add unverified ratings or business claims.</p>
          </div>
        </section>

        <section className="admin-card admin-settings-card">
          <p className="admin-kicker">SOCIAL PROFILES</p><h2>Official social URLs</h2>
          <div className="admin-form">
            {['instagram', 'facebook', 'linkedin', 'youtube', 'pinterest'].map((network) => (
              <label key={network}>{network[0].toUpperCase() + network.slice(1)} URL<input type="url" value={settings.social_urls[network] || ''} onChange={(event) => updateSocial(network, event.target.value)} placeholder="https://" /></label>
            ))}
          </div>
        </section>

        <section className="admin-card admin-settings-card">
          <p className="admin-kicker">MEASUREMENT</p><h2>Google integrations</h2>
          <div className="admin-form">
            <label>Google Analytics 4 measurement ID<input value={settings.google_analytics_id} onChange={(event) => update('google_analytics_id', event.target.value)} placeholder="G-XXXXXXXXXX" /></label>
            <label>Google Tag Manager container ID<input value={settings.google_tag_manager_id} onChange={(event) => update('google_tag_manager_id', event.target.value)} placeholder="GTM-XXXXXXX" /></label>
            <label>Search Console HTML verification token<input value={settings.search_console_verification} onChange={(event) => update('search_console_verification', event.target.value)} /></label>
            <p className="admin-help-text">Only public measurement/verification IDs belong here. Analytics data is not shown in this CMS unless a real reporting integration is separately configured.</p>
          </div>
        </section>
      </form>
    </section>
  );
}
