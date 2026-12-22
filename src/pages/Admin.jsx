import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  FileText,
  Type,
  History,
  ExternalLink,
  BarChart3,
  MessageSquare,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  Package,
} from 'lucide-react';
import SeoTab from '@/components/admin/SeoTab';
import BlogPostsTab from '@/components/admin/BlogPostsTab';
import PageContentTab from '@/components/admin/PageContentTab';
import AuditLogTab from '@/components/admin/AuditLogTab';
import SearchPerformanceTab from '@/components/admin/SearchPerformanceTab';
import InquiriesTab from '@/components/admin/InquiriesTab';
import ProductsTab from '@/components/admin/ProductsTab';
import { base44 } from '@/api/base44Client';
import { AUTH_STORAGE_KEY } from '@/components/admin/AdminLogin';

const TABS = [
  { id: 'inquiries', label: 'Wholesale Inquiries', icon: MessageSquare },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'blog', label: 'Blog Posts', icon: FileText },
  { id: 'content', label: 'Page Content', icon: Type },
  { id: 'seo', label: 'On-Page SEO', icon: Search },
  { id: 'performance', label: 'SEO Performance', icon: BarChart3 },
  { id: 'audit', label: 'Audit Trail', icon: History },
];

export default function Admin() {
  const [activeTab, setActiveTab] = useState('inquiries');
  const [currentUser, setCurrentUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    base44.auth
      .me()
      .then(setCurrentUser)
      .catch(() => {
        try {
          const raw = localStorage.getItem(AUTH_STORAGE_KEY);
          if (raw) setCurrentUser(JSON.parse(raw));
        } catch {}
      });
  }, []);

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out from the Admin Panel?')) {
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        window.dispatchEvent(new Event('admin-auth-changed'));
        await base44.auth.logout();
      } catch {
        // ignore
      }
      navigate('/admin');
      window.location.reload();
    }
  };

  const isAdmin = currentUser?.role === 'admin' || currentUser?.username === 'super_admin' || currentUser?.username === 'admin';
  const visibleTabs = TABS.filter((tab) => !tab.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900">
      {/* Top Navbar */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold font-playfair tracking-tight text-white">
                  Usman Global F.Z.C.
                </span>
                <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-medium">
                  Admin Panel
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Content, SEO &amp; Wholesale Leads Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">User:</span>
              <span className="text-white font-mono font-medium">
                {currentUser?.username || 'super_admin'}
              </span>
            </div>

            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Site</span>
            </Link>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 rounded-xl transition-all cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 mb-8 bg-white rounded-2xl p-1.5 border border-slate-200/80 shadow-xs overflow-x-auto">
          {visibleTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                activeTab === id
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="transition-all">
          {activeTab === 'inquiries' && <InquiriesTab />}
          {activeTab === 'products' && <ProductsTab isAdmin={isAdmin} />}
          {activeTab === 'blog' && <BlogPostsTab isAdmin={isAdmin} />}
          {activeTab === 'content' && <PageContentTab />}
          {activeTab === 'seo' && <SeoTab />}
          {activeTab === 'performance' && <SearchPerformanceTab isAdmin={isAdmin} />}
          {activeTab === 'audit' && <AuditLogTab />}
        </div>
      </main>
    </div>
  );
}
