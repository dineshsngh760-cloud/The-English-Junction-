import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { EnquiryRecord, EnquiryStatus } from '../../types/site';
import { cleanPhoneDigits } from '../../utils/siteLogic';

interface EnquiriesManagerProps {
  authToken: string;
  onNotify: (text: string, isError?: boolean) => void;
}

const STATUS_BADGES: Record<EnquiryStatus, string> = {
  new: 'bg-[#4B7BFF]/20 text-[#9CC0FF] border-[#4B7BFF]/40',
  contacted: 'bg-[#F5B951]/18 text-[#F8D07E] border-[#F5B951]/40',
  enrolled: 'bg-emerald-500/18 text-emerald-300 border-emerald-400/35',
};

export function EnquiriesManager({ authToken, onNotify }: EnquiriesManagerProps) {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [source, setSource] = useState<'supabase' | 'local_dev_json'>('local_dev_json');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | EnquiryStatus>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const loadEnquiries = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/enquiries', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('Enquiry inbox needs the live backend server.');
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not load student enquiries.');
      }
      setEnquiries(Array.isArray(json.enquiries) ? json.enquiries : []);
      setSource(json.storageMode === 'supabase' ? 'supabase' : 'local_dev_json');
      if (json.notice) setNotice(json.notice);
    } catch (err: any) {
      setError(err?.message || 'Unable to load enquiries right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update status.');
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      onNotify(`Marked enquiry as ${status}.`);
    } catch (err: any) {
      onNotify(err?.message || 'Could not update status.', true);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student enquiry record?')) return;
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete enquiry.');
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      onNotify('Enquiry deleted.');
    } catch (err: any) {
      onNotify(err?.message || 'Could not delete enquiry.', true);
    }
  };

  const visible = filter === 'all' ? enquiries : enquiries.filter((e) => e.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-[18px] font-bold text-white">Student Enquiries</h3>
          <p className="text-[12.5px] text-[#9FB0CC] flex items-center gap-1.5 mt-0.5">
            <Database className="w-3.5 h-3.5 text-[#F5B951]" />
            <span>
              {source === 'supabase'
                ? 'Synced with Supabase PostgreSQL'
                : 'Local backup inbox (add SUPABASE_SERVICE_ROLE_KEY for full SQL inbox)'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={loadEnquiries}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#0F182B] border border-white/15 text-[12.5px] font-semibold text-white hover:border-[#4B7BFF] transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#4B7BFF]/12 border border-[#4B7BFF]/30 px-4 py-3 text-[12.5px] text-[#C8DCFF]">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-500/12 border border-rose-400/30 px-4 py-3 text-[12.5px] text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(['all', 'new', 'contacted', 'enrolled'] as const).map((tab) => {
          const count = tab === 'all' ? enquiries.length : enquiries.filter((e) => e.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-[8px] text-[12px] font-semibold border transition-colors cursor-pointer capitalize ${
                filter === tab
                  ? 'bg-[#4B7BFF] text-white border-[#4B7BFF]'
                  : 'bg-[#070B14] text-[#9FB0CC] border-white/12 hover:text-white'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[#9FB0CC] text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading student enquiries...
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl bg-[#070B14] border border-white/10 p-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-[#F5B951]/70 mx-auto mb-2" />
          <p className="text-sm font-semibold text-white">No enquiries in this view yet</p>
          <p className="mt-1 text-[12.5px] text-[#7D91B5]">
            When students submit the website enquiry form, their details appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const digits = cleanPhoneDigits(item.mobile);
            const waNumber = digits.length === 10 ? `91${digits}` : digits;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#070B14] border border-white/10 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-[15px] font-bold text-white">{item.fullName}</p>
                    <p className="text-[12.5px] text-[#9FB0CC] font-mono-tabular">
                      {item.mobile} · {item.course}
                      {item.preferredBatch ? ` · ${item.preferredBatch}` : ''}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider border ${
                      STATUS_BADGES[item.status]
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {item.message && (
                  <p className="text-[13px] text-[#C9D6EC] leading-relaxed bg-[#0F182B] rounded-lg px-3 py-2 border border-white/6">
                    {item.message}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-[12px]">
                  <span className="text-[#7D91B5]">
                    Prefers {item.contactPreference} ·{' '}
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Update status for ${item.fullName}`}
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.id, e.target.value as EnquiryStatus)}
                      className="rounded-lg bg-[#0F182B] border border-white/15 px-2.5 py-1 text-[12px] text-white outline-none focus:border-[#4B7BFF]"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="enrolled">Enrolled</option>
                    </select>
                    <a
                      href={`tel:+${waNumber}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16233D] text-white hover:bg-[#1E2E50]"
                    >
                      <Phone className="w-3 h-3 text-[#F5B951]" />
                      Call
                    </a>
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4B7BFF] text-white hover:bg-[#5E8BFF]"
                    >
                      <MessageCircle className="w-3 h-3" />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete enquiry from ${item.fullName}`}
                      className="inline-flex items-center justify-center p-1.5 rounded-lg bg-rose-500/12 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
