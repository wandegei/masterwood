import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminSection, AdminSelect, AdminInput } from './fields';
import { shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'replied', label: 'Replied' },
  { value: 'closed', label: 'Closed' },
];

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const result = await base44.entities.Enquiry.list({ sort: '-created_date', limit: 200 });
      setEnquiries(asArray(result));
    } catch {
      setError('Enquiries could not be loaded. Please refresh and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (enquiry, status) => {
    if (status === (enquiry.status || 'new')) return;
    setUpdatingId(enquiry.id);
    setMessage('');
    setError('');
    try {
      const updated = await base44.entities.Enquiry.update(enquiry.id, { status });
      setEnquiries((current) => current.map((item) => item.id === enquiry.id ? { ...item, ...updated, status } : item));
      setMessage('Enquiry status updated.');
    } catch {
      setError('That enquiry could not be updated. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = useMemo(() => ({
    all: enquiries.length,
    new: enquiries.filter((item) => (item.status || 'new') === 'new').length,
    replied: enquiries.filter((item) => item.status === 'replied').length,
    closed: enquiries.filter((item) => item.status === 'closed').length,
  }), [enquiries]);

  const visibleEnquiries = useMemo(() => {
    const term = search.trim().toLowerCase();
    return enquiries.filter((enquiry) => {
      const matchesStatus = statusFilter === 'all' || (enquiry.status || 'new') === statusFilter;
      const haystack = [enquiry.name, enquiry.email, enquiry.phone, enquiry.order_ref, enquiry.subject, enquiry.message]
        .filter(Boolean).join(' ').toLowerCase();
      return matchesStatus && (!term || haystack.includes(term));
    });
  }, [enquiries, search, statusFilter]);

  return (
    <AdminSection title="Enquiries" description="Review customer messages and order-update questions. Update each enquiry as your team responds; records are retained for reference.">
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'All enquiries', value: counts.all },
          { label: 'New', value: counts.new },
          { label: 'Replied', value: counts.replied },
          { label: 'Closed', value: counts.closed },
        ].map((item) => (
          <div key={item.label} className="border border-wood/20 bg-white/60 p-3">
            <p className="label-caps text-wood">{item.label}</p>
            <p className="mt-2 font-display text-2xl text-forest">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/35" />
          <AdminInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, phone, order reference or message…"
            aria-label="Search enquiries"
            className="!mt-0 !pl-10"
          />
        </div>
        <AdminSelect
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          options={[{ value: 'all', label: 'All statuses' }, ...STATUSES]}
          aria-label="Filter enquiries by status"
          className="!mt-0 sm:!w-40"
        />
        <button
          type="button"
          onClick={() => load({ refresh: true })}
          disabled={loading || refreshing}
          className="inline-flex min-h-10 items-center justify-center gap-2 border border-wood/30 px-4 text-[0.68rem] uppercase tracking-[0.12em] text-forest/70 hover:border-forest/50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {message && <p role="status" className="mb-3 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}
      {error && <p role="alert" className="mb-3 border border-destructive/20 bg-destructive/5 px-4 py-2.5 text-[0.78rem] text-destructive">{error}</p>}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading ? (
          <p className="py-8 text-center text-sm text-forest/50">Loading enquiries…</p>
        ) : visibleEnquiries.map((enquiry) => (
          <article key={enquiry.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm text-forest">{enquiry.name || 'Customer'}</p>
                {enquiry.subject && <span className="text-sm text-forest/45">· {enquiry.subject}</span>}
              </div>
              <p className="mt-1 break-words text-[0.7rem] text-forest/45">
                {[enquiry.phone, enquiry.email, enquiry.order_ref ? `Order: ${enquiry.order_ref}` : null, shortDate(enquiry.created_date)].filter(Boolean).join(' · ')}
              </p>
              <p className="mt-2 whitespace-pre-line break-words text-[0.82rem] leading-relaxed text-forest/70">{enquiry.message}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <AdminSelect
                value={enquiry.status || 'new'}
                onChange={(event) => setStatus(enquiry, event.target.value)}
                options={STATUSES}
                aria-label={`Status for enquiry from ${enquiry.name || 'customer'}`}
                disabled={updatingId === enquiry.id}
                className="!mt-0 !min-h-9 !w-32"
              />
              {updatingId === enquiry.id && <span className="text-xs text-forest/45">Saving…</span>}
            </div>
          </article>
        ))}
        {!loading && visibleEnquiries.length === 0 && (
          <p className="py-8 text-center text-sm text-forest/45">
            {enquiries.length ? 'No enquiries match your search or selected status.' : 'No enquiries have been received yet.'}
          </p>
        )}
      </div>
    </AdminSection>
  );
}
