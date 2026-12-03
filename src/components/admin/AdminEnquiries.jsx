import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AdminSection, AdminSelect } from './fields';
import { shortDate } from '@/lib/format';

const asArray = (result) => (Array.isArray(result) ? result : result?.items || []);
const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'replied', label: 'Replied' },
  { value: 'closed', label: 'Closed' },
];

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [message, setMessage] = useState('');

  const load = () =>
    base44.entities.Enquiry.list({ sort: '-created_date', limit: 100 })
      .then((result) => setEnquiries(asArray(result)))
      .catch(() => setEnquiries([]));

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (enquiry, status) => {
    try {
      await base44.entities.Enquiry.update(enquiry.id, { status });
      load();
    } catch {
      setMessage('That enquiry could not be updated.');
    }
  };

  const remove = async (enquiry) => {
    if (!window.confirm('Delete this enquiry?')) return;
    try {
      await base44.entities.Enquiry.delete(enquiry.id);
      load();
    } catch {
      setMessage('That enquiry could not be deleted.');
    }
  };

  return (
    <AdminSection title="Enquiries" description="Messages from the contact form and order-update requests.">
      {message && <p className="mb-4 border border-destructive/20 bg-destructive/5 px-4 py-2.5 text-[0.78rem] text-destructive">{message}</p>}
      <div className="divide-y divide-wood/15 border-y border-wood/20">
        {enquiries.map((enquiry) => (
          <div key={enquiry.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
            <div className="flex-1">
              <p className="text-sm text-forest">
                {enquiry.name}
                {enquiry.subject ? <span className="text-forest/45"> · {enquiry.subject}</span> : null}
              </p>
              <p className="text-[0.7rem] text-forest/45">
                {[enquiry.phone, enquiry.email, enquiry.order_ref, shortDate(enquiry.created_date)].filter(Boolean).join(' · ')}
              </p>
              <p className="mt-2 whitespace-pre-line text-[0.82rem] leading-relaxed text-forest/70">{enquiry.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <AdminSelect
                value={enquiry.status || 'new'}
                onChange={(event) => setStatus(enquiry, event.target.value)}
                options={STATUSES}
                className="!mt-0 !min-h-9 !w-32"
              />
              <button type="button" onClick={() => remove(enquiry)} aria-label="Delete enquiry" className="flex h-9 w-9 items-center justify-center border border-wood/25 text-forest/40 hover:border-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {!enquiries.length && <p className="py-8 text-center text-sm text-forest/45">No enquiries yet.</p>}
      </div>
    </AdminSection>
  );
}