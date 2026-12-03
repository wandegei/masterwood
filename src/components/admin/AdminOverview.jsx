import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { AdminSection } from './fields';
import { formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);

export default function AdminOverview({ onOpenTab }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Order.list({ sort: '-created_date', limit: 100 }).catch(() => []),
      base44.entities.CustomRequest.list({ sort: '-created_date', limit: 100 }).catch(() => []),
      base44.entities.Enquiry.list({ sort: '-created_date', limit: 100 }).catch(() => []),
      base44.entities.Product.list({ sort: 'sort_order', limit: 200 }).catch(() => []),
    ]).then(([orders, requests, enquiries, products]) => {
      setData({ orders: asArray(orders), requests: asArray(requests), enquiries: asArray(enquiries), products: asArray(products) });
    });
  }, []);

  if (!data) return <p className="text-sm text-forest/50">Loading the workshop summary…</p>;

  const awaitingPayment = data.orders.filter((order) => order.payment_status === 'awaiting_payment').length;
  const newRequests = data.requests.filter((request) => request.status === 'new').length;
  const newEnquiries = data.enquiries.filter((enquiry) => (enquiry.status || 'new') === 'new').length;
  const paidValue = data.orders
    .filter((order) => order.payment_status === 'paid')
    .reduce((sum, order) => sum + (order.total_ugx || 0), 0);

  const stats = [
    { label: 'Orders', value: data.orders.length, note: `${awaitingPayment} awaiting payment`, tab: 'orders' },
    { label: 'Custom requests', value: data.requests.length, note: `${newRequests} new`, tab: 'requests' },
    { label: 'Enquiries', value: data.enquiries.length, note: `${newEnquiries} new`, tab: 'enquiries' },
    { label: 'Confirmed value', value: formatUGX(paidValue), note: 'Paid orders', tab: 'orders' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => onOpenTab(stat.tab)}
            className="border border-wood/25 bg-white/60 p-5 text-left transition-colors hover:border-forest/40"
          >
            <p className="label-caps text-wood">{stat.label}</p>
            <p className="mt-3 font-display text-3xl text-forest">{stat.value}</p>
            <p className="mt-1 text-[0.72rem] text-forest/45">{stat.note}</p>
          </button>
        ))}
      </div>

      <AdminSection title="Latest orders" description="The newest five orders placed on the website.">
        <div className="divide-y divide-wood/15 border-y border-wood/20">
          {data.orders.slice(0, 5).map((order) => (
            <div key={order.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="font-mono text-[0.78rem] text-forest">{order.order_ref}</span>
              <span className="flex-1 text-forest/70">{order.customer_name}</span>
              <span className="text-forest/50">{shortDate(order.created_date)}</span>
              <span className="text-forest/80">{formatUGX(order.total_ugx)}</span>
              <span className="border border-forest/20 bg-forest/5 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-forest">{order.status}</span>
            </div>
          ))}
          {!data.orders.length && <p className="py-8 text-center text-sm text-forest/45">No orders yet.</p>}
        </div>
      </AdminSection>

      <AdminSection title="New custom requests" description="Commissions waiting for a quotation.">
        <div className="divide-y divide-wood/15 border-y border-wood/20">
          {data.requests.filter((request) => request.status === 'new').slice(0, 5).map((request) => (
            <div key={request.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="flex-1 text-forest/80">{request.name}</span>
              <span className="text-forest/50">{request.project_type}</span>
              <span className="text-forest/45">{shortDate(request.created_date)}</span>
            </div>
          ))}
          {!data.requests.some((request) => request.status === 'new') && (
            <p className="py-8 text-center text-sm text-forest/45">Nothing waiting — all requests have been reviewed.</p>
          )}
        </div>
      </AdminSection>
    </div>
  );
}