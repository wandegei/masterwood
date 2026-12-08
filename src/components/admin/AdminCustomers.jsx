import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, RefreshCw, Users } from 'lucide-react';
import { supabase } from '@/api/base44Client';
import { AdminInput, AdminSection } from './fields';
import { ORDER_STATUS, formatUGX, shortDate } from '@/lib/format';

const asArray = (value) => Array.isArray(value) ? value : [];
const statusLabel = (value) => ORDER_STATUS.find((item) => item.value === value)?.label || value || 'Received';

function customerKey(profile, order) {
  if (profile?.id) return `profile:${profile.id}`;
  if (order?.user_id) return `profile:${order.user_id}`;
  const email = String(order?.email || '').trim().toLowerCase();
  if (email) return `email:${email}`;
  const phone = String(order?.phone || '').replace(/\\s+/g, '');
  if (phone) return `phone:${phone}`;
  return order?.id ? `order:${order.id}` : null;
}

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const [profileResult, orderResult] = await Promise.all([
        supabase.from('profiles')
          .select('id,email,full_name,role,created_at')
          .order('created_at', { ascending: false }),
        supabase.from('orders')
          .select('id,order_ref,customer_name,email,phone,city,delivery_address,items,subtotal_ugx,delivery_fee_ugx,total_ugx,payment_method,payment_status,status,user_id,created_at')
          .order('created_at', { ascending: false })
          .limit(1000),
      ]);

      if (profileResult.error) throw profileResult.error;
      if (orderResult.error) throw orderResult.error;

      const profileRows = asArray(profileResult.data).filter((profile) => profile.role !== 'admin');
      const orderRows = asArray(orderResult.data);
      const byId = new Map();
      const byEmail = new Map();

      profileRows.forEach((profile) => {
        const key = customerKey(profile);
        const customer = {
          id: key,
          profileId: profile.id,
          name: profile.full_name || profile.email || 'Registered customer',
          email: profile.email || '',
          phone: '',
          registered: true,
          createdAt: profile.created_at,
          orders: [],
        };
        byId.set(key, customer);
        if (profile.email) byEmail.set(String(profile.email).toLowerCase(), customer);
      });

      orderRows.forEach((order) => {
        const email = String(order.email || '').trim().toLowerCase();
        const matchedProfile = (order.user_id && byId.get(`profile:${order.user_id}`)) || (email && byEmail.get(email));
        const key = matchedProfile?.id || customerKey(null, order);
        if (!key) return;
        let customer = byId.get(key);
        if (!customer) {
          customer = {
            id: key,
            profileId: null,
            name: order.customer_name || email || order.phone || 'Website customer',
            email: order.email || '',
            phone: order.phone || '',
            registered: false,
            createdAt: null,
            orders: [],
          };
          byId.set(key, customer);
        }
        if (!customer.name || customer.name === customer.email) customer.name = order.customer_name || customer.name;
        if (!customer.email && order.email) customer.email = order.email;
        if (!customer.phone && order.phone) customer.phone = order.phone;
        customer.orders.push({ ...order, created_date: order.created_at });
      });

      const next = [...byId.values()].map((customer) => ({
        ...customer,
        orders: customer.orders.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)),
        totalSpent: customer.orders.reduce((sum, order) => sum + Number(order.total_ugx || 0), 0),
        latestOrder: customer.orders[0]?.created_at || customer.createdAt || null,
      })).sort((a, b) => new Date(b.latestOrder || 0) - new Date(a.latestOrder || 0));

      setCustomers(next);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Customer records could not be loaded. Please refresh and try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visibleCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesSearch = !term || [customer.name, customer.email, customer.phone]
        .some((value) => String(value || '').toLowerCase().includes(term));
      const matchesFilter = filter === 'all'
        || (filter === 'registered' && customer.registered)
        || (filter === 'guest' && !customer.registered)
        || (filter === 'repeat' && customer.orders.length > 1);
      return matchesSearch && matchesFilter;
    });
  }, [customers, search, filter]);

  const registeredCount = customers.filter((customer) => customer.registered).length;
  const guestCount = customers.length - registeredCount;
  const repeatCount = customers.filter((customer) => customer.orders.length > 1).length;

  return (
    <AdminSection
      title="Customers"
      description="View registered customers and people who have placed guest orders. Open a customer to see their contact and delivery details, order history and recorded spend. This section is read-only."
      aside={
        <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest hover:border-forest disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      {message && (
        <div role="status" className="mb-4 flex items-start gap-2 border border-red-300 bg-red-50 px-4 py-3 text-[0.78rem] text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Total customers', customers.length],
          ['Registered', registeredCount],
          ['Guest customers', guestCount],
          ['Repeat customers', repeatCount],
        ].map(([label, count]) => (
          <div key={label} className="border border-wood/20 bg-ivory/50 px-4 py-3">
            <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">{label}</p>
            <p className="mt-1 text-xl text-forest">{count}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <AdminInput aria-label="Search customers" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email or phone…" />
        <select aria-label="Filter customers" value={filter} onChange={(event) => setFilter(event.target.value)} className="mt-2 min-h-11 w-full border border-wood/30 bg-white px-3 text-sm text-forest focus:border-forest/60 focus:outline-none">
          <option value="all">All customers</option>
          <option value="registered">Registered accounts</option>
          <option value="guest">Guest customers</option>
          <option value="repeat">Repeat customers</option>
        </select>
      </div>

      <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs text-forest/50">
        <span>{visibleCustomers.length} of {customers.length} customers</span>
        <span>Customer records are not editable here</span>
      </div>

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !customers.length && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading customers…
          </div>
        )}
        {!loading && !customers.length && (
          <div className="py-10 text-center">
            <Users className="mx-auto h-6 w-6 text-forest/30" />
            <p className="mt-3 text-sm text-forest/60">No customer accounts or orders have been recorded yet.</p>
          </div>
        )}
        {!loading && customers.length > 0 && !visibleCustomers.length && (
          <p className="py-8 text-center text-sm text-forest/50">No customers match this search or filter.</p>
        )}
        {visibleCustomers.map((customer) => (
          <div key={customer.id} className="py-3">
            <button type="button" aria-expanded={openId === customer.id} onClick={() => setOpenId((current) => current === customer.id ? null : customer.id)} className="flex w-full flex-wrap items-center gap-3 text-left">
              <div className="min-w-[180px] flex-1">
                <p className="text-sm text-forest">{customer.name || 'Website customer'}</p>
                <p className="text-[0.72rem] text-forest/45">{customer.email || 'No email'}{customer.phone ? ` · ${customer.phone}` : ''}</p>
              </div>
              <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.12em] text-forest">{customer.registered ? 'Registered' : 'Guest'}</span>
              <span className="text-xs text-forest/55">{customer.orders.length} {customer.orders.length === 1 ? 'order' : 'orders'}</span>
              <span className="text-sm text-forest/80">{formatUGX(customer.totalSpent)}</span>
              <ChevronDown className={`h-4 w-4 text-forest/35 transition-transform ${openId === customer.id ? 'rotate-180' : ''}`} />
            </button>

            {openId === customer.id && (
              <div className="mt-4 grid gap-5 border border-wood/20 bg-ivory/60 p-4 lg:grid-cols-[0.8fr_1.2fr]">
                <div className="space-y-3 text-[0.8rem] text-forest/70">
                  <div>
                    <p className="field-label">Customer details</p>
                    <p className="mt-2 text-forest">{customer.name || 'Name not provided'}</p>
                    <p>{customer.email || 'No email provided'}</p>
                    <p>{customer.phone || 'No phone provided'}</p>
                    <p className="mt-2 text-forest/45">{customer.registered ? 'Website account' : 'Guest checkout customer'}</p>
                    {customer.createdAt && <p className="mt-1 text-forest/45">Account created: {shortDate(customer.createdAt)}</p>}
                  </div>
                  <div className="border-t border-wood/20 pt-3">
                    <p className="field-label">Customer summary</p>
                    <p className="mt-2">Orders placed: {customer.orders.length}</p>
                    <p>Total recorded order value: {formatUGX(customer.totalSpent)}</p>
                    <p>Most recent activity: {customer.latestOrder ? shortDate(customer.latestOrder) : 'No activity recorded'}</p>
                  </div>
                  {customer.orders[0] && (
                    <div className="border-t border-wood/20 pt-3">
                      <p className="field-label">Latest delivery details</p>
                      <p className="mt-2">{customer.orders[0].delivery_address || 'No delivery address recorded'}</p>
                      <p>{customer.orders[0].city || ''}</p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="field-label">Order history</p>
                  {customer.orders.length ? (
                    <div className="mt-2 divide-y divide-wood/15 border-y border-wood/20">
                      {customer.orders.map((order) => (
                        <div key={order.id} className="py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[0.76rem] text-forest">{order.order_ref || 'Order'}</span>
                            <span className="text-sm text-forest">{formatUGX(order.total_ugx)}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-forest/50">
                            <span>{shortDate(order.created_date)}</span>
                            <span>{statusLabel(order.status)}</span>
                            <span>{order.payment_status === 'paid' ? 'Paid' : order.payment_status === 'refunded' ? 'Refunded' : order.payment_status === 'cancelled' ? 'Payment cancelled' : 'Awaiting payment'}</span>
                          </div>
                          {Array.isArray(order.items) && order.items.length > 0 && (
                            <p className="mt-2 text-[0.72rem] text-forest/65">
                              {order.items.map((item) => `${item.name || 'Furniture item'} × ${item.quantity || 1}`).join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 border-y border-wood/20 py-6 text-sm text-forest/45">This customer account has not placed an order yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-start gap-2 text-[0.7rem] text-forest/40">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>Customer records and order history are displayed from the existing database. No customer accounts or orders are created, changed or deleted here.</span>
      </div>
    </AdminSection>
  );
}
