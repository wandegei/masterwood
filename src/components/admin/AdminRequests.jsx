import { useEffect, useState } from 'react';
import { ChevronDown, FileImage } from 'lucide-react';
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

export default function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState({});
  const [message, setMessage] = useState('');
  const [photoError, setPhotoError] = useState('');

  const load = () =>
    base44.entities.CustomRequest.list({ sort: '-created_date', limit: 100 })
      .then((result) => setRequests(asArray(result)))
      .catch(() => setRequests([]));

  useEffect(() => {
    load();
  }, []);

  const startEdit = (request) => {
    setOpenId(request.id);
    setPhotoError('');
    setDraft({
      status: request.status || 'new',
      quoted_amount_ugx: request.quoted_amount_ugx || '',
      quote_notes: request.quote_notes || '',
      admin_notes: request.admin_notes || '',
    });
  };

  const save = async (request) => {
    try {
      await base44.entities.CustomRequest.update(request.id, {
        status: draft.status,
        quoted_amount_ugx: draft.quoted_amount_ugx ? Number(draft.quoted_amount_ugx) : undefined,
        quote_notes: draft.quote_notes,
        admin_notes: draft.admin_notes,
      });
      setMessage(`Request ${request.request_ref || ''} updated.`);
      setOpenId(null);
      load();
    } catch {
      setMessage('That request could not be updated.');
    }
  };

  const openPhoto = async (fileUri) => {
    setPhotoError('');
    try {
      const result = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 300 });
      if (result?.signed_url) window.open(result.signed_url, '_blank', 'noopener');
      else setPhotoError('That photograph could not be opened.');
    } catch {
      setPhotoError('That photograph could not be opened.');
    }
  };

  return (
    <AdminSection title="Custom requests" description="Every commission enquiry, with its photographs and quotation fields.">
      {message && <p className="mb-4 border border-forest/20 bg-forest/5 px-4 py-2.5 text-[0.78rem] text-forest">{message}</p>}

      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {requests.map((request) => (
          <div key={request.id} className="py-3">
            <button type="button" onClick={() => (openId === request.id ? setOpenId(null) : startEdit(request))} className="flex w-full flex-wrap items-center gap-3 text-left">
              <div className="flex-1">
                <p className="text-sm text-forest">{request.name} <span className="font-mono text-[0.7rem] text-forest/40">{request.request_ref}</span></p>
                <p className="text-[0.72rem] text-forest/45">{request.project_type} · {request.phone} · {shortDate(request.created_date)}</p>
              </div>
              {request.budget_ugx ? <p className="text-[0.75rem] text-forest/60">Budget {formatUGX(request.budget_ugx)}</p> : null}
              <span className="border border-forest/20 bg-forest/5 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-forest">{request.status}</span>
              <ChevronDown className={`h-4 w-4 text-forest/35 transition-transform ${openId === request.id ? 'rotate-180' : ''}`} />
            </button>

            {openId === request.id && (
              <div className="mt-4 grid gap-6 border border-wood/20 bg-ivory/60 p-4 lg:grid-cols-2">
                <div className="space-y-2 text-[0.82rem] leading-relaxed text-forest/70">
                  <p className="field-label">Requirements</p>
                  <p>{request.description}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[0.78rem]">
                    {[['Room', request.room], ['Dimensions', request.dimensions], ['Material', request.materials], ['Finish', request.finishes], ['Timeline', request.timeline], ['Delivery', request.delivery_city], ['Email', request.email]]
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-forest/40">{label}</dt>
                          <dd className="text-forest/75">{value}</dd>
                        </div>
                      ))}
                  </dl>
                  {!!request.file_uris?.length && (
                    <div className="pt-2">
                      <p className="field-label">Reference photographs</p>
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
                  <AdminField label="Status">
                    <AdminSelect value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} options={STATUSES} />
                  </AdminField>
                  <AdminField label="Quoted amount (UGX)">
                    <AdminInput type="number" min="0" value={draft.quoted_amount_ugx} onChange={(e) => setDraft({ ...draft, quoted_amount_ugx: e.target.value })} />
                  </AdminField>
                  <AdminField label="Quotation notes (for the customer)">
                    <AdminTextarea rows={3} value={draft.quote_notes} onChange={(e) => setDraft({ ...draft, quote_notes: e.target.value })} />
                  </AdminField>
                  <AdminField label="Internal notes">
                    <AdminTextarea rows={2} value={draft.admin_notes} onChange={(e) => setDraft({ ...draft, admin_notes: e.target.value })} />
                  </AdminField>
                  <button type="button" onClick={() => save(request)} className="min-h-10 bg-forest px-5 text-[0.68rem] uppercase tracking-[0.16em] text-ivory hover:bg-forest-deep">Save changes</button>
                </div>
              </div>
            )}
          </div>
        ))}
        {!requests.length && <p className="py-8 text-center text-sm text-forest/45">No custom requests yet.</p>}
      </div>
    </AdminSection>
  );
}