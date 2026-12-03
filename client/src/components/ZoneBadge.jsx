const ZONE_STYLES = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  yellow: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ZONE_LABELS = {
  green: 'Green Zone (Open)',
  yellow: 'Yellow Zone (Permission Needed)',
  red: 'Red Zone (Restricted)',
};

export function ZoneBadge({ zoneType = 'green' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        ZONE_STYLES[zoneType] || ZONE_STYLES.green
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          zoneType === 'red'
            ? 'bg-rose-500'
            : zoneType === 'yellow'
              ? 'bg-amber-500'
              : 'bg-emerald-500'
        }`}
      />
      {ZONE_LABELS[zoneType] || zoneType}
    </span>
  );
}

const STATUS_MAP = {
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-sky-50 text-sky-700 border-sky-200',
  active: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  returned: 'bg-teal-50 text-teal-700 border-teal-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-slate-100 text-slate-600 border-slate-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  disputed: 'bg-rose-50 text-rose-700 border-rose-200',
  pending_docs: 'bg-amber-50 text-amber-700 border-amber-200',
  submitted: 'bg-sky-50 text-sky-700 border-sky-200',
  under_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  held: 'bg-amber-50 text-amber-700 border-amber-200',
  released: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  partial_deducted: 'bg-orange-50 text-orange-700 border-orange-200',
  forfeited: 'bg-rose-50 text-rose-700 border-rose-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  open: 'bg-rose-50 text-rose-700 border-rose-200',
  resolved_full_refund: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved_partial_refund: 'bg-amber-50 text-amber-700 border-amber-200',
  resolved_forfeit: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusPill({ status }) {
  const label = String(status || '').replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
        STATUS_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {label}
    </span>
  );
}
