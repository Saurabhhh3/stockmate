import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import {
  LOW_STOCK_THRESHOLD,
  formatCurrency,
  getStockBadge,
} from '../utils/format';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stockQty: '',
};

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Add / Edit modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/products');
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load inventory products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return ['ALL', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.sku?.toLowerCase().includes(query) ||
        product.category?.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === 'ALL' || product.category === categoryFilter;

      const matchesStock =
        !lowStockOnly || Number(product.stockQty) < LOW_STOCK_THRESHOLD;

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchTerm, categoryFilter, lowStockOnly]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name ?? '',
      sku: product.sku ?? '',
      category: product.category ?? '',
      price: product.price ?? '',
      stockQty: product.stockQty ?? '',
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormModalOpen(false);
    setEditingProduct(null);
    setFormError('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const priceNum = Number(form.price);
    const stockNum = Number(form.stockQty);

    if (!form.name.trim() || !form.sku.trim() || !form.category.trim()) {
      setFormError('Name, SKU, and Category are required.');
      return;
    }
    if (form.price === '' || Number.isNaN(priceNum) || priceNum < 0) {
      setFormError('Price must be a valid non-negative number.');
      return;
    }
    if (
      form.stockQty === '' ||
      !Number.isInteger(stockNum) ||
      stockNum < 0
    ) {
      setFormError('Stock quantity must be a whole number of 0 or greater.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category.trim(),
      price: priceNum,
      stockQty: stockNum,
    };

    setSubmitting(true);
    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
        showToast(`Updated "${payload.name}" successfully.`);
      } else {
        await api.post('/products', payload);
        showToast(`Added "${payload.name}" to inventory.`);
      }
      setFormModalOpen(false);
      setEditingProduct(null);
      await fetchProducts();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Unable to save product.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (product) => {
    setDeleteTarget(product);
    setDeleteError('');
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await fetchProducts();
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(
          err,
          'Could not delete this product. It may be referenced by existing orders.'
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Search, filter, add, edit, and manage stock quantities across your catalog.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchProducts}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button type="button" onClick={openAddModal} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name, SKU, or category..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field sm:w-48"
              aria-label="Filter by category"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat} className="bg-surface-900 text-slate-100">
                  {cat === 'ALL' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-surface-950/60 px-3.5 py-2.5 text-sm text-slate-300 transition hover:border-amber-500/40">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-surface-900 text-teal-500 focus:ring-teal-400/50"
              />
              <span className="whitespace-nowrap">Low stock only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <p className="flex-1">{error}</p>
        </div>
      )}

      {/* Products Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 bg-surface-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-3.5">Product</th>
                <th className="px-6 py-3.5">SKU</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5 text-right">Price</th>
                <th className="px-6 py-3.5 text-right">Stock</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4">
                      <div className="h-4 w-48 animate-pulse rounded bg-slate-800" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-800" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-20 animate-pulse rounded bg-slate-800" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-800" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="ml-auto h-4 w-10 animate-pulse rounded bg-slate-800" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-6 w-20 animate-pulse rounded-full bg-slate-800" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="ml-auto h-8 w-20 animate-pulse rounded-lg bg-slate-800" />
                    </td>
                  </tr>
                ))
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-200">No products found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try adjusting your search or filters, or add a new product.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const badge = getStockBadge(product.stockQty);
                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-surface-800/40"
                    >
                      <td className="px-6 py-4 font-semibold text-white">
                        {product.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-sky-300">
                        {product.sku}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-lg border border-slate-700/80 bg-surface-800/80 px-2.5 py-1 text-xs font-medium text-slate-300">
                          {product.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-200">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-white">
                        {product.stockQty}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="rounded-lg border border-transparent p-2 text-slate-400 transition hover:border-sky-500/30 hover:bg-sky-500/10 hover:text-sky-300"
                            title="Edit product"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(product)}
                            className="rounded-lg border border-transparent p-2 text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && (
          <div className="flex items-center justify-between border-t border-slate-800/80 bg-surface-950/30 px-6 py-3 text-xs text-slate-400">
            <span>
              Showing <strong className="text-slate-200">{filteredProducts.length}</strong> of{' '}
              <strong className="text-slate-200">{products.length}</strong> products
            </span>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={closeFormModal}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        subtitle={
          editingProduct
            ? `Update details for SKU ${editingProduct.sku}`
            : 'Fill in the product details to add it to your inventory.'
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-sm text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="prod-name" className="label-text">
              Product Name
            </label>
            <input
              id="prod-name"
              type="text"
              required
              maxLength={150}
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Mechanical Gaming Keyboard"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-sku" className="label-text">
                SKU
              </label>
              <input
                id="prod-sku"
                type="text"
                required
                maxLength={64}
                value={form.sku}
                onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value }))}
                placeholder="e.g. KB-MEC-101"
                className="input-field font-mono"
              />
            </div>

            <div>
              <label htmlFor="prod-category" className="label-text">
                Category
              </label>
              <input
                id="prod-category"
                type="text"
                required
                maxLength={80}
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="e.g. Peripherals"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-price" className="label-text">
                Unit Price ($)
              </label>
              <input
                id="prod-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="0.00"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="prod-stock" className="label-text">
                Stock Quantity
              </label>
              <input
                id="prod-stock"
                type="number"
                required
                min="0"
                step="1"
                value={form.stockQty}
                onChange={(e) => setForm((prev) => ({ ...prev, stockQty: e.target.value }))}
                placeholder="0"
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeFormModal}
              disabled={submitting}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Saving...'
                : editingProduct
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={closeDeleteModal}
        title="Delete Product"
        subtitle="This action cannot be undone."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-sm text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{deleteError}</span>
            </div>
          )}

          <p className="text-sm text-slate-300">
            Are you sure you want to remove{' '}
            <strong className="text-white">{deleteTarget?.name}</strong> (SKU:{' '}
            <span className="font-mono text-sky-300">{deleteTarget?.sku}</span>) from
            your inventory?
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={deleting}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={deleting}
              className="btn-danger"
            >
              {deleting ? 'Deleting...' : 'Delete Product'}
            </button>
          </div>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
