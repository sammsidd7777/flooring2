import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router';
import {
  ChevronRight,
  Image,
  Images,
  Layers3,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Tags,
  X,
} from 'lucide-react';
import { useAdminAuth } from './AuthContext';
import { requireSupabase, supabaseConfigured } from '../lib/supabase';
import { NoIndexMetadata } from '../app/components/PublicSeo';

const navigation = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Layers3 },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/media', label: 'Media library', icon: Images },
  { to: '/admin/banners', label: 'Homepage banners', icon: Image },
  { to: '/admin/image-enhancer', label: 'Image enhancer', icon: Sparkles },
  { to: '/admin/seo', label: 'SEO management', icon: Search },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, loading, approved, error } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionError, setActionError] = useState('');
  const navigate = useNavigate();

  const signOut = async () => {
    setActionError('');
    try {
      const { error: signOutError } = await requireSupabase().auth.signOut();
      if (signOutError) throw new Error(signOutError.message);
      navigate('/admin/login');
    } catch (signOutError) {
      setActionError(signOutError instanceof Error ? signOutError.message : 'Could not sign out.');
    }
  };

  if (!supabaseConfigured) {
    return (
      <main className="admin-setup-screen">
        <NoIndexMetadata />
        <p className="admin-kicker">Krishna Enterprises · Admin</p>
        <h1>Connect your content workspace</h1>
        <p>Admin access is disabled until the Supabase URL and publishable key are configured.</p>
        <Link to="/admin/login" className="admin-button">Open sign-in setup</Link>
      </main>
    );
  }
  if (loading) return <main className="admin-loading">Verifying secure admin session…</main>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!approved) {
    return (
      <main className="admin-setup-screen">
        <p className="admin-kicker">Access control</p>
        <h1>This account is not approved</h1>
        <p>{error || 'Ask the project owner to approve this account in the Supabase admin_users table.'}</p>
        {actionError && <p className="admin-alert admin-alert--error" role="alert">{actionError}</p>}
        <button type="button" className="admin-button" onClick={() => void signOut()}>Sign out</button>
      </main>
    );
  }

  return (
    <div className="admin-shell">
      <NoIndexMetadata />
      {menuOpen && <button className="admin-backdrop" aria-label="Close admin menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`admin-sidebar${menuOpen ? ' is-open' : ''}`}>
        <Link to="/admin" className="admin-brand" onClick={() => setMenuOpen(false)}>
          <span className="admin-brand__mark">K</span>
          <span><strong>Krishna</strong><small>ENTERPRISES · CMS</small></span>
        </Link>
        <p className="admin-sidebar__label">WORKSPACE</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav__link${isActive ? ' is-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
              <span>{label}</span>
              <ChevronRight className="admin-nav__chevron" size={14} aria-hidden="true" />
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar__footer">
          <Link to="/" className="admin-public-link">View public website <ChevronRight size={14} /></Link>
          <button type="button" className="admin-signout" onClick={() => void signOut()}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        {actionError && <div className="admin-alert admin-alert--error" role="alert">{actionError}</div>}
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="admin-topbar__crumb">Administration <ChevronRight size={13} /> <span>Workspace</span></div>
          <div className="admin-user">
            <span className="admin-user__dot" />
            <span>{user.email}</span>
          </div>
        </header>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user } = useAdminAuth();
  const [counts, setCounts] = useState<{ products: number; categories: number; media: number; banners: number } | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    const client = requireSupabase();
    void Promise.all([
      client.from('products').select('*', { count: 'exact', head: true }),
      client.from('categories').select('*', { count: 'exact', head: true }),
      client.from('media').select('*', { count: 'exact', head: true }),
      client.from('banners').select('*', { count: 'exact', head: true }),
    ]).then((results) => {
      const failed = results.find((result) => result.error);
      if (failed?.error) throw new Error(failed.error.message);
      if (active) setCounts({
        products: results[0].count || 0,
        categories: results[1].count || 0,
        media: results[2].count || 0,
        banners: results[3].count || 0,
      });
    }).catch((error: unknown) => {
      if (active) setLoadError(error instanceof Error ? error.message : 'Could not load dashboard statistics.');
    });
    return () => { active = false; };
  }, []);

  const statistics = [
    { label: 'Products', value: counts?.products, icon: Layers3, to: '/admin/products' },
    { label: 'Categories', value: counts?.categories, icon: Tags, to: '/admin/categories' },
    { label: 'Media assets', value: counts?.media, icon: Images, to: '/admin/media' },
    { label: 'Homepage banners', value: counts?.banners, icon: Image, to: '/admin/banners' },
  ];

  return (
    <section>
      <div className="admin-page-heading">
        <div><p className="admin-kicker">YOUR WORKSPACE</p><h1>Good to see you</h1>
          <p>Manage Krishna Enterprises content and search presentation.</p></div>
        <span className="admin-heading-note">Signed in as {user?.email}</span>
      </div>
      {loadError && <p className="admin-alert admin-alert--error" role="alert">{loadError}</p>}
      <div className="admin-stat-grid">
        {statistics.map(({ label, value, icon: Icon, to }) => (
          <Link to={to} className="admin-stat-card" key={label}>
            <span className="admin-stat-card__icon"><Icon size={18} /></span>
            <span className="admin-stat-card__label">{label}</span>
            <strong>{value ?? '—'}</strong>
          </Link>
        ))}
      </div>
      <div className="admin-dashboard-grid">
        <section className="admin-card admin-dashboard-card">
          <p className="admin-kicker">CONTENT</p><h2>Manage your catalogue</h2>
          <p>Products and categories saved here are available to the public site when Supabase is configured.</p>
          <Link className="admin-text-link" to="/admin/products">Open product manager <ChevronRight size={15} /></Link>
        </section>
        <section className="admin-card admin-dashboard-card">
          <p className="admin-kicker">DISCOVERY</p><h2>Build your search presence</h2>
          <p>Set page titles, descriptions, canonical URLs, sharing images, and indexing preferences.</p>
          <Link className="admin-text-link" to="/admin/seo">Open SEO management <ChevronRight size={15} /></Link>
        </section>
      </div>
    </section>
  );
}
