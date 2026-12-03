import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, XCircle, AlertTriangle, ClipboardCheck, Wallet } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusPill, ZoneBadge } from '../components/ZoneBadge.jsx';
import InspectionModal from '../components/InspectionModal.jsx';

const USE_CASE_OPTIONS = [
  'Wedding Photography',
  'Search & Rescue',
  'Land Surveying',
  'Agriculture',
  'Film Production',
  'Industrial Inspection',
];

export default function OwnerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [inspecting, setInspecting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [newDrone, setNewDrone] = useState({
    title: '',
    brand: 'DJI',
    model: '',
    uinNumber: '',
    weightClass: 'Micro (250g-2kg)',
    useCases: ['Wedding Photography'],
    description: '',
    city: user?.city || 'Mumbai',
    state: 'Maharashtra',
    dailyRate: 5000,
    hourlyRate: 1200,
    weeklyRate: 28000,
    securityDeposit: 15000,
    camera: '4K 60fps Gimbal',
    flightTimeMins: 40,
    maxRangeKm: 12,
    image: '/drones/cinema.svg',
  });

  async function loadAll() {
    const [dronesRes, bookingsRes] = await Promise.all([
      apiRequest('/drones/my-listings'),
      apiRequest('/bookings/my?scope=owner'),
    ]);
    setListings(dronesRes.drones || []);
    setBookings(bookingsRes.bookings || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function toggleUseCase(uc) {
    setNewDrone((prev) => {
      const exists = prev.useCases.includes(uc);
      const next = exists ? prev.useCases.filter((x) => x !== uc) : [...prev.useCases, uc];
      return { ...prev, useCases: next.length ? next : [uc] };
    });
  }

  async function handleCreateDrone(e) {
    e.preventDefault();
    await apiRequest('/drones', {
      method: 'POST',
      body: JSON.stringify({
        title: newDrone.title,
        brand: newDrone.brand,
        model: newDrone.model,
        uinNumber: newDrone.uinNumber,
        weightClass: newDrone.weightClass,
        useCases: newDrone.useCases,
        description: newDrone.description,
        city: newDrone.city,
        state: newDrone.state,
        images: [newDrone.image],
        specs: {
          camera: newDrone.camera,
          flightTimeMins: Number(newDrone.flightTimeMins),
          maxRangeKm: Number(newDrone.maxRangeKm),
        },
        pricing: {
          hourlyRate: Number(newDrone.hourlyRate),
          dailyRate: Number(newDrone.dailyRate),
          weeklyRate: Number(newDrone.weeklyRate),
          securityDeposit: Number(newDrone.securityDeposit),
        },
      }),
    });
    setShowAddForm(false);
    loadAll();
  }

  async function handleBookingStatus(id, status) {
    await apiRequest(`/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  }

  async function handleInspectionSubmit(payload) {
    setSubmitting(true);
    try {
      await apiRequest(`/bookings/${inspecting.booking._id}/inspection`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setInspecting(null);
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRaiseDispute(booking) {
    const reason = window.prompt('Short damage reason:', 'Damaged propeller / gimbal on return');
    if (!reason) return;
    const damageDescription = window.prompt(
      'Describe the damage and repair estimate:',
      'Propeller blades cracked and landing gear bent on return inspection.'
    );
    if (!damageDescription) return;
    const claimed = window.prompt(
      `Claimed deduction from escrow deposit (max ₹${booking.pricing.securityDeposit}):`,
      String(Math.min(5000, booking.pricing.securityDeposit))
    );
    if (!claimed) return;

    await apiRequest('/disputes', {
      method: 'POST',
      body: JSON.stringify({
        bookingId: booking._id,
        reason,
        damageDescription,
        claimedDeductionAmount: Number(claimed),
        evidencePhotos: ['/drones/rescue.svg'],
      }),
    });
    loadAll();
  }

  const totalEarnings = bookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + (b.pricing?.ownerPayout || 0), 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Owner Fleet &amp; Bookings Hub</h1>
          <p className="text-sm text-slate-600">
            Manage drone listings, availability, handover inspections, and payouts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs">
            <span className="flex items-center gap-1 font-semibold text-emerald-700">
              <Wallet className="h-3.5 w-3.5" /> Settled Earnings
            </span>
            <span className="text-base font-extrabold text-emerald-900">
              {formatINR(totalEarnings)}
            </span>
          </div>
          <button onClick={() => setShowAddForm((s) => !s)} className="btn-primary">
            <Plus className="h-4 w-4" /> List a Drone
          </button>
        </div>
      </div>

      {/* Add Drone Form */}
      {showAddForm && (
        <form onSubmit={handleCreateDrone} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Add New Drone Listing</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Listing Title (e.g., DJI Air 3 Wedding Kit)"
              value={newDrone.title}
              onChange={(e) => setNewDrone({ ...newDrone, title: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <input
              required
              placeholder="DGCA UIN (e.g., UA-2026-IN-12345)"
              value={newDrone.uinNumber}
              onChange={(e) => setNewDrone({ ...newDrone, uinNumber: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Brand"
              value={newDrone.brand}
              onChange={(e) => setNewDrone({ ...newDrone, brand: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Model"
              value={newDrone.model}
              onChange={(e) => setNewDrone({ ...newDrone, model: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="City"
              value={newDrone.city}
              onChange={(e) => setNewDrone({ ...newDrone, city: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {USE_CASE_OPTIONS.map((uc) => (
              <button
                key={uc}
                type="button"
                onClick={() => toggleUseCase(uc)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  newDrone.useCases.includes(uc)
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {uc}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Hourly (₹)</label>
              <input
                type="number"
                value={newDrone.hourlyRate}
                onChange={(e) => setNewDrone({ ...newDrone, hourlyRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Daily (₹)</label>
              <input
                type="number"
                value={newDrone.dailyRate}
                onChange={(e) => setNewDrone({ ...newDrone, dailyRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Weekly (₹)</label>
              <input
                type="number"
                value={newDrone.weeklyRate}
                onChange={(e) => setNewDrone({ ...newDrone, weeklyRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Security Deposit (₹)
              </label>
              <input
                type="number"
                value={newDrone.securityDeposit}
                onChange={(e) => setNewDrone({ ...newDrone, securityDeposit: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <textarea
            required
            rows={2}
            placeholder="Drone specifications, included batteries, and usage notes..."
            value={newDrone.description}
            onChange={(e) => setNewDrone({ ...newDrone, description: e.target.value })}
            className="input-field"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit Listing for UIN Verification
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('bookings')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === 'bookings' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Rental Requests ({bookings.length})
        </button>
        <button
          onClick={() => setTab('listings')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === 'listings' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          My Drone Fleet ({listings.length})
        </button>
      </div>

      {tab === 'bookings' ? (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">No rental requests yet.</div>
          ) : (
            bookings.map((b) => (
              <div key={b._id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-900">{b.drone?.title}</h3>
                      <StatusPill status={b.status} />
                      <ZoneBadge zoneType={b.operatingLocation?.zoneType} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Renter: <strong>{b.customer?.name}</strong> ({b.customer?.email}) · Mission:{' '}
                      <strong>{b.intendedUseCase}</strong> in {b.operatingLocation?.city}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(b.startDate).toLocaleDateString()} –{' '}
                      {new Date(b.endDate).toLocaleDateString()} · Owner Payout:{' '}
                      <strong>{formatINR(b.pricing?.ownerPayout)}</strong> · Escrow Deposit:{' '}
                      <strong>{formatINR(b.pricing?.securityDeposit)}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {b.status === 'pending_approval' && (
                      <>
                        <button
                          onClick={() => handleBookingStatus(b._id, 'approved')}
                          className="btn-primary !py-1.5 !px-3 !text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleBookingStatus(b._id, 'rejected')}
                          className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}

                    {b.status === 'approved' && (
                      <button
                        onClick={() => setInspecting({ booking: b, stage: 'handover' })}
                        className="btn-primary !py-1.5 !px-3 !text-xs"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" /> Handover Inspection
                      </button>
                    )}

                    {['active', 'returned'].includes(b.status) && (
                      <>
                        {b.status === 'active' && (
                          <button
                            onClick={() => setInspecting({ booking: b, stage: 'return' })}
                            className="btn-secondary !py-1.5 !px-3 !text-xs"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" /> Return Check
                          </button>
                        )}
                        <button
                          onClick={() => handleBookingStatus(b._id, 'completed')}
                          className="btn-primary !py-1.5 !px-3 !text-xs"
                        >
                          Confirm Safe Return &amp; Release Deposit
                        </button>
                        <button
                          onClick={() => handleRaiseDispute(b)}
                          className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Report Damage
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {listings.map((d) => (
            <div key={d._id} className="card flex gap-4 p-4">
              <img
                src={d.images?.[0] || '/drones/cinema.svg'}
                alt={d.title}
                className="h-24 w-32 rounded-xl object-cover"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900">{d.title}</h3>
                  <StatusPill status={d.verificationStatus} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  UIN: {d.uinNumber} · {d.city}
                </p>
                <p className="mt-2 text-xs font-semibold text-slate-700">
                  Daily: {formatINR(d.pricing?.dailyRate)} · Deposit:{' '}
                  {formatINR(d.pricing?.securityDeposit)}
                </p>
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
