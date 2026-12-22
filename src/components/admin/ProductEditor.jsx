import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { saveProduct, generateSlug, PRODUCT_GRADES, DEFAULT_LOW_STOCK_THRESHOLD } from '@/lib/catalogueApi';
import {
  ArrowLeft,
  Save,
  Loader2,
  Upload,
  CheckCircle,
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Video,
  Images,
  Package,
  AlertTriangle,
} from 'lucide-react';

const inputClass =
  'w-full px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white';

export default function ProductEditor({ product, categories, onBack }) {
  const [form, setForm] = useState({
    title: product?.title || '',
    slug: product?.slug || '',
    categoryId: product?.categoryId || categories[0]?.id || '',
    grade: product?.grade || '',
    baleWeight: product?.baleWeight || '',
    pieceCount: product?.pieceCount || '',
    origin: product?.origin || '',
    description: product?.description || '',
    features: product?.features?.length ? [...product.features] : [''],
    videoUrl: product?.videoUrl || '',
    images: product?.images?.length ? [...product.images] : [],
    thumbnail: product?.thumbnail || '',
    duration: product?.duration || '',
    location: product?.location || '',
    stock: String(product?.stock ?? 0),
    lowStockThreshold: String(product?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD),
    status: product?.status || 'published',
    featured: !!product?.featured,
    sortOrder: product?.sortOrder ?? 0,
  });
  const [slugEdited, setSlugEdited] = useState(!!product?.slug);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'title' && !slugEdited) {
        next.slug = generateSlug(value);
      }
      return next;
    });
  };

  const handleSlugChange = (value) => {
    setSlugEdited(true);
    handleChange('slug', value);
  };

  const addImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
    setNewImageUrl('');
  };

  const uploadImages = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingImages(true);
    setError('');
    try {
      const urls = [];
      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        if (file_url) urls.push(file_url);
      }
      if (urls.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
      }
    } catch (err) {
      console.error('Image upload failed', err);
      setError('Image upload failed. Use an image URL instead, or try a smaller image.');
    } finally {
      setUploadingImages(false);
    }
  };

  const uploadVideo = async (file) => {
    if (!file) return;
    setUploadingVideo(true);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      if (file_url) handleChange('videoUrl', file_url);
    } catch (err) {
      console.error('Video upload failed', err);
      setError('Video upload failed. Paste a public video URL instead.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const removeImage = (index) => {
    const removed = form.images[index];
    setForm((prev) => {
      const nextImages = prev.images.filter((_, i) => i !== index);
      const nextThumbnail = prev.thumbnail === removed ? nextImages[0] || '' : prev.thumbnail;
      return { ...prev, images: nextImages, thumbnail: nextThumbnail };
    });
  };

  const moveImage = (index, direction) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.images.length) return prev;
      const nextImages = [...prev.images];
      [nextImages[index], nextImages[target]] = [nextImages[target], nextImages[index]];
      return { ...prev, images: nextImages };
    });
  };

  const updateFeature = (index, value) => {
    setForm((prev) => {
      const nextFeatures = [...prev.features];
      nextFeatures[index] = value;
      return { ...prev, features: nextFeatures };
    });
  };

  const addFeature = () => {
    setForm((prev) => ({ ...prev, features: [...prev.features, ''] }));
  };

  const removeFeature = (index) => {
    setForm((prev) => {
      const nextFeatures = prev.features.filter((_, i) => i !== index);
      return { ...prev, features: nextFeatures.length > 0 ? nextFeatures : [''] };
    });
  };

  const handleSave = async () => {
    setError('');
    setSaved(false);

    if (!form.title.trim()) {
      setError('Product title is required.');
      return;
    }
    if (!form.categoryId) {
      setError('Please select a category. Add a category first if the list is empty.');
      return;
    }
    const stockNum = Number(form.stock);
    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setError('Stock must be zero or a positive number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        features: form.features.map((f) => String(f).trim()).filter(Boolean),
        images: form.images.map((u) => String(u).trim()).filter(Boolean),
        stock: stockNum,
        lowStockThreshold: Number(form.lowStockThreshold) || 0,
      };
      await saveProduct(payload, product);
      setSaved(true);
      setTimeout(() => onBack(), 600);
    } catch (err) {
      console.error('Product save failed', err);
      setError(err.message || 'Could not save product. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-border p-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Fill in the catalogue details, media, description and stock.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <section className="space-y-4">
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider text-primary">Basic Information</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1.5">Product Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="e.g. Ladies Arabic Fancy Dress"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">URL Slug</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="auto-generated-from-title"
                className={inputClass}
              />
              <p className="text-[11px] text-muted-foreground mt-1">Used as the product identifier in links.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Category *</label>
              <select
                value={form.categoryId}
                onChange={(e) => handleChange('categoryId', e.target.value)}
                className={inputClass}
              >
                <option value="">Select a category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              {categories.length === 0 && (
                <p className="text-[11px] text-amber-600 mt-1">
                  No categories found. Go back and use Manage Categories to add one first.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Grade / Quality</label>
              <input
                type="text"
                list="product-grade-options"
                value={form.grade}
                onChange={(e) => handleChange('grade', e.target.value)}
                placeholder="e.g. Export Grade A"
                className={inputClass}
              />
              <datalist id="product-grade-options">
                {PRODUCT_GRADES.map((grade) => (
                  <option key={grade} value={grade} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Origin</label>
              <input
                type="text"
                value={form.origin}
                onChange={(e) => handleChange('origin', e.target.value)}
                placeholder="e.g. UK & Italy Collections"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Bale Pack / Weight</label>
              <input
                type="text"
                value={form.baleWeight}
                onChange={(e) => handleChange('baleWeight', e.target.value)}
                placeholder="e.g. 45kg / 55kg bales"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Approx. Piece Count</label>
              <input
                type="text"
                value={form.pieceCount}
                onChange={(e) => handleChange('pieceCount', e.target.value)}
                placeholder="e.g. ~120-140 pieces"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Facility / Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="e.g. Sharjah Main Facility"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Description & Features */}
        <section className="space-y-4 border-t border-border pt-5">
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider text-primary">
            Description &amp; Details
          </h3>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Describe the product quality, condition, styles and selling points..."
              className={`${inputClass} resize-none`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-foreground">Feature Bullet Points</label>
              <button
                type="button"
                onClick={addFeature}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Feature
              </button>
            </div>
            <div className="space-y-2">
              {form.features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) => updateFeature(index, e.target.value)}
                    placeholder={`Feature ${index + 1}`}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(index)}
                    className="p-2.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                    title="Remove feature"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Media */}
        <section className="space-y-4 border-t border-border pt-5">
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider text-primary">
            Video &amp; Design Images
          </h3>

          {/* Video */}
          <div className="rounded-2xl border border-border p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Video className="w-4 h-4 text-emerald-600" /> Product Video
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
              <input
                type="url"
                value={form.videoUrl}
                onChange={(e) => handleChange('videoUrl', e.target.value)}
                placeholder="Video URL (e.g. /videos/product-showcase.mp4 or https://...)"
                className={inputClass}
              />
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium cursor-pointer hover:bg-muted transition-colors whitespace-nowrap">
                {uploadingVideo ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {uploadingVideo ? 'Uploading...' : 'Upload Video'}
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    uploadVideo(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Video Duration</label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => handleChange('duration', e.target.value)}
                  placeholder="e.g. 0:45"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Card Thumbnail URL</label>
                <input
                  type="text"
                  value={form.thumbnail}
                  onChange={(e) => handleChange('thumbnail', e.target.value)}
                  placeholder="Leave empty to use the first photo"
                  className={inputClass}
                />
              </div>
            </div>
            {form.videoUrl && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-slate-50 border border-border rounded-xl px-3 py-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Video set: {form.videoUrl}</span>
                <button
                  type="button"
                  onClick={() => handleChange('videoUrl', '')}
                  className="ml-auto text-muted-foreground hover:text-red-600"
                  title="Remove video"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Images */}
          <div className="rounded-2xl border border-border p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Images className="w-4 h-4 text-primary" /> Design Images ({form.images.length})
              </div>
              <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-slate-50 border border-border rounded-xl text-xs font-semibold cursor-pointer hover:bg-muted transition-colors">
                {uploadingImages ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingImages ? 'Uploading...' : 'Upload Images'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    uploadImages(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addImageUrl();
                  }
                }}
                placeholder="Paste image URL (e.g. /images/products/ug-image-1.jpg)"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Add Image
              </button>
            </div>

            {form.images.length === 0 ? (
              <p className="text-xs text-muted-foreground bg-slate-50 border border-border rounded-xl p-4 text-center">
                No design images yet. Paste an image URL or upload images above.
              </p>
            ) : (
              <div className="space-y-2">
                {form.images.map((imageUrl, index) => (
                  <div
                    key={`${imageUrl}-${index}`}
                    className="flex items-center gap-3 bg-slate-50 border border-border rounded-xl p-2.5"
                  >
                    <img
                      src={imageUrl}
                      alt={`Design ${index + 1}`}
                      className="w-14 h-14 rounded-lg object-cover border border-border bg-white shrink-0"
                    />
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => {
                        const value = e.target.value;
                        setForm((prev) => {
                          const nextImages = [...prev.images];
                          const oldValue = nextImages[index];
                          nextImages[index] = value;
                          return {
                            ...prev,
                            images: nextImages,
                            thumbnail: prev.thumbnail === oldValue ? value : prev.thumbnail,
                          };
                        });
                      }}
                      className="flex-1 min-w-0 px-3 py-2 border border-border rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white rounded-lg disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === form.images.length - 1}
                        className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white rounded-lg disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Remove image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Stock & Visibility */}
        <section className="space-y-4 border-t border-border pt-5">
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider text-primary">
            Stock &amp; Visibility
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Stock Quantity *</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => handleChange('stock', e.target.value)}
                className={inputClass}
              />
              <p className="text-[11px] text-muted-foreground mt-1">Available bales or units.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Low Stock Alert At</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={(e) => handleChange('lowStockThreshold', e.target.value)}
                className={inputClass}
              />
              <p className="text-[11px] text-muted-foreground mt-1">Show a low stock warning below this level.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Publish Status</label>
              <select
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className={inputClass}
              >
                <option value="published">Published (visible on website)</option>
                <option value="draft">Draft (hidden from website)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Display Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => handleChange('sortOrder', e.target.value)}
                className={inputClass}
              />
              <label className="inline-flex items-center gap-2 mt-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => handleChange('featured', e.target.checked)}
                  className="rounded border-border"
                />
                Featured product
              </label>
            </div>
          </div>

          <div className="rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-xs text-muted-foreground flex items-start gap-2">
            <Package className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              To reduce stock for an order or add new stock later, use the <strong>Stock / Orders</strong> button on
              the product card. Every change is saved in stock history.
            </span>
          </div>
        </section>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 border border-border text-sm font-medium rounded-xl hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm text-primary font-medium">
              <CheckCircle className="w-4 h-4" /> Saved successfully
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
