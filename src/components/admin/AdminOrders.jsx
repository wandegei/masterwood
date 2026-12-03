import { useEffect, useState } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminField, AdminSection, AdminSelect, AdminTextarea } from './fields';
import { ORDER_STATUS, PAYMENT_METHODS, formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const PAYMENT_STATUS = ['awaiting_payment', 'paid', 'refunded', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState({});
  const [message, setMessage] = useState('');

  const load = () =>
    base44.entities.Order.list({ sort: '-created_date', limit: 100 })
      .then((result) => setOrders(asArray(result)))
      .catch(() => setOrders([]));

  useEffect(() => {
    load();
  }, []);

  const startEdit = (order) => {
    setOpenId(order.id);
    setDraft({ status: order.status || 'pending', payment_status: order.payment_status || 'awaiting_payment', staff_notes: order.staff_notes || '' });
    setMessage('');
  };

  const save = async (order) => {
    try {
      await base44.entities.Order.update(order.id, {
        status: draft.status,
        payment_status: draft.payment_status,
        staff_notes: draft.staff_notes,
      });
      setMessage(`Order ${order.order_ref} updated.`);
      setOpenId(null);
      load();
    } catch {
      setMessage('That order could not be updated.');
    }
  };

  const remove = async (order) => {
    if (!window.confirm(`Delete order ${order.order_ref}?`)) return;
    try {
      await base44.entities.Order.delete(order.id);
      load();
      setMessage('Order deleted.');
    } catch {
      setMessage('That order could not be deleted.');
    }
  };

  return (
    <AdminSection title="Orders" description="Confirm payment, move pieces through production and keep internal notes.">
      {message && <p className="mb-4 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {orders.map((order) => {
          const paymentLabel = PAYMENT_METHODS.find((item) => item.value === order.payment_method)?.label || order.payment_method;
          return (
            <div key={order.id} className="py-3">
              <button type="button" onClick={() => (openId === order.id ? setOpenId(null) : startEdit(order))} className="flex w-full flex-wrap items-center gap-3 text-left">
                <div className="flex-1">
                  <p className="font-mono text-[0.8rem] text-forest">{order.order_ref}</p>
                  <p className="text-[0.72rem] text-forest/45">{order.customer_name} · {order.phone} · {shortDate(order.created_date)}</p>
                </div>
                <p className="text-sm text-forest/80">{formatUGX(order.total_ugx)}</p>
                <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-forest">
                  {ORDER_STATUS.find((item) => item.value === order.status)?.label || order.status}
                </span>
                <span className="text-[0.62rem] uppercase tracking-[0.12em] text-forest/45">{order.payment_status?.replace('_', ' ')}</span>
                <ChevronDown className={`h-4 w-4 text-forest/35 transition-transform ${openId === order.id ? 'rotate-180' : ''}`} />
              </button>

              {openId === order.id && (
                <div className="mt-4 grid gap-6 border border-wood/20 bg-ivory/60 p-4 lg:grid-cols-2">
                  <div>
                    <p className="field-label">Items</p>
                    <ul className="mt-2 space-y-2 text-[0.8rem]">
                      {order.items?.map((line, index) => (
                        <li key={index} className="flex justify-between gap-3">
                          <span className="text-forest/75">{line.name} × {line.quantity}{line.finish ? ` · ${line.finish}` : ''}</span>
                          <span className="text-forest/60">{formatUGX(line.line_total_ugx)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-1 border-t border-wood/20 pt-3 text-[0.8rem] text-forest/70">
                      <p>Subtotal: {formatUGX(order.subtotal_ugx)}</p>
                      <p>Delivery: {order.delivery_fee_ugx ? formatUGX(order.delivery_fee_ugx) : 'quoted separately'}</p>
                      <p className="text-forest">Total: {formatUGX(order.total_ugx)}</p>
                      <p className="pt-2 text-forest/50">Payment: {paymentLabel}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-[0.8rem] leading-relaxed text-forest/70">
                      <p className="field-label">Delivery</p>
                      <p className="mt-1">{order.delivery_address}, {order.city}</p>
                      {order.email && <p>{order.email}</p>}
                      {order.notes && <p className="mt-1 italic text-forest/50">“{order.notes}”</p>}
                    </div>
                    <AdminField label="Order status">
                      <AdminSelect value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} options={ORDER_STATUS} />
                    </AdminField>
                    <AdminField label="Payment status">
                      <AdminSelect value={draft.payment_status} onChange={(e) => setDraft({ ...draft, payment_status: e.target.value })} options={PAYMENT_STATUS} />
                    </AdminField>
                    <AdminField label="Internal notes">
                      <AdminTextarea rows={2} value={draft.staff_notes} onChange={(e) => setDraft({ ...draft, staff_notes: e.target.value })} />
                    </AdminField>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => save(order)} className="min-h-10 bg-forest px-5 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">Save changes</button>
                      <button type="button" onClick={() => remove(order)} aria-label="Delete order" className="inline-flex min-h-10 items-center gap-1.5 border border-wood/25 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-forest/50 hover:border-destructive hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {!orders.length && <p className="py-8 text-center text-sm text-forest/45">No orders yet.</p>}
      </div>
    </AdminSection>
  );
}