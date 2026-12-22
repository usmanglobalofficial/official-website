import { base44 } from '@/api/base44Client';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from '@/lib/catalogueData';

export const DEFAULT_LOW_STOCK_THRESHOLD = 10;
export const PRODUCT_GRADES = [
  'Premium Collection',
  'Winter Collection',
  'Summer Collection',
  'Everyday Comfort',
  'Traditional Accessory',
  'Kids Collection',
];

// Bump this version to replace the whole catalogue with the defaults in catalogueData.js
const CATALOGUE_SEED_VERSION = 'drive-catalogue-2026-12';
const PRODUCTS_SEED_FLAG = 'usman_products_seed_version';
const CATEGORIES_SEED_FLAG = 'usman_categories_seed_version';

// Map old Google Drive video links to the local video copies shipped with the site.
const DRIVE_VIDEO_TO_LOCAL = {};
DEFAULT_PRODUCTS.forEach((p) => {
  const match = String(p.thumbnail || '').match(/[?&]id=([^&]+)/);
  if (match && String(p.videoUrl || '').startsWith('/videos/')) {
    DRIVE_VIDEO_TO_LOCAL[match[1]] = p.videoUrl;
  }
});

function resolveVideoUrl(url) {
  const driveMatch = String(url || '').match(/(?:[?&]id=|\/file\/d\/)([A-Za-z0-9_-]{20,})/);
  return (driveMatch && DRIVE_VIDEO_TO_LOCAL[driveMatch[1]]) || url;
}

const readSeedVersion = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeSeedVersion = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
};

export function generateSlug(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export function normalizeCategory(record = {}, index = 0) {
  return {
    ...record,
    id: record.id || `category-${index}`,
    label: record.label || record.name || 'Untitled Category',
    badge: record.badge || '',
    tagline: record.tagline || '',
    baleRange: record.baleRange || record.bale_range || '',
    sortOrder: Number(record.sortOrder ?? record.sort_order ?? index),
  };
}

export function normalizeProduct(record = {}, index = 0) {
  const images = Array.isArray(record.images) ? record.images.filter(Boolean) : [];
  const features = Array.isArray(record.features) ? record.features.filter(Boolean) : [];
  const rawStock = Number(record.stock ?? record.quantity ?? 0);
  const stock = Number.isFinite(rawStock) ? Math.max(0, Math.floor(rawStock)) : 0;
  const rawThreshold = Number(record.lowStockThreshold ?? record.low_stock_threshold ?? DEFAULT_LOW_STOCK_THRESHOLD);
  const lowStockThreshold = Number.isFinite(rawThreshold) ? Math.max(0, Math.floor(rawThreshold)) : DEFAULT_LOW_STOCK_THRESHOLD;

  return {
    ...record,
    id: record.id || `product-${index}`,
    title: record.title || 'Untitled Product',
    slug: record.slug || generateSlug(record.title || ''),
    categoryId: record.categoryId || record.category_id || '',
    grade: record.grade || '',
    baleWeight: record.baleWeight || record.bale_weight || '',
    pieceCount: record.pieceCount || record.piece_count || '',
    origin: record.origin || '',
    description: record.description || '',
    features,
    videoUrl: record.videoUrl || record.video_url || '',
    images,
    thumbnail: record.thumbnail || record.thumbnail_url || images[0] || '',
    duration: record.duration || '',
    location: record.location || '',
    stock,
    lowStockThreshold,
    status: record.status === 'draft' ? 'draft' : 'published',
    featured: !!record.featured,
    sortOrder: Number(record.sortOrder ?? record.sort_order ?? index),
  };
}

function buildDefaultCategories() {
  return DEFAULT_CATEGORIES.map((c, i) => normalizeCategory({ ...c, sortOrder: i }, i));
}

function buildDefaultProducts() {
  return DEFAULT_PRODUCTS.map((p, i) =>
    normalizeProduct(
      {
        ...p,
        stock: 35 + ((i * 9) % 40),
        lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
        status: 'published',
        featured: i < 3,
        sortOrder: i,
      },
      i
    )
  );
}

export function getStockState(product) {
  const stock = Math.max(0, Number(product?.stock || 0));
  const threshold = Math.max(0, Number(product?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD));
  if (stock <= 0) return 'out';
  if (stock <= threshold) return 'low';
  return 'in';
}

// Remove every old product, category and stock record, then load the current defaults.
async function resetCatalogueToDefaults() {
  // Clear old stock history
  try {
    const movements = await base44.entities.StockMovement.list('-created_date', 1000);
    for (const movement of Array.isArray(movements) ? movements : []) {
      try {
        await base44.entities.StockMovement.delete(movement.id);
      } catch {
        // ignore single record errors
      }
    }
  } catch {
    // ignore
  }

  // Delete all old products
  try {
    const oldProducts = await base44.entities.Product.list('-created_date', 1000);
    for (const product of Array.isArray(oldProducts) ? oldProducts : []) {
      try {
        await base44.entities.Product.delete(product.id);
      } catch {
        // ignore single record errors
      }
    }
  } catch {
    // ignore
  }

  // Delete all old categories
  try {
    const oldCategories = await base44.entities.ProductCategory.list('sortOrder', 500);
    for (const category of Array.isArray(oldCategories) ? oldCategories : []) {
      try {
        await base44.entities.ProductCategory.delete(category.id);
      } catch {
        // ignore single record errors
      }
    }
  } catch {
    // ignore
  }

  // Create the new categories and map default ids to the saved record ids
  const categoryIdMap = {};
  const nextCategories = [];
  const defaultCategories = buildDefaultCategories();
  for (let i = 0; i < defaultCategories.length; i += 1) {
    const cat = defaultCategories[i];
    const { id, ...payload } = cat;
    try {
      const created = await base44.entities.ProductCategory.create(payload);
      const normalized = normalizeCategory(created, i);
      categoryIdMap[id] = normalized.id;
      nextCategories.push(normalized);
    } catch (err) {
      console.error('Category seed failed:', err);
    }
  }

  // Create the new products. Reverse order so newest-first sorting shows Drive order.
  const nextProducts = [];
  const defaultProducts = buildDefaultProducts();
  for (let i = defaultProducts.length - 1; i >= 0; i -= 1) {
    const prod = defaultProducts[i];
    const { id, ...payload } = prod;
    const mappedCategoryId = categoryIdMap[payload.categoryId] || nextCategories[0]?.id || payload.categoryId;
    try {
      const created = await base44.entities.Product.create({ ...payload, categoryId: mappedCategoryId });
      nextProducts.push(normalizeProduct(created, i));
    } catch (err) {
      console.error('Product seed failed:', err);
    }
  }

  nextProducts.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  if (nextCategories.length === 0 || nextProducts.length === 0) {
    throw new Error('Could not load the new catalogue defaults.');
  }

  writeSeedVersion(CATEGORIES_SEED_FLAG, CATALOGUE_SEED_VERSION);
  writeSeedVersion(PRODUCTS_SEED_FLAG, CATALOGUE_SEED_VERSION);
  try {
    localStorage.removeItem('usman_products_seeded_v1');
    localStorage.removeItem('usman_categories_seeded_v1');
  } catch {
    // ignore
  }

  return { categories: nextCategories, products: nextProducts };
}

let resetPromise = null;
function ensureCatalogueVersion() {
  if (!resetPromise) {
    resetPromise = resetCatalogueToDefaults().finally(() => {
      resetPromise = null;
    });
  }
  return resetPromise;
}

export async function loadCatalogue({ includeDrafts = false } = {}) {
  const needsReset =
    readSeedVersion(CATEGORIES_SEED_FLAG) !== CATALOGUE_SEED_VERSION ||
    readSeedVersion(PRODUCTS_SEED_FLAG) !== CATALOGUE_SEED_VERSION;

  if (needsReset) {
    const seeded = await ensureCatalogueVersion();
    return {
      categories: seeded.categories,
      products: includeDrafts ? seeded.products : seeded.products.filter((p) => p.status !== 'draft'),
    };
  }

  let categoryRecords = [];
  let productRecords = [];

  try {
    categoryRecords = await base44.entities.ProductCategory.list('sortOrder', 500);
  } catch {
    categoryRecords = [];
  }

  try {
    productRecords = await base44.entities.Product.list('-created_date', 1000);
  } catch {
    productRecords = [];
  }

  const categories = (Array.isArray(categoryRecords) ? categoryRecords : [])
    .map((c, i) => normalizeCategory(c, i))
    .sort((a, b) => {
      const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return String(a.label).localeCompare(String(b.label));
    });

  const products = (Array.isArray(productRecords) ? productRecords : [])
    .map((p, i) => normalizeProduct(p, i))
    .map((p) => ({ ...p, videoUrl: resolveVideoUrl(p.videoUrl) }));

  return {
    categories,
    products: includeDrafts ? products : products.filter((p) => p.status !== 'draft'),
  };
}

export async function logProductAudit(sectionKey, action, changes) {
  if (!changes || changes.length === 0) return;
  try {
    let userName = 'Administrator';
    try {
      const user = await base44.auth.me();
      userName = user.full_name || user.username || user.email || 'Administrator';
    } catch {
      // ignore
    }
    await base44.entities.ContentAuditLog.create({
      section_key: sectionKey,
      action,
      field_changes: JSON.stringify(changes),
      changed_by_name: userName,
    });
  } catch (err) {
    console.error('Product audit log entry failed:', err);
  }
}

export function buildProductPayload(form = {}) {
  const stockRaw = Number(form.stock);
  const thresholdRaw = Number(form.lowStockThreshold);
  const images = Array.isArray(form.images) ? form.images.map((u) => String(u).trim()).filter(Boolean) : [];
  return {
    title: String(form.title || '').trim(),
    slug: String(form.slug || generateSlug(form.title || '')).trim(),
    categoryId: form.categoryId || '',
    grade: String(form.grade || '').trim(),
    baleWeight: String(form.baleWeight || '').trim(),
    pieceCount: String(form.pieceCount || '').trim(),
    origin: String(form.origin || '').trim(),
    description: String(form.description || '').trim(),
    features: Array.isArray(form.features) ? form.features.map((f) => String(f).trim()).filter(Boolean) : [],
    videoUrl: String(form.videoUrl || '').trim(),
    images,
    thumbnail: String(form.thumbnail || '').trim() || images[0] || '',
    duration: String(form.duration || '').trim(),
    location: String(form.location || '').trim(),
    stock: Number.isFinite(stockRaw) ? Math.max(0, Math.floor(stockRaw)) : 0,
    lowStockThreshold: Number.isFinite(thresholdRaw)
      ? Math.max(0, Math.floor(thresholdRaw))
      : DEFAULT_LOW_STOCK_THRESHOLD,
    status: form.status === 'draft' ? 'draft' : 'published',
    featured: !!form.featured,
    sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
  };
}

export async function saveProduct(form, existingProduct = null) {
  const payload = buildProductPayload(form);

  if (!payload.title) throw new Error('Product title is required.');
  if (!payload.categoryId) throw new Error('Please select a category.');

  const auditFields = Object.keys(payload);
  const changes = auditFields
    .map((field) => ({
      field,
      old_value: existingProduct ? existingProduct[field] : '',
      new_value: payload[field],
    }))
    .filter((change) => {
      const oldVal = change.old_value ?? '';
      const newVal = change.new_value ?? '';
      return JSON.stringify(oldVal) !== JSON.stringify(newVal);
    });

  const saved = existingProduct?.id
    ? await base44.entities.Product.update(existingProduct.id, payload)
    : await base44.entities.Product.create(payload);

  const normalized = normalizeProduct({ ...payload, ...saved });

  if (existingProduct?.id) {
    const oldStock = Math.max(0, Number(existingProduct.stock || 0));
    if (oldStock !== normalized.stock) {
      try {
        await base44.entities.StockMovement.create({
          productId: existingProduct.id,
          productTitle: normalized.title,
          type: 'adjustment',
          quantity: Math.abs(normalized.stock - oldStock),
          previousStock: oldStock,
          newStock: normalized.stock,
          note: 'Stock edited in product form',
          orderReference: '',
        });
      } catch (err) {
        console.error('Stock adjustment log failed:', err);
      }
    }
  }

  await logProductAudit(`product:${normalized.slug || normalized.id}`, existingProduct?.id ? 'update' : 'create', changes);
  return normalized;
}

export async function deleteProduct(product) {
  await base44.entities.Product.delete(product.id);
  await logProductAudit(`product:${product.slug || product.id}`, 'delete', [
    { field: 'title', old_value: product.title, new_value: '' },
  ]);
}

export async function adjustStock(product, { type, quantity, note = '', orderReference = '' }) {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Enter a quantity greater than zero.');
  }
  if (type !== 'restock' && type !== 'order') {
    throw new Error('Invalid stock action.');
  }

  const previousStock = Math.max(0, Number(product.stock || 0));
  if (type === 'order' && qty > previousStock) {
    throw new Error(`Only ${previousStock} in stock. Cannot record an order of ${qty}.`);
  }

  const newStock = type === 'restock' ? previousStock + qty : previousStock - qty;

  const updatedRecord = await base44.entities.Product.update(product.id, { stock: newStock });
  const updatedProduct = normalizeProduct({ ...product, ...updatedRecord, stock: newStock });

  await base44.entities.StockMovement.create({
    productId: product.id,
    productTitle: product.title,
    type,
    quantity: qty,
    previousStock,
    newStock,
    note: String(note || '').trim(),
    orderReference: String(orderReference || '').trim(),
  });

  await logProductAudit(`product:${product.slug || product.id}`, 'update', [
    {
      field: type === 'order' ? 'stock (order)' : 'stock (restock)',
      old_value: String(previousStock),
      new_value: String(newStock),
    },
  ]);

  return updatedProduct;
}

export async function saveCategory(categoryForm, existingCategory = null, totalCategories = 0) {
  const label = String(categoryForm.label || '').trim();
  if (!label) throw new Error('Category name is required.');

  const payload = {
    label,
    badge: String(categoryForm.badge || '').trim(),
    tagline: String(categoryForm.tagline || '').trim(),
    baleRange: String(categoryForm.baleRange || '').trim(),
    sortOrder: existingCategory
      ? Number(existingCategory.sortOrder ?? 0)
      : Math.max(0, Number(totalCategories) || 0),
  };

  const saved = existingCategory?.id
    ? await base44.entities.ProductCategory.update(existingCategory.id, payload)
    : await base44.entities.ProductCategory.create(payload);

  await logProductAudit(`category:${saved.id}`, existingCategory?.id ? 'update' : 'create', [
    { field: 'label', old_value: existingCategory?.label || '', new_value: label },
  ]);

  return normalizeCategory({ ...payload, ...saved });
}

export async function deleteCategory(category) {
  await base44.entities.ProductCategory.delete(category.id);
  await logProductAudit(`category:${category.id}`, 'delete', [
    { field: 'label', old_value: category.label, new_value: '' },
  ]);
}
