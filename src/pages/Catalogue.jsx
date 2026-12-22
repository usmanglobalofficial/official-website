import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Share2,
  Check,
  Copy,
  X,
  Package,
  Globe,
  ArrowRight,
  Search,
  CheckCircle2,
  Truck,
  Sparkles,
  Link as LinkIcon,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Images,
  ChevronLeft,
  ChevronRight,
  Video
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useToast } from '@/components/ui/use-toast';
import { useCatalogue } from '@/hooks/useCatalogue';
import { getStockState } from '@/lib/catalogueApi';

export default function Catalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMuted, setIsMuted] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [categoryCopied, setCategoryCopied] = useState(false);
  const [activeMediaTab, setActiveMediaTab] = useState('video'); // 'video' | 'images'
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const videoRef = useRef(null);
  const { toast } = useToast();
  const { products: catalogueProducts, categories: catalogueCategories, loading: catalogueLoading } = useCatalogue();

  // Draft filters (only applied after the user presses Apply Filters)
  const [draftCategoryId, setDraftCategoryId] = useState('all');
  const [draftGrade, setDraftGrade] = useState('all');
  const [draftOrigin, setDraftOrigin] = useState('all');
  const [draftStock, setDraftStock] = useState('all');
  const [draftMedia, setDraftMedia] = useState('all');
  const [draftSort, setDraftSort] = useState('default');

  // Applied filters (drive the visible product list)
  const [appliedFilters, setAppliedFilters] = useState({
    grade: 'all',
    origin: 'all',
    stock: 'all',
    media: 'all',
    sort: 'default',
  });
  const [visibleCount, setVisibleCount] = useState(9);

  // Active Category from URL search params (?category=...) — set by Apply Filters or shared category links
  const rawCategoryId = searchParams.get('category') || 'all';
  const activeCategoryId =
    rawCategoryId !== 'all' && catalogueCategories.length > 0 && !catalogueCategories.some((c) => c.id === rawCategoryId)
      ? 'all'
      : rawCategoryId;

  // Keep the category selection in sync with the URL
  useEffect(() => {
    setDraftCategoryId(activeCategoryId);
  }, [activeCategoryId]);

  // Read ?item= or ?product= or ?reel= from URL
  const activeItemId = searchParams.get('item') || searchParams.get('product') || searchParams.get('reel');

  // Handle SEO Meta tags
  useEffect(() => {
    const activeCatObj = catalogueCategories.find((c) => c.id === activeCategoryId);
    const categoryName = activeCatObj ? `${activeCatObj.label} | ` : '';
    const title = `${categoryName}Wholesale Product Catalogue & Videos | Usman Global F.Z.C.`;
    const description = 'Browse the Usman Global catalogue with live product videos for Arabic and Kuwaiti dresses, abayas, scarves, party dresses, girls dresses and cotton nightwear.';
    document.title = title;

    const setMeta = (selector, attr, value, content) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, value);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', window.location.href);
  }, [activeCategoryId]);

  // Deep Link handling: Sync active item in URL with selectedProduct modal
  useEffect(() => {
    if (activeItemId) {
      const matched = catalogueProducts.find((p) => p.id === activeItemId);
      if (matched) {
        setSelectedProduct(matched);
        // Default to video if available, else images
        setActiveMediaTab(matched.videoUrl ? 'video' : 'images');
        setActiveImageIndex(0);
        setIsMuted(true);
      }
    } else {
      setSelectedProduct(null);
    }
  }, [activeItemId, catalogueProducts]);

  // Autoplay the video when the popup opens or the video tab is selected
  useEffect(() => {
    if (!selectedProduct || activeMediaTab !== 'video' || !selectedProduct.videoUrl) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (!video.muted) {
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {});
        }
      });
    }
  }, [selectedProduct, activeMediaTab]);

  // Reset the 9-product view limit when applied filters change
  useEffect(() => {
    setVisibleCount(9);
  }, [activeCategoryId, searchQuery, appliedFilters]);

  // Apply the selected category and filters together
  const handleApplyFilters = () => {
    setAppliedFilters({
      grade: draftGrade,
      origin: draftOrigin,
      stock: draftStock,
      media: draftMedia,
      sort: draftSort,
    });
    const nextParams = new URLSearchParams(searchParams);
    if (draftCategoryId === 'all') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', draftCategoryId);
    }
    setSearchParams(nextParams, { replace: false });
  };

  const resetAllFilters = () => {
    setDraftCategoryId('all');
    setDraftGrade('all');
    setDraftOrigin('all');
    setDraftStock('all');
    setDraftMedia('all');
    setDraftSort('default');
    setAppliedFilters({ grade: 'all', origin: 'all', stock: 'all', media: 'all', sort: 'default' });
    setSearchQuery('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('category');
    setSearchParams(nextParams, { replace: false });
  };

  const activeFilterCount =
    [appliedFilters.grade, appliedFilters.origin, appliedFilters.stock, appliedFilters.media].filter((value) => value !== 'all').length +
    (appliedFilters.sort !== 'default' ? 1 : 0);
  const hasActiveFilters = activeCategoryId !== 'all' || !!searchQuery || activeFilterCount > 0;
  const hasPendingChanges =
    draftCategoryId !== activeCategoryId ||
    draftGrade !== appliedFilters.grade ||
    draftOrigin !== appliedFilters.origin ||
    draftStock !== appliedFilters.stock ||
    draftMedia !== appliedFilters.media ||
    draftSort !== appliedFilters.sort;

  // Open single product video/photo modal and update URL
  const handleOpenProduct = (product, initialTab) => {
    setSelectedProduct(product);
    const tabToUse = initialTab || (product.videoUrl ? 'video' : 'images');
    setActiveMediaTab(tabToUse);
    setActiveImageIndex(0);
    setIsMuted(true);

    // Keep the current category/filter view unchanged when opening a product
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('item', product.id);
    nextParams.delete('product');
    nextParams.delete('reel');
    setSearchParams(nextParams, { replace: false });
  };

  // Close modal and remove item from URL while keeping category filter intact
  const handleCloseProduct = () => {
    setSelectedProduct(null);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('item');
    nextParams.delete('product');
    nextParams.delete('reel');
    setSearchParams(nextParams, { replace: false });
  };

  // Construct absolute URL for single product
  const getProductShareUrl = (productId) => {
    const base = window.location.origin + window.location.pathname;
    return `${base}?item=${encodeURIComponent(productId)}`;
  };

  // Construct absolute URL for category
  const getCategoryShareUrl = (categoryId) => {
    const base = window.location.origin + window.location.pathname;
    return categoryId && categoryId !== 'all'
      ? `${base}?category=${encodeURIComponent(categoryId)}`
      : base;
  };

  // Copy single product link to clipboard
  const handleCopyProductLink = async (product) => {
    const url = getProductShareUrl(product.id, product.categoryId);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedLink(true);
      toast({
        title: 'Product Link Copied!',
        description: 'Send this direct link to buyers. When opened, this exact product media plays automatically.',
      });
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      toast({
        title: 'Error copying link',
        description: 'Please copy the link directly from your browser.',
        variant: 'destructive',
      });
    }
  };

  // Copy Category Link to clipboard
  const handleCopyCategoryLink = async (catId) => {
    const url = getCategoryShareUrl(catId);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCategoryCopied(true);
      toast({
        title: 'Category Link Copied!',
        description: 'Direct link copied. When opened by clients, only this category will be shown.',
      });
      setTimeout(() => setCategoryCopied(false), 3000);
    } catch {
      toast({
        title: 'Error copying category link',
        variant: 'destructive',
      });
    }
  };

  // Share Category on WhatsApp
  const handleShareCategoryOnWhatsApp = (categoryObj) => {
    const url = getCategoryShareUrl(categoryObj.id);
    const msg = `Hello, check out the complete catalogue of ${categoryObj.label} (${categoryObj.badge}) from Usman Global F.Z.C. with specifications and videos:\n${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // Social share URLs for Single Product
  const getWhatsAppShareUrl = (product) => {
    const url = getProductShareUrl(product.id, product.categoryId);
    const msg = `Watch product video & designs: "${product.title}" (${product.grade}) from Usman Global F.Z.C.:\n${url}`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
  };

  const getFacebookShareUrl = (product) => {
    const url = getProductShareUrl(product.id, product.categoryId);
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  };

  const getXShareUrl = (product) => {
    const url = getProductShareUrl(product.id, product.categoryId);
    const text = `Watch product video and latest designs for ${product.title} (${product.grade}) - Usman Global F.Z.C.`;
    return `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  };

  const getLinkedInShareUrl = (product) => {
    const url = getProductShareUrl(product.id, product.categoryId);
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  };

  const handleInstagramShare = (product) => {
    handleCopyProductLink(product);
    toast({
      title: 'Link Copied for Instagram',
      description: 'Opening Instagram so you can paste the product link in your direct message or story.',
    });
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const gradeOptions = useMemo(() => {
    return [...new Set(catalogueProducts.map((p) => p.grade).filter(Boolean))].sort();
  }, [catalogueProducts]);

  const originOptions = useMemo(() => {
    return [...new Set(catalogueProducts.map((p) => p.origin).filter(Boolean))].sort();
  }, [catalogueProducts]);

  // Filtered products list
  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = catalogueProducts.filter((prod) => {
      const matchesCategory = activeCategoryId === 'all' || prod.categoryId === activeCategoryId;

      const matchesSearch =
        !q ||
        [prod.title, prod.grade, prod.description, prod.origin, prod.location, ...(prod.features || [])]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));

      const matchesGrade = appliedFilters.grade === 'all' || prod.grade === appliedFilters.grade;
      const matchesOrigin = appliedFilters.origin === 'all' || prod.origin === appliedFilters.origin;
      const matchesStock = appliedFilters.stock === 'all' || getStockState(prod) === appliedFilters.stock;

      const hasVideo = !!prod.videoUrl;
      const hasImages = Array.isArray(prod.images) && prod.images.length > 0;
      const matchesMedia =
        appliedFilters.media === 'all' ||
        (appliedFilters.media === 'video' && hasVideo) ||
        (appliedFilters.media === 'images' && hasImages) ||
        (appliedFilters.media === 'both' && hasVideo && hasImages);

      return matchesCategory && matchesSearch && matchesGrade && matchesOrigin && matchesStock && matchesMedia;
    });

    if (appliedFilters.sort === 'title-az') {
      return [...filtered].sort((a, b) => String(a.title).localeCompare(String(b.title)));
    }
    if (appliedFilters.sort === 'stock-high') {
      return [...filtered].sort((a, b) => Number(b.stock || 0) - Number(a.stock || 0));
    }
    if (appliedFilters.sort === 'stock-low') {
      return [...filtered].sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
    }
    return filtered;
  }, [activeCategoryId, searchQuery, appliedFilters, catalogueProducts]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  // Current active category object
  const currentCategoryObj = catalogueCategories.find((c) => c.id === activeCategoryId);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Navbar />

      <main className="pt-[64px]">
        {/* CLEAN, SIMPLE HERO HEADER (NO ARTIFICIAL COUNTER METRICS) */}
        <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-primary/85 text-white py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/40 text-primary-foreground text-xs font-semibold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                Wholesale Product Catalogue &amp; Live Media
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-playfair leading-tight mb-3 text-white">
                Export Inventory &amp; Video Reels
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                Filter by category on the left, search specific commodities, view quality videos alongside latest design photo arrivals, and share direct links with your international buyers.
              </p>
            </div>
          </div>
        </section>

        {/* TWO-COLUMN LAYOUT: LEFT SIDEBAR FILTERS + RIGHT PRODUCTS GRID */}
        <section className="py-10 bg-slate-50 min-h-[700px]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">

              {/* 1. LEFT SIDEBAR (STICKY FILTER & SEARCH BAR) */}
              <aside className="lg:col-span-1 lg:sticky lg:top-[120px] space-y-5">
                {/* Search Bar - Positioned Directly inside filter bar */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
                    Search Products
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="e.g. dresses, polo, shoes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:border-primary outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Categories Menu */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                      Categories
                    </span>
                    {(hasActiveFilters || hasPendingChanges) && (
                      <button
                        onClick={resetAllFilters}
                        className="text-[11px] text-primary hover:underline font-semibold"
                      >
                        Reset All
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    {/* All Categories Option */}
                    <button
                      onClick={() => setDraftCategoryId('all')}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        draftCategoryId === 'all'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5" />
                        All Commodities
                      </span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full ${
                        draftCategoryId === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {catalogueProducts.length}
                      </span>
                    </button>

                    {/* Category List */}
                    {catalogueCategories.map((cat) => {
                      const count = catalogueProducts.filter((p) => p.categoryId === cat.id).length;
                      const isActive = draftCategoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => setDraftCategoryId(cat.id)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                            isActive
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <span className="truncate pr-2">{cat.label}</span>
                          <span className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${
                            isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Advanced Filters */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                      Filters
                    </span>
                    {activeFilterCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {activeFilterCount} active
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grade / Quality</label>
                    <select
                      value={draftGrade}
                      onChange={(e) => setDraftGrade(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-primary outline-none"
                    >
                      <option value="all">All Grades</option>
                      {gradeOptions.map((grade) => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Origin</label>
                    <select
                      value={draftOrigin}
                      onChange={(e) => setDraftOrigin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-primary outline-none"
                    >
                      <option value="all">All Origins</option>
                      {originOptions.map((origin) => (
                        <option key={origin} value={origin}>{origin}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Stock Availability</label>
                    <select
                      value={draftStock}
                      onChange={(e) => setDraftStock(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-primary outline-none"
                    >
                      <option value="all">All Stock</option>
                      <option value="in">In Stock</option>
                      <option value="low">Low Stock</option>
                      <option value="out">Out of Stock</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Media Type</label>
                    <select
                      value={draftMedia}
                      onChange={(e) => setDraftMedia(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-primary outline-none"
                    >
                      <option value="all">All Media</option>
                      <option value="video">Has Video</option>
                      <option value="images">Has Photos</option>
                      <option value="both">Video + Photos</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sort By</label>
                    <select
                      value={draftSort}
                      onChange={(e) => setDraftSort(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-primary outline-none"
                    >
                      <option value="default">Recommended</option>
                      <option value="title-az">Title A to Z</option>
                      <option value="stock-high">Stock High to Low</option>
                      <option value="stock-low">Stock Low to High</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className={`w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                      hasPendingChanges
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Apply Filters
                  </button>
                  {hasPendingChanges && (
                    <p className="text-[10px] text-amber-600 font-semibold text-center leading-snug">
                      You changed a filter. Press Apply Filters to update the products.
                    </p>
                  )}
                </div>

                {/* Dedicated Share Box For Active Category */}
                {currentCategoryObj && (
                  <div className="bg-primary/5 rounded-2xl border border-primary/20 p-4 shadow-sm">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider block mb-1">
                      Share {currentCategoryObj.badge}
                    </span>
                    <p className="text-[11px] text-slate-600 mb-3">
                      Share this full category link with your buyer. When opened, only these products will be shown.
                    </p>
                    <div className="space-y-2">
                      <button
                        onClick={() => handleCopyCategoryLink(currentCategoryObj.id)}
                        className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          categoryCopied
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        {categoryCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{categoryCopied ? 'Link Copied!' : 'Copy Category Link'}</span>
                      </button>

                      <button
                        onClick={() => handleShareCategoryOnWhatsApp(currentCategoryObj)}
                        className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-[#25D366] hover:bg-[#20bd5a] text-white transition-all shadow-sm"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                        <span>Share on WhatsApp</span>
                      </button>
                    </div>
                  </div>
                )}
              </aside>

              {/* 2. RIGHT MAIN CONTENT: PRODUCTS GRID & CLEAR RESULTS STATUS */}
              <div className="lg:col-span-3 space-y-6">

                {/* Section Status & Current Filter Banner */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-primary uppercase tracking-wider">
                        {currentCategoryObj ? currentCategoryObj.badge : 'All Commodities'}
                      </span>
                      <span className="text-xs text-slate-300">•</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {filteredProducts.length} {filteredProducts.length === 1 ? 'Product Found' : 'Products Found'}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold font-playfair text-slate-900">
                      {currentCategoryObj ? currentCategoryObj.label : 'Wholesale Product Inventory'}
                    </h2>
                    {searchQuery && (
                      <p className="text-xs text-slate-600 mt-1">
                        Results matching search: <span className="font-semibold text-slate-900 bg-amber-100 px-1.5 py-0.5 rounded">"{searchQuery}"</span>
                      </p>
                    )}
                  </div>

                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-xs text-rose-600 hover:text-rose-700 font-semibold self-start sm:self-center bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 transition-colors"
                    >
                      Clear Search
                    </button>
                  )}
                </div>

                {/* Loading / Empty State */}
                {catalogueLoading ? (
                  <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
                    <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
                    <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <h3 className="text-lg font-bold font-playfair text-slate-900 mb-1">No products match your search</h3>
                    <p className="text-slate-500 text-xs max-w-sm mx-auto mb-5">
                      {searchQuery
                        ? `No commodities found for "${searchQuery}". Try clearing your search or changing the filters.`
                        : 'No commodities match the selected filters. Try clearing a filter or selecting another category.'}
                    </p>
                    <button
                      onClick={resetAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
                    </button>
                  </div>
                ) : (
                  /* Products Grid */
                  <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {visibleProducts.map((prod, i) => {
                      const hasVideo = !!prod.videoUrl;
                      const hasImages = prod.images && prod.images.length > 0;
                      const primaryThumbnail = prod.thumbnail || (hasImages ? prod.images[0] : '');

                      return (
                        <motion.div
                          key={prod.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.03 }}
                          className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
                        >
                          {/* 3:4 Media Container with Video / Photo Preview */}
                          <div
                            onClick={() => handleOpenProduct(prod)}
                            className="relative aspect-[3/4] w-full overflow-hidden bg-slate-950 cursor-pointer"
                          >
                            <img
                              src={primaryThumbnail}
                              alt={prod.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                            {/* Top Badges */}
                            <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 gap-2">
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-white border border-white/15">
                                {prod.grade}
                              </span>

                              {/* Media Type Tag (Video / Photos) */}
                              <div className="flex items-center gap-1">
                                {hasVideo && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600/90 text-white flex items-center gap-1 shadow-sm">
                                    <Video className="w-3 h-3" /> Video
                                  </span>
                                )}
                                {hasImages && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/70 text-white/90 flex items-center gap-1">
                                    <Images className="w-3 h-3" /> {prod.images.length}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Center Action Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center z-10">
                              <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-primary/95 transition-all">
                                {hasVideo ? (
                                  <Play className="w-5 h-5 fill-white ml-0.5" />
                                ) : (
                                  <Images className="w-5 h-5" />
                                )}
                              </div>
                            </div>

                            {/* Bottom Title & Media Status on Thumbnail */}
                            <div className="absolute bottom-3 left-3 right-3 z-10">
                              <div className="text-[11px] text-accent font-semibold mb-0.5 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                                {prod.location}
                              </div>
                              <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                                {prod.title}
                              </h3>
                            </div>
                          </div>

                          {/* Card Body: Specs & Action Buttons */}
                          <div className="p-4 flex-1 flex flex-col justify-between bg-white">
                            <div>
                              {/* Specs Box */}
                              <div className="space-y-1.5 mb-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px]">
                                <div className="flex items-center justify-between text-slate-500">
                                  <span className="font-medium text-slate-800">Bale Pack:</span>
                                  <span className="font-semibold text-slate-900">{prod.baleWeight}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-500">
                                  <span className="font-medium text-slate-800">Avg. Count:</span>
                                  <span className="truncate max-w-[140px] font-medium text-slate-900">{prod.pieceCount}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-500">
                                  <span className="font-medium text-slate-800">Origin:</span>
                                  <span className="truncate max-w-[140px] text-slate-700">{prod.origin}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-500">
                                  <span className="font-medium text-slate-800">Stock:</span>
                                  {getStockState(prod) === 'out' ? (
                                    <span className="font-bold text-rose-600">Out of Stock</span>
                                  ) : getStockState(prod) === 'low' ? (
                                    <span className="font-semibold text-amber-600">Low Stock ({prod.stock})</span>
                                  ) : (
                                    <span className="font-semibold text-emerald-600">{prod.stock} Available</span>
                                  )}
                                </div>
                              </div>

                              {/* Description */}
                              <p className="text-slate-500 text-xs leading-relaxed line-clamp-2 mb-3">
                                {prod.description}
                              </p>
                            </div>

                            {/* Card Actions: View Media & Share Single Link */}
                            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                              <button
                                onClick={() => handleOpenProduct(prod)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors whitespace-nowrap"
                              >
                                {hasVideo ? (
                                  <>
                                    <Play className="w-3.5 h-3.5 fill-current" />
                                    <span>Watch Video &amp; Designs</span>
                                  </>
                                ) : (
                                  <>
                                    <Images className="w-3.5 h-3.5" />
                                    <span>View Designs ({prod.images?.length || 0})</span>
                                  </>
                                )}
                              </button>

                              <button
                                onClick={() => handleCopyProductLink(prod)}
                                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors shrink-0"
                                title="Copy direct product link"
                                aria-label="Copy product link"
                              >
                                <Share2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {filteredProducts.length > visibleCount && (
                    <div className="flex flex-col items-center gap-2 pt-2">
                      <button
                        onClick={() => setVisibleCount((prev) => prev + 9)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 hover:border-primary/50 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        Show More Products ({filteredProducts.length - visibleCount} remaining)
                      </button>
                      <span className="text-[11px] text-slate-500">
                        Showing {visibleProducts.length} of {filteredProducts.length} products
                      </span>
                    </div>
                  )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CONTAINER LOADING BANNER */}
        <section className="py-14 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="bg-gradient-to-r from-slate-900 to-primary/90 rounded-3xl p-8 sm:p-10 text-white shadow-xl relative overflow-hidden">
              <div className="relative z-10 max-w-3xl">
                <span className="inline-flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-wider mb-2">
                  <Truck className="w-4 h-4" /> Global Container Shipments
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold font-playfair mb-3">
                  Ordering Full 20ft or 40ft HQ Containers?
                </h3>
                <p className="text-white/80 text-xs sm:text-sm leading-relaxed mb-5">
                  We prepare tailored packing lists combining your exact requested categories. All shipments include official Bill of Lading, Certificate of Origin, Phytosanitary / Fumigation certificates, and customs clearance support.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:bg-accent/90 transition-all text-xs whitespace-nowrap"
                  >
                    Request Custom Container Quotation <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href="https://wa.me/971549969994"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 text-white font-semibold hover:bg-white/20 transition-all text-xs border border-white/20 whitespace-nowrap"
                  >
                    WhatsApp Export Desk: +971 54 996 9994
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SINGLE PRODUCT VIDEO & PHOTO MODAL (WITH DUAL VIDEO/GALLERY TOGGLE) */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseProduct}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />

              {/* Modal Container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ duration: 0.25 }}
                className="relative w-full max-w-5xl bg-slate-950/95 border border-white/15 rounded-3xl overflow-hidden shadow-2xl z-10 flex flex-col md:flex-row backdrop-blur-2xl max-h-[92vh] md:h-[min(86vh,820px)]"
              >
                {/* Close Button */}
                <button
                  onClick={handleCloseProduct}
                  className="absolute top-3.5 right-3.5 z-40 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white transition-all flex items-center justify-center border border-white/15 hover:scale-105"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* LEFT SIDE: MEDIA VIEWER (SWITCH BETWEEN VIDEO REEL AND DESIGN PHOTOS) */}
                <div className="relative w-full md:w-auto md:h-full shrink-0 bg-black flex flex-col items-center justify-center overflow-hidden aspect-[480/848] max-h-[50vh] md:max-h-full">
                  
                  {/* TOP MEDIA SWITCHER TAB (IF PRODUCT HAS BOTH VIDEO AND PHOTOS) */}
                  <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2">
                    <div className="flex items-center p-1 rounded-xl bg-black/80 backdrop-blur-md border border-white/15 shadow-lg">
                      {selectedProduct.videoUrl && (
                        <button
                          onClick={() => setActiveMediaTab('video')}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            activeMediaTab === 'video'
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Video Reel</span>
                        </button>
                      )}

                      {selectedProduct.images && selectedProduct.images.length > 0 && (
                        <button
                          onClick={() => setActiveMediaTab('images')}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            activeMediaTab === 'images'
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          <Images className="w-3.5 h-3.5" />
                          <span>Photos ({selectedProduct.images.length})</span>
                        </button>
                      )}
                    </div>

                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/75 text-white backdrop-blur-md border border-white/15 hidden sm:inline-block">
                      {selectedProduct.grade}
                    </span>
                  </div>

                  {/* 1. VIDEO VIEW */}
                  {activeMediaTab === 'video' && selectedProduct.videoUrl && (
                    <div className="relative w-full h-full flex items-center justify-center bg-black">
                      <video
                        ref={videoRef}
                        key={selectedProduct.videoUrl}
                        src={selectedProduct.videoUrl}
                        className="w-full h-full object-contain"
                        autoPlay
                        loop
                        playsInline
                        preload="auto"
                        muted={isMuted}
                        controls
                      />
                    </div>
                  )}

                  {/* 2. PHOTO GALLERY VIEW (WHEN IMAGES SELECTED OR VIDEO NOT YET SHOT) */}
                  {activeMediaTab === 'images' && selectedProduct.images && selectedProduct.images.length > 0 && (
                    <div className="relative w-full h-full flex flex-col items-center justify-between p-2">
                      {/* Main Image Display with Next/Prev Buttons */}
                      <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden rounded-2xl mt-12 mb-2">
                        <img
                          key={selectedProduct.images[activeImageIndex]}
                          src={selectedProduct.images[activeImageIndex]}
                          alt={`${selectedProduct.title} - Design ${activeImageIndex + 1}`}
                          className="w-full h-full max-h-[720px] object-contain rounded-xl"
                        />

                      {/* Previous Image Arrow */}
                      {selectedProduct.images.length > 1 && (
                        <button
                          onClick={() =>
                            setActiveImageIndex((prev) =>
                              prev === 0 ? selectedProduct.images.length - 1 : prev - 1
                            )
                          }
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105"
                          title="Previous design"
                          aria-label="Previous photo"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      )}

                      {/* Next Image Arrow */}
                      {selectedProduct.images.length > 1 && (
                        <button
                          onClick={() =>
                            setActiveImageIndex((prev) =>
                              prev === selectedProduct.images.length - 1 ? 0 : prev + 1
                            )
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105"
                          title="Next design"
                          aria-label="Next photo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}

                      {/* Image Index Indicator */}
                      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white text-[10px] font-medium border border-white/10">
                        Design {activeImageIndex + 1} of {selectedProduct.images.length}
                      </div>
                    </div>

                    {/* Thumbnail Strip (Click to switch image instantly) */}
                    {selectedProduct.images.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 px-2 z-20">
                        {selectedProduct.images.map((img, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActiveImageIndex(idx)}
                            className={`w-11 h-11 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                              activeImageIndex === idx
                                ? 'border-primary scale-105 shadow-md'
                                : 'border-white/20 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img src={img} alt="thumb" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT SIDE: PRODUCT DETAILS & SHARE WIDGETS */}
              <div className="flex-1 min-w-0 min-h-0 p-6 sm:p-7 flex flex-col justify-between text-white overflow-y-auto">
                <div>
                  {/* Origin tag */}
                  <div className="flex items-center gap-2 text-[11px] text-accent font-semibold uppercase tracking-wider mb-2">
                    <span className="w-2 h-2 rounded-full bg-accent" />
                    {selectedProduct.origin} • {selectedProduct.location}
                  </div>

                  {/* Title */}
                  <h3 className="text-xl sm:text-2xl font-bold font-playfair leading-tight mb-2 text-white">
                    {selectedProduct.title}
                  </h3>

                  {/* Specs Pill Summary */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs mb-4">
                    <div>
                      <span className="text-white/50 block text-[10px] uppercase">Standard Packing</span>
                      <span className="font-semibold text-white">{selectedProduct.baleWeight}</span>
                    </div>
                    <div>
                      <span className="text-white/50 block text-[10px] uppercase">Approx. Count</span>
                      <span className="font-semibold text-white">{selectedProduct.pieceCount}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-4">
                    {selectedProduct.description}
                  </p>

                  {/* Features List */}
                  {selectedProduct.features && (
                    <ul className="space-y-1 mb-5">
                      {selectedProduct.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-1.5 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* SHARE THIS PRODUCT LINK */}
                  <div className="bg-slate-900/90 rounded-2xl p-4 border border-white/10 mb-4">
                    <div className="text-xs font-bold text-white uppercase tracking-wider mb-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Share2 className="w-3.5 h-3.5 text-accent" />
                        Share Single Product Link:
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">Direct video/photo link</span>
                    </div>

                    {/* URL Input Bar with Copy Button */}
                    <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-white/10 mb-3">
                      <div className="flex items-center gap-2 px-2.5 text-slate-400 shrink-0">
                        <LinkIcon className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="text"
                        readOnly
                        value={getProductShareUrl(selectedProduct.id, selectedProduct.categoryId)}
                        className="bg-transparent text-xs text-slate-200 outline-none w-full truncate select-all pr-2"
                      />
                      <button
                        onClick={() => handleCopyProductLink(selectedProduct)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                          copiedLink
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white/15 hover:bg-white/25 text-white'
                        }`}
                        title="Copy direct product link"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    {/* Social Media Share Icons (WhatsApp, Facebook, Insta, X, LinkedIn) */}
                    <div className="flex items-center justify-between gap-2">
                      {/* WhatsApp */}
                      <a
                        href={getWhatsAppShareUrl(selectedProduct)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366] text-[#25D366] hover:text-white transition-all duration-200 flex items-center justify-center border border-[#25D366]/30 hover:scale-110 active:scale-95 shadow-sm"
                        title="Share this product on WhatsApp"
                        aria-label="Share on WhatsApp"
                      >
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                      </a>

                      {/* Facebook */}
                      <a
                        href={getFacebookShareUrl(selectedProduct)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#1877F2]/15 hover:bg-[#1877F2] text-[#1877F2] hover:text-white transition-all duration-200 flex items-center justify-center border border-[#1877F2]/30 hover:scale-110 active:scale-95 shadow-sm"
                        title="Share on Facebook"
                        aria-label="Share on Facebook"
                      >
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                        </svg>
                      </a>

                      {/* Instagram */}
                      <button
                        onClick={() => handleInstagramShare(selectedProduct)}
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-pink-500/15 hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] text-pink-400 hover:text-white transition-all duration-200 flex items-center justify-center border border-pink-500/30 hover:scale-110 active:scale-95 shadow-sm"
                        title="Share on Instagram (Copies link & opens Instagram)"
                        aria-label="Share on Instagram"
                      >
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                        </svg>
                      </button>

                      {/* X (formerly Twitter) */}
                      <a
                        href={getXShareUrl(selectedProduct)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/10 hover:bg-white text-white hover:text-black transition-all duration-200 flex items-center justify-center border border-white/20 hover:scale-110 active:scale-95 shadow-sm"
                        title="Share on X"
                        aria-label="Share on X"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                      </a>

                      {/* LinkedIn */}
                      <a
                        href={getLinkedInShareUrl(selectedProduct)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0A66C2]/15 hover:bg-[#0A66C2] text-[#0A66C2] hover:text-white transition-all duration-200 flex items-center justify-center border border-[#0A66C2]/30 hover:scale-110 active:scale-95 shadow-sm"
                        title="Share on LinkedIn"
                        aria-label="Share on LinkedIn"
                      >
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.77v8.37H6.46v-8.37M7.84 6.2a1.62 1.62 0 1 0 1.63 1.62A1.63 1.63 0 0 0 7.84 6.2z"/>
                        </svg>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Direct Single-Line WhatsApp CTA Button */}
                <div className="pt-2">
                  <a
                    href={`https://wa.me/971549969994?text=${encodeURIComponent(
                      `Hello Usman Global, I watched the product video & designs for: "${selectedProduct.title}" (${selectedProduct.grade}). I am interested in inquiring about bale pricing and container availability.\nLink: ${getProductShareUrl(selectedProduct.id, selectedProduct.categoryId)}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-all shadow-lg shadow-emerald-950/40 hover:shadow-emerald-900/60 whitespace-nowrap"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                    </svg>
                    <span>Inquire About This Stock</span>
                    <ArrowRight className="w-4 h-4 ml-0.5" />
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
