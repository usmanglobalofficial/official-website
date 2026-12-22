import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { adjustStock } from '@/lib/catalogueApi';
import {
  X,
  Package,
  Plus,
  Minus,
  Loader2,
  CheckCircle,
  AlertTriangle,
  History,
  RefreshCw,
} from 'lucide-react';

export default function ProductStockModal({ product, onClose, onUpdated }) {
  const [mode, setMode] = useState('restock'); // restock | order
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [orderReference, setOrderReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [movements, setMovements] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const records = await base44.entities.StockMovement.filter({ productId: product.id }, '-created_date', 50);
      setMovements(Array.isArray(records) ? records : []);
    } catch {
      setMovements([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const currentStock = Math.max(0, Number(product.stock || 0));
  const threshold = Math.max(0, Number(product.lowStockThreshold ?? 10));
  const stockState = currentStock <= 0 ? 'out' : currentStock <= threshold ? 'low' : 'in';

  const stockSummary =
    stockState === 'out'
      ? { label: 'Out of Stock', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
      : stockState === 'low'
      ? { label: 'Low Stock', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
      : { label: 'In Stock', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Enter a quantity greater than zero.');
      return;
    }
    if (mode === 'order' && qty > currentStock) {
      setError(`Only ${currentStock} in stock. Enter ${currentStock} or less.`);
      return;
    }
    if (mode === 'order' && !orderReference.trim()) {
      setError('Add a buyer name or order reference so the stock reduction can be tracked.');
      return;
    }

    setSaving(true);
    try {
      const updated = await adjustStock(product, {
        type: mode,
        quantity: qty,
        note,
        orderReference: mode === 'order' ? orderReference : '',
      });
      onUpdated(updated);
      await loadHistory();
      setSuccess(
        mode === 'restock'
          ? `Added ${qty} to stock. New stock: ${updated.stock}.`
          : `Order recorded. ${qty} removed from stock. New stock: ${updated.stock}.`
      );
      setQuantity('');
      setNote('');
      setOrderReference('');
    } catch (err) {
      setError(err.message || 'Could not update stock. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const movementLabel = (movement) => {
    if (movement.type === 'order') return 'Order';
    if (movement.type === 'restock') return 'Restock';
    return 'Adjustment';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl border border-border shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-border p-5 flex items-start justify-between gap-4 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold font-playfair text-foreground">Stock Management</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{product.title}</p>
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
          {/* Current Stock */}
          <div className="rounded-2xl border border-border bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Current Stock
                </div>
                <div className="text-2xl font-bold font-playfair text-foreground">
                  {currentStock} <span className="text-xs font-normal text-muted-foreground">bales / units</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-1">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${stockSummary.cls}`}>
                {stockSummary.label}
              </span>
              <span className="text-[11px] text-muted-foreground">Low stock alert at {threshold}</span>
            </div>
          </div>

          {/* Mode switch */}
          <div className="grid grid-cols-2 gap-2 bg-muted/50 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setMode('restock');
                setError('');
                setSuccess('');
              }}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
                mode === 'restock'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white'
              }`}
            >
              <Plus className="w-4 h-4" /> Add Stock
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('order');
                setError('');
                setSuccess('');
              }}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
                mode === 'order'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white'
              }`}
            >
              <Minus className="w-4 h-4" /> Record Order
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'order' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Recording an order reduces the stock. Stock cannot go below zero.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Quantity {mode === 'order' ? 'Ordered *' : 'to Add *'}
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder={mode === 'order' ? 'e.g. 10' : 'e.g. 25'}
                  className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                {mode === 'order' && (
                  <p className="text-[11px] text-muted-foreground mt-1">Maximum available: {currentStock}</p>
                )}
              </div>

              {mode === 'order' ? (
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Buyer / Order Reference *
                  </label>
                  <input
                    type="text"
                    value={orderReference}
                    onChange={(e) => setOrderReference(e.target.value)}
                    placeholder="e.g. Sahel Textiles - Order #1024"
                    className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Quick Add
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[10, 25, 50, 100].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setQuantity(String(value))}
                        className="px-3 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                      >
                        +{value}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Note (optional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  mode === 'order'
                    ? 'e.g. 40ft container order, bales loaded'
                    : 'e.g. New shipment received from sorting floor'
                }
                className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-700 font-medium flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" /> {success}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-border text-sm font-medium rounded-xl hover:bg-muted transition-colors"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-60 ${
                  mode === 'order'
                    ? 'bg-slate-900 hover:bg-slate-800'
                    : 'bg-primary hover:bg-primary/90'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'order' ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {saving ? 'Saving...' : mode === 'order' ? 'Record Order & Reduce Stock' : 'Add to Stock'}
              </button>
            </div>
          </form>

          {/* Stock History */}
          <div className="border-t border-border pt-5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
                <History className="w-4 h-4 text-primary" /> Stock History
              </h4>
              <button
                type="button"
                onClick={loadHistory}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Refresh stock history"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {loadingHistory ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              </div>
            ) : movements.length === 0 ? (
              <p className="text-xs text-muted-foreground bg-slate-50 border border-border rounded-xl p-4 text-center">
                No stock changes recorded yet. Add stock or record an order to see history here.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {movements.map((movement) => {
                  const isOrder = movement.type === 'order';
                  const isAdjustment = movement.type === 'adjustment';
                  return (
                    <div
                      key={movement.id}
                      className="flex items-start justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isOrder
                                ? 'bg-rose-100 text-rose-700'
                                : isAdjustment
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {movementLabel(movement)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {movement.created_date ? new Date(movement.created_date).toLocaleString() : ''}
                          </span>
                        </div>
                        {(movement.orderReference || movement.note) && (
                          <p className="text-xs text-foreground mt-1 break-words">
                            {movement.orderReference && <span className="font-semibold">{movement.orderReference}</span>}
                            {movement.orderReference && movement.note ? ' — ' : ''}
                            {movement.note}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-bold ${
                            isOrder ? 'text-rose-600' : isAdjustment ? 'text-slate-600' : 'text-emerald-600'
                          }`}
                        >
                          {isOrder ? '-' : isAdjustment ? '±' : '+'}
                          {movement.quantity}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {movement.previousStock} → {movement.newStock}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
