import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, FileImage, Loader2, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminField, AdminInput, AdminSection, AdminSelect, AdminTextarea } from './fields';
import { formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];
const FILTERS = [{ value: 'all', label: 'All requests' }, ...STATUSES];

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [photoError, setPhotoError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await base44.entities.CustomRequest.list({ sort: '-created_date', limit: 200 });
      setRequests(asArray(result));
      setMessage((current) => current?.type === 'error' ? null : current);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Custom requests could not be loaded. Please refresh and try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visibleRequests = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesStatus = statusFilter === 'all' || (request.status || 'new') === statusFilter;
      const matchesSearch = !term || [
        request.request_ref, request.name, request.phone, request.email,
        request.project_type, request.description,
      ].some((value) => String(value || '').toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  const startEdit = (request) => {
    setOpenId(request.id);
    setPhotoError('');
    setMessage(null);
    setDraft({
      status: request.status || 'new',
      quoted_amount_ugx: request.quoted_amount_ugx ?? '',
      quote_notes: request.quote_notes || '',
      admin_notes: request.admin_notes || '',
    });
  };

  const save = async (request) => {
    if (saving) return;
    const amountText = String(draft.quoted_amount_ugx ?? '').trim();
    const amount = amountText === '' ? null : Number(amountText);
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
      setMessage({ type: 'error', text: 'Enter a valid quotation amount of zero or more UGX.' });
      return;
    }
    if (draft.status === 'quoted' && amount === null) {
      setMessage({ type: 'error', text: 'Add the quotation amount before marking this request as quoted.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        status: draft.status,
        quoted_amount_ugx: amount,
        quote_notes: draft.quote_notes.trim(),
        admin_notes: draft.admin_notes.trim(),
      };
      await base44.entities.CustomRequest.update(request.id, payload);
      setRequests((current) => current.map((item) => item.id === request.id ? { ...item, ...payload } : item));
      setOpenId(null);
      setMessage({ type: 'success', text: `Request ${request.request_ref || ''} updated successfully.` });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'That request could not be updated. Check your admin access and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const openPhoto = async (fileUri) => {
    setPhotoError('');
    try {
      const result = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 300 });
      if (result?.signed_url) window.open(result.signed_url, '_blank', 'noopener,noreferrer');
      else setPhotoError('That photograph could not be opened.');
    } catch {
      setPhotoError('That photograph could not be opened. Check that the private request-files bucket is available.');
    }
  };

  const statusLabel = (value) => STATUSES.find((item) => item.value === value)?.label || value || 'New';
  const newCount = requests.filter((request) => (request.status || 'new') === 'new').length;
  const quotedCount = requests.filter((request) => request.status === 'quoted').length;

  return (
    <AdminSection
      title="Custom requests"
      description="Review furniture commissions, customer requirements and private reference photographs. Prepare quotations and track each request without deleting customer history."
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

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="border border-wood/20 bg-ivory/50 px-4 py-3">
          <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">New requests</p>
          <p className="mt-1 text-xl text-forest">{newCount}</p>
        </div>
        <div className="border border-wood/20 bg-ivory/50 px-4 py-3">
          <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">Quoted</p>
          <p className="mt-1 text-xl text-forest">{quotedCount}</p>
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <AdminInput aria-label="Search custom requests" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reference, name, phone, email or project…" />
        <AdminSelect aria-label="Filter by request status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} options={FILTERS} />
      </div>

      <div className="mb-3 text-xs text-forest/50">{visibleRequests.length} of {requests.length} requests</div>

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {loading && !requests.length && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-forest/50"><Loader2 className="h-4 w-4 animate-spin" /> Loading custom requests…</div>
        )}
        {!loading && !requests.length && (
          <p className="py-10 text-center text-sm text-forest/50">No custom requests have been received yet. Requests submitted through the website will appear here.</p>
        )}
        {!loading && requests.length > 0 && !visibleRequests.length && (
          <p className="py-8 text-center text-sm text-forest/50">No requests match this search or status filter.</p>
        )}

        {visibleRequests.map((request) => (
          <div key={request.id} className="py-3">
            <button type="button" aria-expanded={openId === request.id} onClick={() => (openId === request.id ? setOpenId(null) : startEdit(request))} className="flex w-full flex-wrap items-center gap-3 text-left">
              <div className="min-w-[180px] flex-1">
                <p className="text-sm text-forest">{request.name} <span className="font-mono text-[0.7rem] text-forest/40">{request.request_ref}</span></p>
                <p className="text-[0.72rem] text-forest/45">{request.project_type || 'Custom commission'} · {request.phone} · {shortDate(request.created_date)}</p>
              </div>
              {request.budget_ugx ? <p className="text-[0.75rem] text-forest/60">Budget {formatUGX(request.budget_ugx)}</p> : null}
              {request.quoted_amount_ugx ? <p className="text-[0.75rem] text-forest/60">Quote {formatUGX(request.quoted_amount_ugx)}</p> : null}
              <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-forest">{statusLabel(request.status)}</span>
              <ChevronDown className={`h-4 w-4 text-forest/35 transition-transform ${openId === request.id ? 'rotate-180' : ''}`} />
            </button>

            {openId === request.id && (
              <div className="mt-4 grid gap-6 border border-wood/20 bg-ivory/60 p-4 lg:grid-cols-2">
                <div className="space-y-3 text-[0.82rem] leading-relaxed text-forest/70">
                  <div>
                    <p className="field-label">Customer</p>
                    <p className="mt-1">{request.name}</p>
                    <p>{request.phone}</p>
                    {request.email && <p>{request.email}</p>}
                    {request.delivery_city && <p>{request.delivery_city}</p>}
                  </div>
                  <div className="border-t border-wood/20 pt-3">
                    <p className="field-label">Project requirements</p>
                    <p className="mt-1 whitespace-pre-line">{request.description}</p>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.78rem]">
                      {[['Project', request.project_type], ['Room', request.room], ['Dimensions', request.dimensions], ['Material', request.materials], ['Finish', request.finishes], ['Timeline', request.timeline], ['Customer budget', request.budget_ugx ? formatUGX(request.budget_ugx) : 'Not provided']]
                        .filter(([, value]) => value)
                        .map(([label, value]) => <div key={label}><dt className="text-forest/40">{label}</dt><dd className="text-forest/75">{value}</dd></div>)}
                    </dl>
                  </div>
                  {!!request.file_uris?.length && (
                    <div className="border-t border-wood/20 pt-3">
                      <p className="field-label">Private reference photographs</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {request.file_uris.map((uri, index) => (
                          <button key={uri} type="button" onClick={() => openPhoto(uri)} className="inline-flex min-h-9 items-center gap-1.5 border border-wood/30 px-3 text-[0.68rem] uppercase tracking-[0.12em] text-forest/70 hover:border-forest/50">
                            <FileImage className="h-3.5 w-3.5" /> Photo {index + 1}
                          </button>
                        ))}
                      </div>
                      {photoError && <p className="mt-2 text-[0.7rem] text-destructive">{photoError}</p>}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <AdminField label="Request status">
                    <AdminSelect value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))} options={STATUSES} />
                  </AdminField>
                  <AdminField label="Quotation amount (UGX)" hint="Leave blank until the workshop has prepared a price.">
                    <AdminInput type="number" min="0" step="1" value={draft.quoted_amount_ugx} onChange={(event) => setDraft((current) => ({ ...current, quoted_amount_ugx: event.target.value }))} placeholder="Enter amount in UGX" />
                  </AdminField>
                  <AdminField label="Quotation notes" hint="For the customer-facing quotation record.">
                    <AdminTextarea rows={3} value={draft.quote_notes} onChange={(event) => setDraft((current) => ({ ...current, quote_notes: event.target.value }))} />
                  </AdminField>
                  <AdminField label="Private internal notes" hint="Only your admin team can see these notes.">
                    <AdminTextarea rows={3} value={draft.admin_notes} onChange={(event) => setDraft((current) => ({ ...current, admin_notes: event.target.value }))} />
                  </AdminField>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={saving} onClick={() => save(request)} className="inline-flex min-h-10 items-center gap-2 bg-forest px-5 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:opacity-50">
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{saving ? 'Saving…' : 'Save changes'}
                    </button>
                    <button type="button" disabled={saving} onClick={() => setOpenId(null)} className="min-h-10 border border-wood/25 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-forest/60 disabled:opacity-50">Close</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminSection>
  );
}
