import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Clipboard, FileImage, Loader2, MessageCircle, Printer, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminField, AdminInput, AdminSection, AdminSelect, AdminTextarea } from './fields';
import { formatUGX, shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'in_production', label: 'In production' },
  { value: 'ready', label: 'Ready' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
  { value: 'closed', label: 'Closed' },
];
const FILTERS = [{ value: 'all', label: 'All requests' }, ...STATUSES];
const ACTIVE_STAGES = ['new', 'reviewing', 'quoted', 'accepted', 'in_production', 'ready', 'completed'];

const statusLabel = (value) => STATUSES.find((item) => item.value === value)?.label || value || 'New';
const amountText = (value) => value === null || value === undefined || value === '' ? '' : formatUGX(value);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const quotationText = (request) => [
  'WOODLINE INTERIORS',
  'CUSTOM FURNITURE QUOTATION',
  `Reference: ${request.request_ref || 'Pending reference'}`,
  `Customer: ${request.name || ''}`,
  `Project: ${request.project_type || 'Custom commission'}`,
  request.room ? `Room / space: ${request.room}` : '',
  request.dimensions ? `Dimensions: ${request.dimensions}` : '',
  request.materials ? `Material: ${request.materials}` : '',
  request.finishes ? `Finish: ${request.finishes}` : '',
  `Quotation: ${amountText(request.quoted_amount_ugx)}`,
  request.quote_notes ? `Quotation details: ${request.quote_notes}` : '',
  '',
  'Please reply to confirm whether you accept this quotation. Final production and delivery arrangements will be agreed with you before work begins.',
  'Thank you for considering Woodline Interiors.',
].filter(Boolean).join('\\n');
const normaliseWhatsAppNumber = (value = '') => {
  const digits = String(value).replace(/\\D/g, '');
  return digits.startsWith('0') ? `256${digits.slice(1)}` : digits;
};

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
    const amountTextValue = String(draft.quoted_amount_ugx ?? '').trim();
    const amount = amountTextValue === '' ? null : Number(amountTextValue);
    if (amount !== null && (!Number.isFinite(amount) || amount <= 0)) {
      setMessage({ type: 'error', text: 'Enter a valid quotation amount greater than zero UGX, or leave it blank.' });
      return;
    }
    if (['quoted', 'accepted', 'in_production', 'ready', 'completed'].includes(draft.status) && amount === null) {
      setMessage({ type: 'error', text: 'Prepare and enter the quotation amount before moving this request beyond review.' });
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

  const copyQuotation = async (request) => {
    if (!amountText(request.quoted_amount_ugx)) {
      setMessage({ type: 'error', text: 'Enter a quotation amount before preparing the customer quotation.' });
      return;
    }
    try {
      await navigator.clipboard.writeText(quotationText(request));
      setMessage({ type: 'success', text: 'Quotation copied. You can paste it into an email or customer message.' });
    } catch {
      setMessage({ type: 'error', text: 'Could not copy the quotation. Please check your browser clipboard permission.' });
    }
  };

  const prepareWhatsAppQuotation = (request) => {
    if (!amountText(request.quoted_amount_ugx)) {
      setMessage({ type: 'error', text: 'Enter a quotation amount before preparing the customer quotation.' });
      return;
    }
    const phone = normaliseWhatsAppNumber(request.phone);
    if (phone.length < 10) {
      setMessage({ type: 'error', text: 'This customer phone number is not valid for a WhatsApp message.' });
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(quotationText(request))}`, '_blank', 'noopener,noreferrer');
  };

  const printQuotation = (request) => {
    if (!amountText(request.quoted_amount_ugx)) {
      setMessage({ type: 'error', text: 'Enter a quotation amount before printing the quotation.' });
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setMessage({ type: 'error', text: 'Your browser blocked the print window. Allow pop-ups for this site and try again.' });
      return;
    }
    const details = [
      ['Project', request.project_type],
      ['Room / space', request.room],
      ['Dimensions', request.dimensions],
      ['Material', request.materials],
      ['Finish', request.finishes],
      ['Preferred timeline', request.timeline],
    ].filter(([, value]) => value);
    printWindow.document.write(`<!doctype html><html><head><title>Quotation ${escapeHtml(request.request_ref)}</title><style>
      body{font-family:Arial,sans-serif;color:#24372e;margin:48px;line-height:1.55}
      .brand{letter-spacing:3px;text-transform:uppercase;color:#98704a;font-size:13px}
      h1{font-size:28px;font-weight:500;margin:10px 0 28px}
      .meta{color:#66736b;font-size:13px;margin-bottom:24px}
      table{width:100%;border-collapse:collapse;margin:22px 0}
      td{padding:10px;border-bottom:1px solid #ddd;vertical-align:top}
      td:first-child{width:34%;color:#66736b}
      .amount{background:#f6f3ed;padding:20px;margin:24px 0;font-size:22px}
      .notes{white-space:pre-wrap}
      footer{margin-top:50px;color:#66736b;font-size:12px}
      @media print{body{margin:18mm}}
    </style></head><body>
      <p class="brand">Woodline Interiors</p><h1>Custom furniture quotation</h1>
      <div class="meta">Quotation reference: <strong>${escapeHtml(request.request_ref || 'Pending reference')}</strong><br>Prepared for: <strong>${escapeHtml(request.name)}</strong><br>Date: ${new Date().toLocaleDateString('en-UG')}</div>
      <table>${details.map(([label,value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}</table>
      <div class="amount">Total quotation: <strong>${escapeHtml(amountText(request.quoted_amount_ugx))}</strong></div>
      ${request.quote_notes ? `<h3>Quotation details</h3><p class="notes">${escapeHtml(request.quote_notes)}</p>` : ''}
      <p>Please review this quotation and reply to confirm whether you accept it. Final production and delivery arrangements will be agreed before work begins.</p>
      <footer>Woodline Interiors · Craftsmanship Meets Modern Living.</footer>
      <script>window.onload=()=>window.print();</script>
      </body></html>`);
    printWindow.document.close();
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

  const counts = {
    new: requests.filter((request) => (request.status || 'new') === 'new').length,
    reviewing: requests.filter((request) => request.status === 'reviewing').length,
    quoted: requests.filter((request) => request.status === 'quoted').length,
    active: requests.filter((request) => ['accepted', 'in_production', 'ready'].includes(request.status)).length,
    completed: requests.filter((request) => request.status === 'completed').length,
  };

  return (
    <AdminSection
      title="Custom requests"
      description="Manage each furniture commission from first review and quotation through customer acceptance, production and completion. Customer history is retained."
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

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['New', counts.new],
          ['Reviewing', counts.reviewing],
          ['Quoted', counts.quoted],
          ['Accepted / active', counts.active],
          ['Completed', counts.completed],
        ].map(([label, count]) => (
          <div key={label} className="border border-wood/20 bg-ivory/50 px-4 py-3">
            <p className="text-[0.65rem] uppercase tracking-[0.14em] text-forest/45">{label}</p>
            <p className="mt-1 text-xl text-forest">{count}</p>
          </div>
        ))}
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

        {visibleRequests.map((request) => {
          const currentStatus = request.status || 'new';
          const stageIndex = ACTIVE_STAGES.indexOf(currentStatus);
          const isTerminal = ['declined', 'closed'].includes(currentStatus);
          return (
            <div key={request.id} className="py-3">
              <button type="button" aria-expanded={openId === request.id} onClick={() => (openId === request.id ? setOpenId(null) : startEdit(request))} className="flex w-full flex-wrap items-center gap-3 text-left">
                <div className="min-w-[180px] flex-1">
                  <p className="text-sm text-forest">{request.name} <span className="font-mono text-[0.7rem] text-forest/40">{request.request_ref}</span></p>
                  <p className="text-[0.72rem] text-forest/45">{request.project_type || 'Custom commission'} · {request.phone} · {shortDate(request.created_date)}</p>
                </div>
                {request.budget_ugx ? <p className="text-[0.75rem] text-forest/60">Budget {formatUGX(request.budget_ugx)}</p> : null}
                {request.quoted_amount_ugx ? <p className="text-[0.75rem] text-forest/60">Quote {formatUGX(request.quoted_amount_ugx)}</p> : null}
                <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-forest">{statusLabel(currentStatus)}</span>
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
                        {[
                          ['Project', request.project_type],
                          ['Room', request.room],
                          ['Dimensions', request.dimensions],
                          ['Material', request.materials],
                          ['Finish', request.finishes],
                          ['Timeline', request.timeline],
                          ['Customer budget', request.budget_ugx ? formatUGX(request.budget_ugx) : 'Not provided'],
                        ].filter(([, value]) => value).map(([label, value]) => (
                          <div key={label}><dt className="text-forest/40">{label}</dt><dd className="text-forest/75">{value}</dd></div>
                        ))}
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
                    <div className="border-t border-wood/20 pt-3">
                      <p className="field-label">Progress</p>
                      {isTerminal ? (
                        <p className="mt-2 text-sm text-forest/65">This request is {statusLabel(currentStatus).toLowerCase()}.</p>
                      ) : (
                        <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {ACTIVE_STAGES.map((stage, index) => (
                            <li key={stage} className={`border px-2 py-2 text-[0.62rem] uppercase tracking-[0.08em] ${index <= stageIndex ? 'border-forest bg-forest/5 text-forest' : 'border-wood/20 text-forest/35'}`}>
                              <span className="mr-1">{index < stageIndex ? '✓' : index + 1 + '.'}</span>{statusLabel(stage)}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <AdminField label="Request status" hint="Move the request forward only when the customer or workshop has confirmed the step.">
                      <AdminSelect value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))} options={STATUSES} />
                    </AdminField>
                    <AdminField label="Quotation amount (UGX)" hint="Enter the workshop-approved amount. Leave blank while the request is being assessed.">
                      <AdminInput type="number" min="1" step="1" value={draft.quoted_amount_ugx} onChange={(event) => setDraft((current) => ({ ...current, quoted_amount_ugx: event.target.value }))} placeholder="Enter amount in UGX" />
                    </AdminField>
                    <AdminField label="Quotation notes" hint="Customer-facing details: scope, materials, finish, delivery or other terms.">
                      <AdminTextarea rows={4} value={draft.quote_notes} onChange={(event) => setDraft((current) => ({ ...current, quote_notes: event.target.value }))} />
                    </AdminField>
                    <AdminField label="Private internal notes" hint="Only your admin team can see these notes.">
                      <AdminTextarea rows={3} value={draft.admin_notes} onChange={(event) => setDraft((current) => ({ ...current, admin_notes: event.target.value }))} />
                    </AdminField>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={saving} onClick={() => save(request)} className="inline-flex min-h-10 items-center gap-2 bg-forest px-5 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep disabled:opacity-50">
                        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{saving ? 'Saving…' : 'Save changes'}
                      </button>
                      <button type="button" disabled={saving || !draft.quoted_amount_ugx} onClick={() => copyQuotation({ ...request, quoted_amount_ugx: draft.quoted_amount_ugx, quote_notes: draft.quote_notes })} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-4 text-[0.68rem] uppercase tracking-[0.12em] text-forest disabled:opacity-40">
                        <Clipboard className="h-3.5 w-3.5" /> Copy quotation
                      </button>
                      <button type="button" disabled={saving || !draft.quoted_amount_ugx} onClick={() => prepareWhatsAppQuotation({ ...request, quoted_amount_ugx: draft.quoted_amount_ugx, quote_notes: draft.quote_notes })} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-4 text-[0.68rem] uppercase tracking-[0.12em] text-forest disabled:opacity-40">
                        <MessageCircle className="h-3.5 w-3.5" /> Prepare WhatsApp quote
                      </button>
                      <button type="button" disabled={saving || !draft.quoted_amount_ugx} onClick={() => printQuotation({ ...request, quoted_amount_ugx: draft.quoted_amount_ugx, quote_notes: draft.quote_notes })} className="inline-flex min-h-10 items-center gap-2 border border-forest/25 px-4 text-[0.68rem] uppercase tracking-[0.12em] text-forest disabled:opacity-40">
                        <Printer className="h-3.5 w-3.5" /> Print quotation
                      </button>
                      <button type="button" disabled={saving} onClick={() => setOpenId(null)} className="min-h-10 border border-wood/25 px-4 text-[0.68rem] uppercase tracking-[0.16em] text-forest/60 disabled:opacity-50">Close</button>
                    </div>
                    <p className="text-[0.68rem] leading-relaxed text-forest/45">Copy, WhatsApp and print use the amount and notes currently entered, even before you save. Save changes to keep the quotation on the request record. WhatsApp opens a prepared message for staff to review and send.</p>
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
