import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import Toast from '../components/Toast';
import {
  ORDER_STATUSES,
  formatCurrency,
  formatDateTime,
  getOrderStatusStyle,
} from '../utils/format';

function createEmptyItem() {
  return { productId: '', quantity: 1 };
}

export default function Orders() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Order form state
  const [customerName, setCustomerName] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Per-row status update state
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [productsRes, ordersRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
      ]);
      setProducts(Array.isArray(productsRes.data) ? productsRes.data : []);
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Failed to load orders and products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const productMap = useMemo(() => {
    const map = new Map();
    for (const product of products) {
      map.set(String(product.id), product);
    }
    return map;
  }, [products]);

  const orderCalculation = useMemo(() => {
    let total = 0;
    const requestedByProduct = new Map();

    for (const item of items) {
      if (!item.productId) continue;
      const qty = Number(item.quantity) || 0;
      const product = productMap.get(String(item.productId));
      if (product && qty > 0) {
        total += Number(product.price) * qty;
        requestedByProduct.set(
          String(item.productId),
          (requestedByProduct.get(String(item.productId)) || 0) + qty
        );
      }
    }

    const stockWarnings = [];
    for (const [prodId, reqQty] of requestedByProduct.entries()) {
      const product = productMap.get(prodId);
      if (product && reqQty > Number(product.stockQty)) {
        stockWarnings.push(
          `${product.name}: requested ${reqQty}, only ${product.stockQty} available`
        );
      }
    }

    return { total, stockWarnings };
  }, [items, productMap]);

  const handleItemChange = (index, field, value) => {
    setFormError('');
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const handleSubmitOrder = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!customerName.trim()) {
      setFormError('Please enter a customer name.');
      return;
    }

    const validItems = items
      .filter((item) => item.productId !== '')
      .map((item) => ({
        productId: Number(item.productId),
        quantity: Number(item.quantity),
      }));

    if (validItems.length === 0) {
      setFormError('Please select at least one product.');
      return;
    }

    if (validItems.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
      setFormError('Each item quantity must be a whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/orders', {
        customerName: customerName.trim(),
        items: validItems,
      });
      const created = response.data;
      showToast(
        `Order #${created.id} placed for ${created.customerName} (${formatCurrency(
          created.totalAmount
        )}).`
      );
      setCustomerName('');
      setItems([createEmptyItem()]);
      await fetchData();
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, 'Unable to place order. Please check stock availability.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const response = await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      const updated = response.data;
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? updated : order))
      );
      // Refresh products so stock reflects cancellation/reopen changes
      const productsRes = await api.get('/products');
      if (Array.isArray(productsRes.data)) {
        setProducts(productsRes.data);
      }
      showToast(`Order #${orderId} status updated to ${newStatus}.`);
    } catch (err) {
      showToast(
        getApiErrorMessage(err, `Failed to update status for order #${orderId}.`),
        'error'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create new customer orders with automatic stock validation and manage fulfillment statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Load Error */}
      {loadError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <p className="flex-1">{loadError}</p>
        </div>
      )}

      {/* Main Grid: Place New Order + Orders History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Place New Order Form */}
        <section className="card h-fit xl:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-6 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Place New Order</h2>
              <p className="text-xs text-slate-400">
                Totals calculate automatically from catalog prices
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitOrder} className="space-y-5 p-6">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-3 text-sm text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span className="leading-snug">{formError}</span>
              </div>
            )}

            <div>
              <label htmlFor="customer-name" className="label-text">
                Customer Name
              </label>
              <input
                id="customer-name"
                type="text"
                required
                maxLength={150}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setFormError('');
                }}
                placeholder="e.g. Alex Rivera"
                className="input-field"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="label-text mb-0">Order Items</span>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-teal-300 transition hover:bg-teal-500/10 hover:text-teal-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item
                </button>
              </div>

              {items.map((item, index) => {
                const selectedProduct = item.productId
                  ? productMap.get(String(item.productId))
                  : null;
                const lineQty = Number(item.quantity) || 0;
                const lineTotal = selectedProduct
                  ? Number(selectedProduct.price) * Math.max(lineQty, 0)
                  : 0;
                const overStock =
                  selectedProduct && lineQty > Number(selectedProduct.stockQty);

                return (
                  <div
                    key={index}
                    className={`rounded-xl border p-3.5 transition ${
                      overStock
                        ? 'border-amber-500/40 bg-amber-950/20'
                        : 'border-slate-800 bg-surface-950/50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <select
                          value={item.productId}
                          onChange={(e) =>
                            handleItemChange(index, 'productId', e.target.value)
                          }
                          className="input-field"
                          aria-label={`Select product for item ${index + 1}`}
                        >
                          <option value="" className="bg-surface-900 text-slate-400">
                            Select a product...
                          </option>
                          {products.map((product) => (
                            <option
                              key={product.id}
                              value={product.id}
                              className="bg-surface-900 text-slate-100"
                            >
                              {product.name} — {formatCurrency(product.price)} ({product.stockQty}{' '}
                              in stock)
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`qty-${index}`}
                              className="text-xs font-medium text-slate-400"
                            >
                              Qty
                            </label>
                            <input
                              id={`qty-${index}`}
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemChange(index, 'quantity', e.target.value)
                              }
                              className="input-field w-20 py-1.5 text-center"
                            />
                          </div>

                          <div className="text-right">
                            {selectedProduct && (
                              <p
                                className={`text-[11px] font-medium ${
                                  overStock ? 'text-amber-300' : 'text-slate-400'
                                }`}
                              >
                                {selectedProduct.stockQty} available
                              </p>
                            )}
                            <p className="text-sm font-semibold text-white">
                              {formatCurrency(lineTotal)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="mt-1 rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                          title="Remove item"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {orderCalculation.stockWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
                <p className="font-semibold text-amber-300">Insufficient stock warning</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {orderCalculation.stockWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Total Summary */}
            <div className="flex items-center justify-between rounded-xl border border-sky-500/20 bg-gradient-to-r from-sky-500/10 to-teal-500/10 px-4 py-3.5">
              <span className="text-sm font-medium text-slate-300">Estimated Total</span>
              <span className="text-2xl font-bold tracking-tight text-white">
                {formatCurrency(orderCalculation.total)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || loading}
              className="btn-primary w-full"
            >
              <ShoppingCart className="h-4 w-4" />
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </section>

        {/* Orders History Table */}
        <section className="card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-white">Orders History</h2>
              <p className="text-xs text-slate-400">
                Update order statuses directly from the table
              </p>
            </div>
            <span className="rounded-full border border-slate-700/80 bg-surface-800 px-3 py-1 text-xs font-semibold text-slate-300">
              {orders.length} total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 bg-surface-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer &amp; Items</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index}>
                      <td className="px-5 py-4">
                        <div className="h-4 w-16 animate-pulse rounded bg-slate-800" />
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          <div className="h-4 w-36 animate-pulse rounded bg-slate-800" />
                          <div className="h-3 w-48 animate-pulse rounded bg-slate-800/70" />
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-800" />
                      </td>
                      <td className="px-5 py-4">
                        <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-800" />
                      </td>
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-200">No orders yet</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Use the form on the left to place your first order.
                      </p>
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id}
                      className="align-top transition hover:bg-surface-800/40"
                    >
                      <td className="px-5 py-4">
                        <span className="font-mono text-sm font-semibold text-sky-300">
                          #{order.id}
                        </span>
                        <p className="mt-1 whitespace-nowrap text-[11px] text-slate-400">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{order.customerName}</p>
                        <ul className="mt-1.5 space-y-1">
                          {(order.items || []).map((item) => (
                            <li
                              key={item.id ?? `${order.id}-${item.productId}`}
                              className="text-xs text-slate-400"
                            >
                              <span className="font-semibold text-slate-200">
                                {item.quantity}×
                              </span>{' '}
                              {item.productName}{' '}
                              <span className="text-slate-500">
                                ({formatCurrency(item.unitPrice)})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-white">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={order.status}
                          disabled={updatingOrderId === order.id}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          aria-label={`Update status for order #${order.id}`}
                          className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide transition focus:outline-none focus:ring-2 focus:ring-teal-400/50 disabled:cursor-wait disabled:opacity-60 ${getOrderStatusStyle(
                            order.status
                          )} bg-surface-950/90`}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option
                              key={status}
                              value={status}
                              className="bg-surface-900 text-slate-100"
                            >
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
