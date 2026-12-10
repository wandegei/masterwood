import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, RefreshCw } from 'lucide-react';
import { base44, supabase } from '@/api/base44Client';
import { AdminField, AdminSection, AdminSelect, AdminTextarea, AdminInput } from './fields';
import { ORDER_STATUS, PAYMENT_METHODS, formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const PAYMENT_STATUS = [
  { value: 'awaiting_payment', label: 'Awaiting payment' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'cancelled', label: 'Cancelled' },
];
const STATUS_FILTERS = [{ value: 'all', label: 'All orders' }, ...ORDER_STATUS];
const ORDER_STAGES = [
  { value: 'pending', label: 'Received' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_production', label: 'In production' },
  { value: 'ready', label: 'Ready' },
  { value: 'delivered', label: 'Delivered' },
];

function OrderProgress({ status }) {
  const currentIndex = ORDER_STAGES.findIndex((stage) => stage.value === status);
  const cancelled = status === 'cancelled';

  if (cancelled) {
    return (
      <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
        This order is cancelled. The production and delivery workflow has stopped.
      </div>
    );
  }

  return (
    <div className="border border-wood/20 bg-ivory/50 p-3">
      <p className="field-label mb-3">Order progress</p>
      <ol className="grid grid-cols-5 gap-1">
        {ORDER_STAGES.map((stage, index) => {
          const complete = currentIndex >= 0 && index <= currentIndex;
          const current = index === currentIndex;
          return (
            <li key={stage.value} className="min-w-0 text-center">
              <span className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full border text-[0.65rem] ${complete ? 'border-forest bg-forest text-ivory' : 'border-forest/20 bg-white text-forest/40'}`}>
                {complete && !current ? '✓' : index + 1}
              </span>
              <span className={`mt-2 block text-[0.58rem] leading-tight sm:text-[0.68rem] ${current ? 'font-semibold text-forest' : complete ? 'text-forest/70' : 'text-forest/40'}`}>
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await base44.entities.Order.list({ sort: '-created_date', limit: 200 });
      setOrders(asArray(result));
      setMessage((current) => current?.type === 'error' ? null : current);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Orders could not be loaded. Please refresh and try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesSearch = !term || [order.order_ref, order.customer_name, order.phone, order.email]
        .some((value) => String(value || '').toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const startEdit = (order) => {
    setOpenId(order.id);
    setDraft({
      status: order.status || 'pending',
      payment_status: order.payment_status || 'awaiting_payment',
      staff_notes: order.staff_notes || '',
    });
    setMessage(null);
  };

  const save = async (order) => {
    if (saving) return;
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        status: draft.status,
        payment_status: draft.payment_status,
        staff_notes: draft.staff_notes,
      };
      await base44.entities.Order.update(order.id, payload);
      let notificationFailed = false;
      if (payload.status !== order.status && order.email) {
        const { error: notificationError } = await supabase.functions.invoke('send-order-notification', {
          body: { event: 'status_changed', order_id: order.id },
        });
        notificationFailed = Boolean(notificationError);
        if (notificationError) console.warn('Order status email was not sent:', notificationError.message);
      }
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, ...payload } : item));
      setOpenId(null);
      setMessage({ type: notificationFailed ? 'error' : 'success', text: notificationFailed ? `Order ${order.order_ref} was updated, but its customer email could not be sent. Check email notification setup.` : `Order ${order.order_ref} updated successfully.` });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'That order could not be updated. Check your admin access and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = (value) => ORDER_STATUS.find((item) => item.value === value)?.label || value || 'Unknown';
  const paymentLabel = (value) => PAYMENT_STATUS.find((item) => item.value === value)?.label || value || 'Unknown';
  const counts = {
    received: orders.filter((order) => (order.status || 'pending') === 'pending').length,
    confirmed: orders.filter((order) => order.status === 'confirmed').length,
    production: orders.filter((order) => order.status === 'in_production').length,
    ready: orders.filter((order) => order.status === 'ready').length,
    delivered: orders.filter((order) => order.status === 'delivered').length,
    awaitingPayment: orders.filter((order) => order.payment_status === 'awaiting_payment').length,
  };

  return (
    <AdminSection
      title="Orders"
      description="Manage customer orders from receipt and confirmation through production, readiness and delivery. Keep payment records and private staff notes up to date."
      aside={
        <button type="button" onClick={load} disabled={loading || saving} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      {message && (
        <div role="status" className={`mb-4 flex items-start gap-2 border px-4 py-3 text-[0.78rem] ${message.type === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-forest/20 bg-forest/5 text-forest'}`}>
          {message.type === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Received', counts.received],
          ['Confirmed', counts.confirmed],
          ['In production', counts.production],
          ['Ready', counts.ready],
          ['Delivered', counts.delivered],
          ['Awaiting payment', counts.awaitingPayment],
        ].map(([label, count]) => (
          <div key={label} className="border border-wood/20 bg-ivory/50 px-4 py-3">
            <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">{label}</p>
            <p className="mt-1 text-xl text-forest">{count}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <AdminInput aria-label="Search orders" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reference, customer, phone or email…" />
        <AdminSelect aria-label="Filter by order status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} options={STATUS_FILTERS} />
      </div>

      <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs text-forest/50">
        <span>{visibleOrders.length} of {orders.length} orders</span>
        <span>{counts.awaitingPayment} awaiting payment</span>
      </div>

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !orders.length && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
          </div>
        )}
        {!loading && !orders.length && (
          <p className="py-10 text-center text-sm text-forest/50">No customer orders have been received yet. New orders placed through the website will appear here.</p>
        )}
        {!loading && orders.length > 0 && !visibleOrders.length && (
          <p className="py-8 text-center text-sm text-forest/50">No orders match this search or status filter.</p>
        )}
        {visibleOrders.map((order) => {
          const method = PAYMENT_METHODS.find((item) => item.value === order.payment_method)?.label || order.payment_method || 'Not specified';
          return (
            <div key={order.id} className="py-3">
              <button type="button" aria-expanded={openId === order.id} onClick={() => (openId === order.id ? setOpenId(null) : startEdit(order))} className="flex w-full flex-wrap items-center gap-3 text-left">
                <div className="min-w-[180px] flex-1">
                  <p className="font-mono text-[0.8rem] text-forest">{order.order_ref}</p>
                  <p className="text-[0.72rem] text-forest/45">{order.customer_name} · {order.phone} · {shortDate(order.created_date)}</p>
                </div>
                <p className="text-sm text-forest/80">{formatUGX(order.total_ugx)}</p>
                <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-forest">{statusLabel(order.status)}</span>
                <span className="text-[0.62rem] uppercase tracking-[0.12em] text-forest/45">{paymentLabel(order.payment_status)}</span>
                <ChevronDown className={`h-4 w-4 text-forest/35 transition-transform ${openId === order.id ? 'rotate-180' : ''}`} />
              </button>

              {openId === order.id && (
                <div className="mt-4 grid gap-6 border border-wood/20 bg-ivory/60 p-4 lg:grid-cols-2">
                  <div className="lg:col-span-2">
                    <OrderProgress status={draft.status || order.status || 'pending'} />
                  </div>
                  <div>
                    <p className="field-label">Items ordered</p>
                    {Array.isArray(order.items) && order.items.length ? (
                      <ul className="mt-2 space-y-2 text-[0.8rem]">
                        {order.items.map((line, index) => (
                          <li key={line.product_id || index} className="flex justify-between gap-3">
                            <span className="text-forest/75">{line.name || 'Furniture item'} × {line.quantity || 1}{line.finish ? ` · ${line.finish}` : ''}</span>
                            <span className="shrink-0 text-forest/60">{formatUGX(line.line_total_ugx)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="mt-2 text-sm text-forest/45">No item details recorded.</p>}
                    <div className="mt-3 space-y-1 border-t border-wood/20 pt-3 text-[0.8rem] text-forest/70">
                      <p>Subtotal: {formatUGX(order.subtotal_ugx)}</p>
                      <p>Delivery: {Number(order.delivery_fee_ugx) ? formatUGX(order.delivery_fee_ugx) : 'To be confirmed'}</p>
                      <p className="text-forest">Total: {formatUGX(order.total_ugx)}</p>
                      <p className="pt-2 text-forest/50">Payment method: {method}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-[0.8rem] leading-relaxed text-forest/70">
                      <p className="field-label">Customer and delivery</p>
                      <p className="mt-1">{order.customer_name}</p>
                      <p>{order.phone}</p>
                      {order.email && <p>{order.email}</p>}
                      <p className="mt-1">{order.delivery_address || 'No address provided'}{order.city ? `, ${order.city}` : ''}</p>
                      {order.notes && <p className="mt-2 italic text-forest/50">Customer note: “{order.notes}”</p>}
                    </div>
                    <AdminField label="Order status" hint="Move the order through the stages as your team confirms each step.">
                      <AdminSelect value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))} options={ORDER_STATUS} />
                    </AdminField>
                    <AdminField label="Payment status" hint="Only mark Paid after your team has verified that the money has been received.">
                      <AdminSelect value={draft.payment_status} onChange={(event) => setDraft((current) => ({ ...current, payment_status: event.target.value }))} options={PAYMENT_STATUS} />
                    </AdminField>
                    <AdminField label="Private staff notes" hint="These notes are for your team and are not shown as customer notes.">
                      <AdminTextarea rows={3} value={draft.staff_notes} onChange={(event) => setDraft((current) => ({ ...current, staff_notes: event.target.value }))} />
                    </AdminField>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={saving} onClick={() => save(order)} className="inline-flex min-h-10 items-center gap-2 bg-forest px-5 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:opacity-50">
                        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{saving ? 'Saving…' : 'Save changes'}
                      </button>
                      <button type="button" disabled={saving} onClick={() => setOpenId(null)} className="min-h-10 border border-wood/25 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-forest/60 disabled:opacity-50">Close</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AdminSection>
  );
}
