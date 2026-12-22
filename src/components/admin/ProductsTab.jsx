import { useEffect, useMemo, useState } from 'react';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Search,
  RefreshCw,
  Layers,
  Video,
  Images,
  Eye,
  EyeOff,
  Filter,
  X,
  History,
} from 'lucide-react';
import { loadCatalogue, deleteProduct, getStockState } from '@/lib/catalogueApi';
import ProductEditor from '@/components/admin/ProductEditor';
import ProductStockModal from '@/components/admin/ProductStockModal';
import CategoriesModal from '@/components/admin/CategoriesModal';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = {
  search: '',
  category: 'all',
  grade: 'all',
  origin: 'all',
  stock: 'all',
  status: 'all',
  media: 'all',
};

const STOCK_BADGES = {
  in: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  low: 'bg-amber-50 text-amber-700 border-amber-200',
  out: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ProductsTab({ isAdmin = false }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [editing, setEditing] = useState(null);
  const [stockProduct, setStockProduct] = useState(null);
  const [showCategories, setShowCategories] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadCatalogue({ includeDrafts: true });
      setProducts(data.products);
      setCategories(data.categories);
    } catch (err) {
      console.error('Failed to load products', err);
      setError('Could not load products. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters, sortBy]);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[cat.id] = cat;
    });
    return map;
  }, [categories]);

  const gradeOptions = useMemo(() => {
    return [...new Set(products.map((p) => p.grade).filter(Boolean))].sort();
  }, [products]);

  const originOptions = useMemo(() => {
    return [...new Set(products.map((p) => p.origin).filter(Boolean))].sort();
  }, [products]);

  const counts = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    return {
      total: products.length,
      published: products.filter((p) => p.status !== 'draft').length,
      totalStock,
      low: products.filter((p) => getStockState(p) === 'low').length,
      out: products.filter((p) => getStockState(p) === 'out').length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = filters.search.toLowerCase().trim();

    const filtered = products.filter((prod) => {
      const categoryLabel = categoryMap[prod.categoryId]?.label || '';
      const matchesSearch =
        !q ||
        [prod.title, prod.grade, prod.origin, prod.location, prod.description, prod.slug, categoryLabel]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));

      const matchesCategory = filters.category === 'all' || prod.categoryId === filters.category;
      const matchesGrade = filters.grade === 'all' || prod.grade === filters.grade;
      const matchesOrigin = filters.origin === 'all' || prod.origin === filters.origin;

      const stockState = getStockState(prod);
      const matchesStock = filters.stock === 'all' || stockState === filters.stock;
      const matchesStatus =
        filters.status === 'all' || (filters.status === 'published' ? prod.status !== 'draft' : prod.status === 'draft');

      const hasVideo = !!prod.videoUrl;
      const hasImages = prod.images.length > 0;
      const matchesMedia =
        filters.media === 'all' ||
        (filters.media === 'video' && hasVideo) ||
        (filters.media === 'images' && hasImages) ||
        (filters.media === 'both' && hasVideo && hasImages) ||
        (filters.media === 'none' && !hasVideo && !hasImages);

      return matchesCategory && matchesGrade && matchesOrigin && matchesStock && matchesStatus && matchesMedia && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title-az') return String(a.title).localeCompare(String(b.title));
      if (sortBy === 'stock-high') return Number(b.stock || 0) - Number(a.stock || 0);
      if (sortBy === 'stock-low') return Number(a.stock || 0) - Number(b.stock || 0);
      if (sortBy === 'category') {
        return String(categoryMap[a.categoryId]?.label || '').localeCompare(String(categoryMap[b.categoryId]?.label || ''));
      }
      // newest / default: newest created first, seeded items keep their order
      const dateA = a.created_date ? new Date(a.created_date).getTime() : 0;
      const dateB = b.created_date ? new Date(b.created_date).getTime() : 0;
      return dateB - dateA;
    });
  }, [products, categoryMap, filters, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const activeFilterCount = Object.values(filters).filter((value) => value && value !== 'all').length;

  const updateFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSortBy('newest');
  };

  const handleDelete = async (product) => {
    if (!isAdmin) return;
    if (!confirm(`Delete "${product.title}"? This cannot be undone.`)) return;
    try {
      await deleteProduct(product);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      console.error('Failed to delete product', err);
      alert('Could not delete this product. Please try again.');
    }
  };

  const handleStockUpdated = (updated) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setStockProduct(updated);
  };

  if (editing !== null) {
    return (
      <ProductEditor
        product={editing === 'new' ? null : editing}
        categories={categories}
        onBack={() => {
          setEditing(null);
          loadData();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Products Management</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your catalogue products, design photos, videos, categories and stock.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCategories(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-border text-foreground text-sm font-medium rounded-xl hover:bg-muted transition-all"
          >
            <Layers className="w-4 h-4" /> Manage Categories
          </button>
          <button
            onClick={() => setEditing('new')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Products</div>
          <div className="text-2xl font-bold font-playfair text-foreground">{counts.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-[11px] font-medium text-emerald-600 uppercase tracking-wider mb-1">Published</div>
          <div className="text-2xl font-bold font-playfair text-emerald-600">{counts.published}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-[11px] font-medium text-blue-600 uppercase tracking-wider mb-1">Total Stock</div>
          <div className="text-2xl font-bold font-playfair text-blue-600">{counts.totalStock}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-[11px] font-medium text-amber-600 uppercase tracking-wider mb-1">Low Stock</div>
          <div className="text-2xl font-bold font-playfair text-amber-600">{counts.low}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-[11px] font-medium text-rose-600 uppercase tracking-wider mb-1">Out of Stock</div>
          <div className="text-2xl font-bold font-playfair text-rose-600">{counts.out}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-border p-4 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by product title, grade, origin, description..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full pl-10 pr-9 py-2 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            {filters.search && (
              <button
                onClick={() => updateFilter('search', '')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="p-2 border border-border rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Refresh Products"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-border rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Clear Filters ({activeFilterCount})
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" /> Filters
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Grade / Quality</label>
            <select
              value={filters.grade}
              onChange={(e) => updateFilter('grade', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Grades</option>
              {gradeOptions.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Origin</label>
            <select
              value={filters.origin}
              onChange={(e) => updateFilter('origin', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Origins</option>
              {originOptions.map((origin) => (
                <option key={origin} value={origin}>
                  {origin}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Stock Status</label>
            <select
              value={filters.stock}
              onChange={(e) => updateFilter('stock', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Stock</option>
              <option value="in">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Publish Status</label>
            <select
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Media Type</label>
            <select
              value={filters.media}
              onChange={(e) => updateFilter('media', e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Media</option>
              <option value="video">Has Video</option>
              <option value="images">Has Photos</option>
              <option value="both">Video + Photos</option>
              <option value="none">No Media</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="newest">Newest First</option>
              <option value="title-az">Title A to Z</option>
              <option value="stock-high">Stock High to Low</option>
              <option value="stock-low">Stock Low to High</option>
              <option value="category">Category A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl p-4">{error}</div>
      )}

      {/* Product List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-border p-12 flex justify-center items-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border p-12 text-center">
          <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">No products found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {products.length === 0
              ? 'No products yet. Click "Add Product" to create your first product.'
              : 'No products match your filters. Try clearing a filter or changing your search.'}
          </p>
          {products.length > 0 && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary/90"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{visibleProducts.length}</strong> of{' '}
              <strong className="text-foreground">{filteredProducts.length}</strong> product
              {filteredProducts.length === 1 ? '' : 's'}
            </span>
            {filteredProducts.length > PAGE_SIZE && (
              <span>Display limit: {PAGE_SIZE} products, then click Show More</span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleProducts.map((product) => {
              const category = categoryMap[product.categoryId];
              const stockState = getStockState(product);
              const stockLabel =
                stockState === 'out'
                  ? 'Out of Stock'
                  : stockState === 'low'
                  ? `Low Stock (${product.stock})`
                  : `${product.stock} In Stock`;
              const primaryImage = product.thumbnail || product.images[0] || '';

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  <div className="flex gap-3 p-4">
                    {primaryImage ? (
                      <img
                        src={primaryImage}
                        alt={product.title}
                        className="w-20 h-24 rounded-xl object-cover border border-border shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-20 h-24 rounded-xl bg-muted flex items-center justify-center shrink-0 border border-border">
                        <Package className="w-7 h-7 text-muted-foreground/40" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-foreground text-sm leading-snug line-clamp-2">
                          {product.title}
                        </h3>
                        <button
                          onClick={() => handleDelete(product)}
                          disabled={!isAdmin}
                          title={isAdmin ? 'Delete product' : 'Only admins can delete products'}
                          className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                            isAdmin
                              ? 'text-muted-foreground hover:text-red-600 hover:bg-red-50'
                              : 'text-muted-foreground/30 cursor-not-allowed'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          <Layers className="w-3 h-3" />
                          {category?.label || 'Uncategorized'}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            product.status === 'draft'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-primary/10 text-primary border-primary/20'
                          }`}
                        >
                          {product.status === 'draft' ? 'Draft' : 'Published'}
                        </span>
                        {product.featured && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            Featured
                          </span>
                        )}
                      </div>

                      <div className="mt-2 text-[11px] text-muted-foreground space-y-1">
                        {product.grade && <div>Grade: <span className="text-foreground font-medium">{product.grade}</span></div>}
                        {product.baleWeight && <div>Bale: <span className="text-foreground font-medium">{product.baleWeight}</span></div>}
                        {product.origin && <div className="truncate">Origin: <span className="text-foreground font-medium">{product.origin}</span></div>}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 mt-auto space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        {product.videoUrl && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
                            <Video className="w-3 h-3" /> Video
                          </span>
                        )}
                        {product.images.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                            <Images className="w-3 h-3" /> {product.images.length} Photos
                          </span>
                        )}
                        {!product.videoUrl && product.images.length === 0 && (
                          <span className="text-muted-foreground">No media</span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${STOCK_BADGES[stockState]}`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5" /> {stockLabel}
                      </span>
                      <span className="text-[10px] font-normal opacity-80">Low at {product.lowStockThreshold}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setEditing(product)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit Product
                      </button>
                      <button
                        onClick={() => setStockProduct(product)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-border text-foreground text-xs font-semibold hover:bg-muted transition-colors"
                      >
                        <History className="w-3.5 h-3.5" /> Stock / Orders
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Show More */}
          {filteredProducts.length > visibleCount && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <button
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-border text-sm font-semibold text-foreground hover:bg-muted hover:border-primary/40 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Show More Products ({filteredProducts.length - visibleCount} remaining)
              </button>
              <span className="text-[11px] text-muted-foreground">
                Show More loads the next {PAGE_SIZE} products.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {stockProduct && (
        <ProductStockModal
          product={stockProduct}
          onClose={() => setStockProduct(null)}
          onUpdated={handleStockUpdated}
        />
      )}

      {showCategories && (
        <CategoriesModal
          categories={categories}
          products={products}
          onClose={() => setShowCategories(false)}
          onChanged={loadData}
        />
      )}
    </div>
  );
}
