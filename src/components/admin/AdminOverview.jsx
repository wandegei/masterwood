import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, ClipboardList, MessageSquare, RefreshCw, ShoppingBag } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminSection } from './fields';
import { formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const ACTIVE_REQUESTS = ['new', 'reviewing', 'quoted', 'accepted', 'in_production', 'ready'];
const CLOSED_REQUESTS = ['completed', 'declined', 'closed'];

const ORDER_LABELS = {
  pending: 'Received',
  confirmed: 'Confirmed',
  in_production: 'In production',
  ready: 'Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const REQUEST_LABELS = {
  new: 'New',
  reviewing: 'Reviewing',
  quoted: 'Quoted',
  accepted: 'Accepted',
  in_production: 'In production',
  ready: 'Ready',
  completed: 'Completed',
  declined: 'Declined',
  closed: 'Closed',
};

export default function AdminOverview({ onOpenTab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orders, requests, enquiries, products] = await Promise.all([
        base44.entities.Order.list({ sort: '-created_date', limit: 200 }),
        base44.entities.CustomRequest.list({ sort: '-created_date', limit: 200 }),
        base44.entities.Enquiry.list({ sort: '-created_date', limit: 200 }),
        base44.entities.Product.list({ sort: '-created_date', limit: 200 }),
      ]);
      setData({
        orders: asArray(orders),
        requests: asArray(requests),
        enquiries: asArray(enquiries),
        products: asArray(products),
      });
    } catch (loadError) {
      setError(loadError?.message || 'The workshop summary could not be loaded. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const summary = useMemo(() => {
    if (!data) return null;
    const activeOrders = data.orders.filter((order) => !['delivered', 'cancelled'].includes(order.status || 'pending'));
    const awaitingPayment = data.orders.filter((order) => order.payment_status === 'awaiting_payment');
    const openRequests = data.requests.filter((request) => !CLOSED_REQUESTS.includes(request.status || 'new'));
    const waitingRequests = data.requests.filter((request) => ['new', 'reviewing'].includes(request.status || 'new'));
    const newEnquiries = data.enquiries.filter((enquiry) => (enquiry.status || 'new') === 'new');
    const paidValue = data.orders
      .filter((order) => order.payment_status === 'paid')
      .reduce((sum, order) => sum + (Number(order.total_ugx) || 0), 0);

    const activity = [
      ...data.orders.map((item) => ({
        id: `order-${item.id}`,
        date: item.created_date,
        title: item.customer_name || 'Customer order',
        detail: item.order_ref || 'Order',
        status: ORDER_LABELS[item.status || 'pending'] || item.status || 'Received',
        tab: 'orders',
        kind: 'Order',
      })),
      ...data.requests.map((item) => ({
        id: `request-${item.id}`,
        date: item.created_date,
        title: item.name || 'Customer request',
        detail: item.request_ref || item.project_type || 'Custom furniture request',
        status: REQUEST_LABELS[item.status || 'new'] || item.status || 'New',
        tab: 'requests',
        kind: 'Custom request',
      })),
      ...data.enquiries.map((item) => ({
        id: `enquiry-${item.id}`,
        date: item.created_date,
        title: item.name || 'Customer enquiry',
        detail: item.subject || 'Website message',
        status: (item.status || 'new') === 'new' ? 'New' : item.status,
        tab: 'enquiries',
        kind: 'Enquiry',
      })),
    ].sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()).slice(0, 6);

    const attention = [
      ...waitingRequests.slice(0, 4).map((item) => ({
        id: `request-${item.id}`,
        title: item.name || 'Customer request',
        detail: item.project_type || item.request_ref || 'Custom furniture request',
        status: REQUEST_LABELS[item.status || 'new'] || 'New',
        tab: 'requests',
      })),
      ...newEnquiries.slice(0, 4).map((item) => ({
        id: `enquiry-${item.id}`,
        title: item.name || 'Customer enquiry',
        detail: item.subject || item.message || 'Website message',
        status: 'New enquiry',
        tab: 'enquiries',
      })),
      ...data.orders.filter((item) => (item.status || 'pending') === 'pending').slice(0, 4).map((item) => ({
        id: `order-${item.id}`,
        title: item.customer_name || 'Customer order',
        detail: item.order_ref || 'Order received',
        status: 'Order received',
        tab: 'orders',
      })),
    ].slice(0, 8);

    return {
      activeOrders: activeOrders.length,
      awaitingPayment: awaitingPayment.length,
      openRequests: openRequests.length,
      waitingRequests: waitingRequests.length,
      newEnquiries: newEnquiries.length,
      paidValue,
      activity,
      attention,
    };
  }, [data]);

  const stats = data && summary ? [
    { label: 'Active orders', value: summary.activeOrders, note: `${summary.awaitingPayment} awaiting payment`, tab: 'orders' },
    { label: 'Open custom requests', value: summary.openRequests, note: `${summary.waitingRequests} new or reviewing`, tab: 'requests' },
    { label: 'New enquiries', value: summary.newEnquiries, note: `${data.enquiries.length} enquiries in recent records`, tab: 'enquiries' },
    { label: 'Paid order value', value: formatUGX(summary.paidValue), note: 'Orders marked paid only', tab: 'orders' },
  ] : [];

  return (
    <div className="space-y-5">
      <AdminSection
        title="Workshop overview"
        description="A live snapshot of orders, customer requests and enquiries for Woodline Interiors."
        aside={
          <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      >
        {error && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>
            <button type="button" onClick={load} className="underline underline-offset-2">Try again</button>
          </div>
        )}

        {!data && loading && <p className="py-8 text-center text-sm text-forest/50">Loading the workshop summary…</p>}

        {data && summary && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <button key={stat.label} type="button" onClick={() => onOpenTab(stat.tab)} className="border border-wood/25 bg-ivory/50 p-4 text-left transition-colors hover:border-forest/40">
                  <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">{stat.label}</p>
                  <p className="mt-2 break-words font-display text-2xl text-forest">{stat.value}</p>
                  <p className="mt-1 text-[0.7rem] text-forest/45">{stat.note}</p>
                </button>
              ))}
            </div>
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <section className="border border-wood/20 bg-white/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl text-forest">Needs attention</h3>
                    <p className="mt-1 text-xs text-forest/45">Items that may need a staff response.</p>
                  </div>
                  <ClipboardList className="h-5 w-5 text-wood" />
                </div>
                <div className="mt-3 divide-y divide-wood/15 border-y border-wood/15">
                  {summary.attention.map((item) => (
                    <button key={item.id} type="button" onClick={() => onOpenTab(item.tab)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-ivory/70">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-forest">{item.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-forest/45">{item.detail}</span>
                      </span>
                      <span className="shrink-0 text-[0.62rem] uppercase tracking-[0.1em] text-wood">{item.status}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-forest/35" />
                    </button>
                  ))}
                  {!summary.attention.length && (
                    <p className="flex items-center gap-2 py-6 text-sm text-forest/55"><CheckCircle2 className="h-4 w-4" />Nothing is currently waiting for attention.</p>
                  )}
                </div>
              </section>

              <section className="border border-wood/20 bg-white/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl text-forest">Recent activity</h3>
                    <p className="mt-1 text-xs text-forest/45">Latest orders, commissions and messages.</p>
                  </div>
                  <MessageSquare className="h-5 w-5 text-wood" />
                </div>
                <div className="mt-3 divide-y divide-wood/15 border-y border-wood/15">
                  {summary.activity.map((item) => (
                    <button key={item.id} type="button" onClick={() => onOpenTab(item.tab)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-ivory/70">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-forest">{item.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-forest/45">{item.kind} · {item.detail}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[0.65rem] text-forest/65">{item.status}</span>
                        <span className="mt-0.5 block text-[0.62rem] text-forest/40">{shortDate(item.date)}</span>
                      </span>
                    </button>
                  ))}
                  {!summary.activity.length && <p className="py-6 text-sm text-forest/50">No recent activity yet.</p>}
                </div>
              </section>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <button type="button" onClick={() => onOpenTab('orders')} className="flex min-h-12 items-center justify-between border border-wood/25 px-4 text-left text-sm text-forest hover:border-forest/40">
                <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Manage orders</span><ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onOpenTab('requests')} className="flex min-h-12 items-center justify-between border border-wood/25 px-4 text-left text-sm text-forest hover:border-forest/40">
                <span className="flex items-center gap-2"><ClipboardList className="h-4 w-4" /> Manage commissions</span><ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onOpenTab('enquiries')} className="flex min-h-12 items-center justify-between border border-wood/25 px-4 text-left text-sm text-forest hover:border-forest/40">
                <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" /> View enquiries</span><ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[0.65rem] text-forest/35">Summary uses the latest 200 records per section. Open each management section for its full record list.</p>
          </>
        )}
      </AdminSection>
    </div>
  );
}
