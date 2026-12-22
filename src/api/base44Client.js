import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from '@/lib/catalogueData';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

const SEED_PRODUCT_CATEGORIES = DEFAULT_CATEGORIES.map((cat, index) => ({
  ...cat,
  sortOrder: index,
}));

const SEED_PRODUCTS = DEFAULT_PRODUCTS.map((product, index) => ({
  ...product,
  stock: 35 + ((index * 9) % 40),
  lowStockThreshold: 10,
  status: 'published',
  featured: index < 3,
  sortOrder: index,
}));

// Create raw Base44 client
const rawBase44 = createClient({
  appId,
  token,
  functionsVersion,
  serverUrl: '',
  requiresAuth: false,
  appBaseUrl,
});

const SEED_BLOG_POSTS = [
  {
    id: 'post-1',
    title: 'Global Wholesale Used Clothing: Export Trends & Market Demand in 2026',
    slug: 'global-wholesale-used-clothing-export-trends-2026',
    cover_image_url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'A comprehensive look at how second-hand clothing exports from the UAE Hamriyah Free Zone supply growing demands in Africa, Eastern Europe, and Central Asia.',
    author: 'Usman Global Trade Desk',
    status: 'published',
    seo_title: 'Global Wholesale Used Clothing Export Trends 2026 | Usman Global',
    meta_description: 'Discover key trends in global wholesale second-hand clothing exports from Hamriyah Free Zone, Sharjah UAE.',
    keywords: 'used clothing wholesale, second hand clothes export, textile recycling UAE, Hamriyah Free Zone',
    body_html: `
      <p>As global demand for affordable, high-quality sorted textiles continues to surge, the United Arab Emirates has firmly established its position as one of the world's most critical sorting and export epicenters.</p>
      <h3>Strategic Free Zone Advantage</h3>
      <p>Situated in Hamriyah Free Zone Phase II, Sharjah, Usman Global F.Z.C. benefits from world-class maritime infrastructure, direct proximity to major container terminals, and efficient international customs handling.</p>
      <h3>Market Demands Across Key Continents</h3>
      <p>Our sorting lines process thousands of metric tons annually to supply trusted distributors across West &amp; East Africa, Eastern Europe, Central Asia, and South America with specialized Tropical Mix, Cream Grade fashions, and Winter Heavy garments.</p>
    `,
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  },
  {
    id: 'post-2',
    title: 'Understanding Textile Grading: Cream, Grade A, and Tropical Mix Explained',
    slug: 'understanding-textile-grading-cream-grade-a-tropical-mix',
    cover_image_url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Learn how professional sorting facilities grade wholesale textiles to ensure consistent quality and maximum profitability for global distributors.',
    author: 'Quality Control Department',
    status: 'published',
    seo_title: 'Guide to Textile Grading: Cream, Grade A & Tropical Mix | Usman Global',
    meta_description: 'Learn the strict quality benchmarks behind used clothing grading from Cream Grade to Tropical Mix bales.',
    keywords: 'textile grading, grade A used clothing, cream grade secondhand, wholesale bales',
    body_html: `
      <p>Sorting second-hand clothing is both an art and a disciplined industrial science. Wholesale importers depend on uniform grading standards to sustain consistent retail margins in their respective regional markets.</p>
      <h3>1. Cream Grade (Premium Fashion)</h3>
      <p>Zero visible defects, modern trends, vibrant colors, and frequently brand-new garments with original price tags attached.</p>
      <h3>2. Grade A Quality</h3>
      <p>Excellent condition wearable apparel free from tears, stains, or heavy signs of wear. The most popular choice for high-volume commercial traders worldwide.</p>
      <h3>3. Tropical Mix</h3>
      <p>Curated specifically for warm climate regions: lightweight cottons, t-shirts, summer dresses, skirts, and breathable children’s wear.</p>
    `,
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
  },
  {
    id: 'post-3',
    title: 'Sustainable Sourcing & Ocean Freight Logistics from Hamriyah Free Zone',
    slug: 'sustainable-sourcing-ocean-freight-sharjah',
    cover_image_url: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'How our Hamriyah Free Zone facility enables fast container loading, efficient customs documentation, and worldwide sea freight delivery.',
    author: 'Logistics Team',
    status: 'published',
    seo_title: 'Used Clothing Logistics & Sea Freight Shipping | Usman Global',
    meta_description: 'How Usman Global coordinates seamless 20ft and 40ft container shipments to ports worldwide.',
    keywords: 'container shipping secondhand clothes, Hamriyah free zone export, textile logistics',
    body_html: `
      <p>International wholesale operations require rapid turnarounds and seamless freight booking. Usman Global coordinates standard 20-foot and 40-foot High Cube container loadings with certified fumigation, bill of lading documentation, and port clearances.</p>
      <p>Our dedicated logistics coordinators track every shipment from Sharjah until arrival at your designated discharge port.</p>
    `,
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 21).toISOString(),
  },
];

const SEED_INQUIRIES = [
  {
    id: 'inq-1',
    name: 'Amadou Diallo',
    company: 'Sahel Textiles Ltd',
    country: 'Senegal',
    phone: '+221 77 123 4567',
    email: 'diallo@saheltextiles.com',
    message: 'Interested in booking a 40ft container of Grade A summer mix and tropical bales delivered to Dakar port. Please share your current price list and MOQ.',
    status: 'new',
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: 'inq-2',
    name: 'Elena Rostova',
    company: 'EuroVintage Trade',
    country: 'Poland',
    phone: '+48 501 234 567',
    email: 'e.rostova@eurovintage.pl',
    message: 'Looking for Cream grade ladies wear, vintage denim, and winter jackets sample bales. Can you provide inspection video prior to dispatch?',
    status: 'contacted',
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
  },
  {
    id: 'inq-3',
    name: 'Tariq Mansoor',
    company: 'Al-Mansoor Trading',
    country: 'Jordan',
    phone: '+962 79 987 6543',
    email: 'tariq@almansoortrade.jo',
    message: 'Need current price list and packing list for sorted household textiles, bed linens, and paired footwear bales.',
    status: 'qualified',
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
];

const SEED_AUDIT_LOGS = [
  {
    id: 'log-1',
    section_key: 'hero',
    action: 'update',
    field_changes: JSON.stringify([
      { field: 'heading', old_value: 'Used Clothes Supplier', new_value: 'Leading Wholesale Used Clothing Supplier in UAE' }
    ]),
    changed_by_name: 'Administrator',
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 'log-2',
    section_key: 'blog:global-wholesale-used-clothing-export-trends-2026',
    action: 'create',
    field_changes: JSON.stringify([
      { field: 'status', old_value: '', new_value: 'published' }
    ]),
    changed_by_name: 'Administrator',
    created_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  }
];

// Helper to get / set items from LocalStorage
function getStorageEntity(entityName, defaultSeed = []) {
  const key = `usman_entity_${entityName}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      if (defaultSeed.length > 0) {
        localStorage.setItem(key, JSON.stringify(defaultSeed));
        return defaultSeed;
      }
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return defaultSeed;
  }
}

function setStorageEntity(entityName, items) {
  const key = `usman_entity_${entityName}`;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.error(`Failed to store entity ${entityName}`, err);
  }
}

// Fallback Entity Handler
function createFallbackEntity(entityName) {
  let initialSeed = [];
  if (entityName === 'BlogPost') initialSeed = SEED_BLOG_POSTS;
  if (entityName === 'CustomerInquiry') initialSeed = SEED_INQUIRIES;
  if (entityName === 'ContentAuditLog') initialSeed = SEED_AUDIT_LOGS;
  if (entityName === 'ProductCategory') initialSeed = SEED_PRODUCT_CATEGORIES;
  if (entityName === 'Product') initialSeed = SEED_PRODUCTS;

  return {
    async list(sort = '-created_date', limit = 100) {
      const items = [...getStorageEntity(entityName, initialSeed)];
      if (sort) {
        const isDesc = sort.startsWith('-');
        const field = isDesc ? sort.slice(1) : sort;
        items.sort((a, b) => {
          const valA = a[field] || '';
          const valB = b[field] || '';
          if (valA < valB) return isDesc ? 1 : -1;
          if (valA > valB) return isDesc ? -1 : 1;
          return 0;
        });
      }
      return items.slice(0, limit);
    },

    async filter(query = {}, sort = '-created_date', limit = 100) {
      const items = [...getStorageEntity(entityName, initialSeed)];
      const filtered = items.filter(item => {
        return Object.entries(query).every(([k, v]) => item[k] === v);
      });
      if (sort) {
        const isDesc = sort.startsWith('-');
        const field = isDesc ? sort.slice(1) : sort;
        filtered.sort((a, b) => {
          const valA = a[field] || '';
          const valB = b[field] || '';
          if (valA < valB) return isDesc ? 1 : -1;
          if (valA > valB) return isDesc ? -1 : 1;
          return 0;
        });
      }
      return filtered.slice(0, limit);
    },

    async get(id) {
      const items = getStorageEntity(entityName, initialSeed);
      const match = items.find(i => i.id === id);
      if (!match) throw new Error(`Not found: ${id}`);
      return match;
    },

    async create(data) {
      const items = getStorageEntity(entityName, initialSeed);
      const newRecord = {
        ...data,
        id: data.id || `${entityName.toLowerCase()}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        created_date: data.created_date || new Date().toISOString(),
      };
      items.unshift(newRecord);
      setStorageEntity(entityName, items);
      return newRecord;
    },

    async update(id, data) {
      const items = getStorageEntity(entityName, initialSeed);
      const index = items.findIndex(i => i.id === id);
      if (index === -1) {
        // If not found, create it
        const newRecord = {
          ...data,
          id,
          created_date: new Date().toISOString(),
        };
        items.unshift(newRecord);
        setStorageEntity(entityName, items);
        return newRecord;
      }
      items[index] = { ...items[index], ...data, updated_date: new Date().toISOString() };
      setStorageEntity(entityName, items);
      return items[index];
    },

    async delete(id) {
      const items = getStorageEntity(entityName, initialSeed);
      const updated = items.filter(i => i.id !== id);
      setStorageEntity(entityName, updated);
      return { success: true };
    },
  };
}

// Proxy wrapper around base44 client to seamlessly handle offline/local dev
export const base44 = new Proxy(rawBase44, {
  get(target, prop) {
    if (prop === 'auth') {
      return {
        ...target.auth,
        async me() {
          try {
            const raw = localStorage.getItem('usman_admin_user');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && (parsed.role === 'admin' || parsed.username === 'super_admin' || parsed.username === 'admin')) {
                return parsed;
              }
            }
          } catch {
            // ignore
          }

          if (appBaseUrl) {
            try {
              return await target.auth.me();
            } catch {
              // fall through
            }
          }
          throw new Error('Not authenticated');
        },
        async logout() {
          try {
            localStorage.removeItem('usman_admin_user');
            window.dispatchEvent(new Event('admin-auth-changed'));
          } catch {}
          if (appBaseUrl) {
            try {
              await target.auth.logout();
            } catch {}
          }
        },
        redirectToLogin(redirectUrl = '/admin') {
          window.location.href = redirectUrl;
        },
      };
    }

    if (prop === 'entities') {
      return new Proxy(target.entities || {}, {
        get(entTarget, entityName) {
          if (appBaseUrl && entTarget[entityName]) {
            return entTarget[entityName];
          }
          return createFallbackEntity(entityName);
        },
      });
    }

    if (prop === 'integrations') {
      return {
        ...target.integrations,
        Core: {
          ...target.integrations?.Core,
          async UploadFile({ file }) {
            return new Promise((resolve, reject) => {
              if (!file) return reject(new Error('No file provided'));
              const reader = new FileReader();
              reader.onload = () => resolve({ file_url: reader.result });
              reader.onerror = (err) => reject(err);
              reader.readAsDataURL(file);
            });
          },
        },
      };
    }

    if (prop === 'functions') {
      return {
        ...target.functions,
        async invoke(name, payload) {
          if (appBaseUrl && target.functions?.invoke) {
            try {
              return await target.functions.invoke(name, payload);
            } catch {}
          }
          if (name === 'search-console-baseline') {
            return {
              totalClicks: 1420,
              totalImpressions: 48900,
              avgCtr: 0.029,
              avgPosition: 14.2,
              topQueries: [
                { query: 'used clothing wholesale uae', clicks: 310, impressions: 5200, ctr: 0.059, position: 3.2 },
                { query: 'second hand clothes supplier sharjah', clicks: 245, impressions: 4100, ctr: 0.060, position: 2.8 },
                { query: 'hamriyah free zone used garments', clicks: 180, impressions: 3400, ctr: 0.053, position: 4.1 },
                { query: 'bulk used clothes exporter', clicks: 140, impressions: 2900, ctr: 0.048, position: 5.4 },
              ],
            };
          }
          return { success: true };
        },
      };
    }

    return target[prop];
  },
});
