import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileUp, Star, ClipboardCheck } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusPill, ZoneBadge } from '../components/ZoneBadge.jsx';
import InspectionModal from '../components/InspectionModal.jsx';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspecting, setInspecting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadBookings() {
    setLoading(true);
    try {
      const res = await apiRequest('/bookings/my?scope=customer');
      setBookings(res.bookings || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleStatusChange(bookingId, status) {
    await apiRequest(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadBookings();
  }

  async function handleInspectionSubmit(payload) {
    setSubmitting(true);
    try {
      await apiRequest(`/bookings/${inspecting.booking._id}/inspection`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setInspecting(null);
      loadBookings();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadPermissionDoc(permId) {
    const docType = window.prompt('Document Type (e.g., Remote Pilot Certificate / Venue NOC):', 'Venue NOC');
    if (!docType) return;
    const fileUrl = window.prompt('Document URL or Reference:', 'https://aerorent.in/docs/uploaded-noc.pdf');
    if (!fileUrl) return;
    await apiRequest(`/compliance/permissions/${permId}/submit`, {
      method: 'POST',
      body: JSON.stringify({
        documents: [{ name: `${docType}.pdf`, docType, fileUrl }],
      }),
    });
    loadBookings();
  }

  async function handleReview(bookingId) {
    const rating = window.prompt('Rate this drone & owner (1 to 5):', '5');
    if (!rating) return;
    const comment = window.prompt('Share your rental experience:', 'Smooth handover and great flight stability.');
    await apiRequest(`/bookings/${bookingId}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating: Number(rating), comment }),
    });
    loadBookings();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Rentals &amp; Compliance</h1>
          <p className="text-sm text-slate-600">
            Welcome, <strong>{user?.name}</strong> · KYC:{' '}
            <StatusPill status={user?.kycStatus} />
          </p>
        </div>
        <Link to="/" className="btn-primary">
          Browse Drones
        </Link>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-slate-500">Loading your rentals...</div>
      ) : bookings.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold text-slate-800">You have not booked any drones yet.</p>
          <Link to="/" className="btn-primary mt-4">
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{b.drone?.title}</h3>
                    <StatusPill status={b.status} />
                    <ZoneBadge zoneType={b.operatingLocation?.zoneType} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    UIN: {b.drone?.uinNumber} · Mission: <strong>{b.intendedUseCase}</strong> ·{' '}
                    {b.operatingLocation?.city} ({b.operatingLocation?.address || 'City area'})
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Dates: {new Date(b.startDate).toLocaleDateString()} –{' '}
                    {new Date(b.endDate).toLocaleDateString()} ({b.pricing?.days} days) · Owner:{' '}
                    {b.owner?.name} ({b.owner?.phone})
                  </p>
                </div>

                <div className="text-right text-xs">
                  <div className="text-base font-extrabold text-slate-900">
                    {formatINR(b.pricing?.totalPaid)} paid
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-1.5 text-slate-600">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Deposit ({formatINR(b.pricing?.securityDeposit)}):{' '}
                    <StatusPill status={b.depositStatus} />
                  </div>
                  {b.refundedDepositAmount > 0 && (
                    <div className="mt-1 font-semibold text-emerald-700">
                      Refunded: {formatINR(b.refundedDepositAmount)}
                    </div>
                  )}
                </div>
              </div>

              {/* Permission Assistance Box */}
              {b.permissionRequest && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-800">Permission Assistance: </span>
                    <StatusPill status={b.permissionRequest.status} />
                    <span className="ml-2 text-slate-600">
                      Docs uploaded: {b.permissionRequest.submittedDocuments?.length || 0} /{' '}
                      {b.permissionRequest.requiredDocuments?.length || 0}
                    </span>
                  </div>
                  <button
                    onClick={() => handleUploadPermissionDoc(b.permissionRequest._id)}
                    className="btn-secondary !py-1.5 !px-3 !text-xs"
                  >
                    <FileUp className="h-3.5 w-3.5" /> Submit Permission Doc
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {['pending_approval', 'approved'].includes(b.status) && (
                  <button
                    onClick={() => handleStatusChange(b._id, 'cancelled')}
                    className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                  >
                    Cancel Booking
                  </button>
                )}

                {b.status === 'approved' && !b.handoverInspection?.completed && (
                  <button
                    onClick={() => setInspecting({ booking: b, stage: 'handover' })}
                    className="btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" /> Log Handover Condition
                  </button>
                )}

                {b.status === 'active' && (
                  <button
                    onClick={() => setInspecting({ booking: b, stage: 'return' })}
                    className="btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" /> Log Return Condition
                  </button>
                )}

                {['returned', 'completed'].includes(b.status) && !b.review?.rating && (
                  <button
                    onClick={() => handleReview(b._id)}
                    className="btn-secondary !py-1.5 !px-3 !text-xs"
                  >
                    <Star className="h-3.5 w-3.5 text-amber-500" /> Leave Review
                  </button>
                )}

                {b.review?.rating && (
                  <span className="text-xs font-semibold text-amber-700">
                    Your Review: {b.review.rating}/5 ★ — &ldquo;{b.review.comment}&rdquo;
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {inspecting && (
        <InspectionModal
          booking={inspecting.booking}
          stage={inspecting.stage}
          submitting={submitting}
          onClose={() => setInspecting(null)}
          onSubmit={handleInspectionSubmit}
        />
      )}
    </div>
  );
}
