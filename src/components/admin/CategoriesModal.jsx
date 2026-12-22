import { useMemo, useState } from 'react';
import { saveCategory, deleteCategory } from '@/lib/catalogueApi';
import { X, Plus, Pencil, Trash2, Loader2, Layers, CheckCircle, AlertTriangle } from 'lucide-react';

const EMPTY_FORM = {
  label: '',
  badge: '',
  tagline: '',
  baleRange: '',
};

export default function CategoriesModal({ categories, products, onClose, onChanged }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const productCounts = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.categoryId] = (map[p.categoryId] || 0) + 1;
    });
    return map;
  }, [products]);

  const startEdit = (category) => {
    setEditingId(category.id);
    setForm({
      label: category.label || '',
      badge: category.badge || '',
      tagline: category.tagline || '',
      baleRange: category.baleRange || '',
    });
    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setSuccess('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.label.trim()) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    try {
      const existing = editingId ? categories.find((c) => c.id === editingId) : null;
      await saveCategory(form, existing, categories.length);
      await onChanged();
      resetForm();
      setSuccess(existing ? 'Category updated.' : 'Category added.');
    } catch (err) {
      setError(err.message || 'Could not save category. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    setError('');
    setSuccess('');
    const count = productCounts[category.id] || 0;
    if (count > 0) {
      setError(`"${category.label}" has ${count} product${count === 1 ? '' : 's'}. Move or delete those products first.`);
      return;
    }
    if (!confirm(`Delete category "${category.label}"?`)) return;
    try {
      await deleteCategory(category);
      await onChanged();
      if (editingId === category.id) resetForm();
      setSuccess('Category deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete category. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl border border-border shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-border p-5 flex items-start justify-between gap-4 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold font-playfair text-foreground">Manage Categories</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Add, edit or remove product categories. Categories appear in the catalogue filters.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Add / Edit form */}
          <form onSubmit={handleSave} className="rounded-2xl border border-border bg-slate-50 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
                {editingId ? <Pencil className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4 text-primary" />}
                {editingId ? 'Edit Category' : 'Add New Category'}
              </h4>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-muted-foreground hover:text-foreground font-medium"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Category Name *</label>
                <input
                  type="text"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="e.g. Winter Outerwear & Knit"
                  className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Badge Text</label>
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="e.g. Export Grade A"
                  className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">Bale Range</label>
                <input
                  type="text"
                  value={form.baleRange}
                  onChange={(e) => setForm({ ...form, baleRange: e.target.value })}
                  placeholder="e.g. 45kg / 55kg bales"
                  className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-foreground mb-1.5">Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="Short description shown for this category"
                  className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-medium flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-700 font-medium flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" /> {success}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={saving || !form.label.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
              </button>
            </div>
          </form>

          {/* Category List */}
          <div>
            <h4 className="text-sm font-bold text-foreground mb-3 inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" /> Existing Categories ({categories.length})
            </h4>

            {categories.length === 0 ? (
              <p className="text-xs text-muted-foreground bg-slate-50 border border-border rounded-xl p-4 text-center">
                No categories yet. Add your first category above.
              </p>
            ) : (
              <div className="space-y-2">
                {categories.map((category) => {
                  const count = productCounts[category.id] || 0;
                  return (
                    <div
                      key={category.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-border rounded-xl px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{category.label}</span>
                          {category.badge && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                              {category.badge}
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground">
                            {count} product{count === 1 ? '' : 's'}
                          </span>
                        </div>
                        {category.tagline && (
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{category.tagline}</p>
                        )}
                        {category.baleRange && (
                          <p className="text-[11px] text-muted-foreground">Bale range: {category.baleRange}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEdit(category)}
                          className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                          title="Edit category"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(category)}
                          className="p-2 text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title={count > 0 ? 'Remove products first' : 'Delete category'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-border text-sm font-medium rounded-xl hover:bg-muted transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
