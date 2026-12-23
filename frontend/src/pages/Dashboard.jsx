import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Package,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import {
  LOW_STOCK_THRESHOLD,
  formatCurrency,
  formatDateTime,
  getOrderStatusStyle,
  getStockBadge,
} from '../utils/format';

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productsRes, ordersRes, lowStockRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
        api.get(`/products/low-stock?threshold=${LOW_STOCK_THRESHOLD}`),
      ]);
      setProducts(Array.isArray(productsRes.data) ? productsRes.data : []);
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setLowStock(Array.isArray(lowStockRes.data) ? lowStockRes.data : []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const statCards = [
    {
      label: 'Total Products',
      value: products.length,
      helper: 'Active SKUs in catalog',
      icon: Package,
      accent: 'from-sky-500/20 to-sky-500/5 border-sky-500/30 text-sky-300',
      iconBg: 'bg-sky-500/15 text-sky-300',
    },
    {
      label: 'Total Orders',
      value: orders.length,
      helper: 'Placed, shipped & cancelled',
      icon: ShoppingCart,
      accent: 'from-teal-500/20 to-teal-500/5 border-teal-500/30 text-teal-300',
      iconBg: 'bg-teal-500/15 text-teal-300',
    },
    {
      label: 'Low-Stock Count',
      value: lowStock.length,
      helper: `Items below ${LOW_STOCK_THRESHOLD} units`,
      icon: AlertTriangle,
      accent:
        lowStock.length > 0
          ? 'from-amber-500/20 to-amber-500/5 border-amber-500/30 text-amber-300'
          : 'from-teal-500/20 to-teal-500/5 border-teal-500/30 text-teal-300',
      iconBg:
        lowStock.length > 0
          ? 'bg-amber-500/15 text-amber-300'
          : 'bg-teal-500/15 text-teal-300',
    },
  ];

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time snapshot of your inventory levels and order activity.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/orders" className="btn-primary">
            <ShoppingCart className="h-4 w-4" />
            New Order
          </Link>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div className="flex-1">
            <p className="font-medium">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            className="text-xs font-semibold text-rose-200 underline underline-offset-2 hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map(({ label, value, helper, icon: Icon, accent, iconBg }) => (
          <div
            key={label}
            className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 backdrop-blur-md transition hover:-translate-y-0.5 ${accent}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                {loading ? (
                  <div className="mt-3 h-9 w-20 animate-pulse rounded-lg bg-slate-800/80" />
                ) : (
                  <p className="mt-2 text-4xl font-bold tracking-tight text-white">
                    {value}
                  </p>
                )}
                <p className="mt-1.5 text-xs text-slate-400">{helper}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Low-Stock Alerts & Recent Orders */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Low-Stock Alerts */}
        <section className="card xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Low-Stock Alerts</h2>
                <p className="text-xs text-slate-400">
                  Products with fewer than {LOW_STOCK_THRESHOLD} units remaining
                </p>
              </div>
            </div>
            <Link
              to="/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300 transition hover:text-teal-200"
            >
              Manage Inventory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/70">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between px-6 py-4">
                  <div className="space-y-2">
                    <div className="h-4 w-44 animate-pulse rounded bg-slate-800" />
                    <div className="h-3 w-28 animate-pulse rounded bg-slate-800/70" />
                  </div>
                  <div className="h-6 w-20 animate-pulse rounded-full bg-slate-800" />
                </div>
              ))
            ) : lowStock.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-500/15 text-teal-300">
                  <Package className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-200">All stocked up!</p>
                <p className="mt-1 text-xs text-slate-400">
                  No products are currently below the {LOW_STOCK_THRESHOLD}-unit threshold.
                </p>
              </div>
            ) : (
              lowStock.map((product) => {
                const badge = getStockBadge(product.stockQty);
                return (
                  <div
                    key={product.id}
                    className="flex flex-col gap-3 px-6 py-4 transition hover:bg-surface-800/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {product.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span className="font-mono text-sky-300/90">{product.sku}</span>
                        <span>•</span>
                        <span>{product.category}</span>
                        <span>•</span>
                        <span>{formatCurrency(product.price)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                      >
                        {product.stockQty} left
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Orders */}
        <section className="card xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">
                <ShoppingCart className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Recent Orders</h2>
                <p className="text-xs text-slate-400">Latest customer orders</p>
              </div>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300 transition hover:text-teal-200"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/70">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between px-6 py-4">
                  <div className="space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded bg-slate-800" />
                    <div className="h-3 w-24 animate-pulse rounded bg-slate-800/70" />
                  </div>
                  <div className="h-6 w-16 animate-pulse rounded-full bg-slate-800" />
                </div>
              ))
            ) : recentOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-300">No orders yet</p>
                <p className="mt-1 text-xs text-slate-400">
                  Place your first order from the Orders page.
                </p>
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-surface-800/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      #{order.id} · {order.customerName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">
                      {formatCurrency(order.totalAmount)}
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${getOrderStatusStyle(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
