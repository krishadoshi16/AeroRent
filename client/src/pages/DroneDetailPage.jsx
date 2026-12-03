import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Clock,
  Radio,
  Wind,
  Camera,
  AlertTriangle,
  CheckCircle2,
  Star,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ZoneBadge } from '../components/ZoneBadge.jsx';

export default function DroneDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [drone, setDrone] = useState(null);
  const [busyDates, setBusyDates] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split('T')[0];
  const nextDay = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextDay);
  const [intendedUseCase, setIntendedUseCase] = useState('Wedding Photography');
  const [operatingCity, setOperatingCity] = useState('');
  const [operatingAddress, setOperatingAddress] = useState('');
  const [permissionAssistanceRequested, setPermissionAssistanceRequested] = useState(false);

  const [zoneInfo, setZoneInfo] = useState(null);
  const [checkingZone, setCheckingZone] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/drones/${id}`)
      .then((res) => {
        setDrone(res.drone);
        setBusyDates(res.busyDates || []);
        setReviews(res.reviews || []);
        setIntendedUseCase(res.drone.useCases?.[0] || 'Wedding Photography');
        setOperatingCity(res.drone.city || 'Udaipur');
      })
      .catch(() => setDrone(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function runZoneCheck(cityVal = operatingCity, addrVal = operatingAddress, ucVal = intendedUseCase) {
    setCheckingZone(true);
    try {
      const res = await apiRequest('/compliance/check-zone', {
        method: 'POST',
        body: JSON.stringify({
          city: cityVal,
          address: addrVal,
          useCase: ucVal,
        }),
      });
      setZoneInfo(res);
      if (res.zoneType !== 'green') {
        setPermissionAssistanceRequested(true);
      }
    } catch (err) {
      setBookingError(err.message || 'Zone check failed');
    } finally {
      setCheckingZone(false);
    }
  }

  useEffect(() => {
    if (operatingCity) {
      runZoneCheck(operatingCity, operatingAddress, intendedUseCase);
    }
  }, [operatingCity, intendedUseCase]);

  const estimate = useMemo(() => {
    if (!drone || !startDate || !endDate) return null;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (e < s) return null;
    const days = Math.max(1, Math.ceil((e - s) / 86400000) + 1);
    const weeks = Math.floor(days / 7);
    const rem = days % 7;
    const rentalAmount =
      days >= 7 && drone.pricing?.weeklyRate
        ? weeks * drone.pricing.weeklyRate + rem * drone.pricing.dailyRate
        : days * drone.pricing.dailyRate;

    const zoneType = zoneInfo?.zoneType || 'green';
    const assistActive = permissionAssistanceRequested || zoneType !== 'green';
    const permissionFee = assistActive
      ? zoneType === 'red'
        ? 1499
        : zoneType === 'yellow'
          ? 799
          : 299
      : 0;

    const securityDeposit = drone.pricing.securityDeposit;
    return {
      days,
      rentalAmount,
      permissionFee,
      securityDeposit,
      totalPaid: rentalAmount + permissionFee + securityDeposit,
    };
  }, [drone, startDate, endDate, zoneInfo, permissionAssistanceRequested]);

  async function handleBook(e) {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingError('');
    setSubmitting(true);
    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          droneId: drone._id,
          startDate,
          endDate,
          intendedUseCase,
          operatingLocation: {
            city: operatingCity,
            address: operatingAddress,
          },
          permissionAssistanceRequested,
        }),
      });
      navigate('/dashboard/customer');
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-7xl p-8 text-center text-slate-500">Loading drone details...</div>;
  }
  if (!drone) {
    return <div className="mx-auto max-w-7xl p-8 text-center text-rose-600">Drone listing not found.</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left 2 Columns: Drone Info & Specs */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card overflow-hidden">
            <img
              src={drone.images?.[0] || '/drones/cinema.svg'}
              alt={drone.title}
              className="h-72 w-full bg-slate-900 object-cover sm:h-96"
            />
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                  {drone.brand} · {drone.model}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  DGCA UIN Verified: {drone.uinNumber}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {drone.weightClass}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {drone.title}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-sky-600" /> {drone.city}, {drone.state}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  {drone.ratingAvg || 'New'} ({drone.ratingCount} reviews)
                </span>
                <span>
                  Owner: <strong>{drone.owner?.name}</strong>
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">{drone.description}</p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Camera className="h-3.5 w-3.5" /> Payload / Camera
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-900">{drone.specs?.camera}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> Flight Time
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {drone.specs?.flightTimeMins} mins
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Radio className="h-3.5 w-3.5" /> Max Range
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {drone.specs?.maxRangeKm} km
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Wind className="h-3.5 w-3.5" /> Wind Limit
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {drone.specs?.windResistanceKmh} km/h
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Owner Rental Conditions
                </p>
                <p className="mt-1 text-sm text-slate-600">{drone.usageConditions}</p>
              </div>
            </div>
          </div>

          {/* Upcoming Reserved Dates */}
          {busyDates.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-900">Currently Reserved Dates</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {busyDates.map((b) => (
                  <span
                    key={b._id}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                  >
                    {new Date(b.startDate).toLocaleDateString()} –{' '}
                    {new Date(b.endDate).toLocaleDateString()} ({b.status.replace(/_/g, ' ')})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="card p-6">
            <h3 className="text-base font-bold text-slate-900">Renter Reviews</h3>
            {reviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No written reviews yet for this drone.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <div key={r._id} className="border-b border-slate-100 pb-3 last:border-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{r.customer?.name}</span>
                      <span className="font-bold text-amber-600">{r.review.rating} / 5 ★</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{r.review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Booking & Airspace Compliance Checkout */}
        <div className="lg:col-span-1">
          <form onSubmit={handleBook} className="card sticky top-20 space-y-4 p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-2xl font-extrabold text-slate-900">
                  {formatINR(drone.pricing.dailyRate)}
                </span>
                <span className="text-sm text-slate-500"> / day</span>
              </div>
              <div className="text-right text-xs text-slate-500">
                <div>Weekly: {formatINR(drone.pricing.weeklyRate)}</div>
                <div>Deposit: {formatINR(drone.pricing.securityDeposit)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">End Date</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Intended Use Case
              </label>
              <select
                value={intendedUseCase}
                onChange={(e) => setIntendedUseCase(e.target.value)}
                className="input-field"
              >
                {drone.useCases?.map((uc) => (
                  <option key={uc} value={uc}>
                    {uc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Operating City
              </label>
              <input
                type="text"
                required
                value={operatingCity}
                onChange={(e) => setOperatingCity(e.target.value)}
                placeholder="e.g., Udaipur, Mumbai, Bengaluru"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Venue / Site Address (for Airspace Zone Check)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={operatingAddress}
                  onChange={(e) => setOperatingAddress(e.target.value)}
                  placeholder="e.g., City Palace, Airport Rd, Farm Plot"
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={() => runZoneCheck()}
                  disabled={checkingZone}
                  className="btn-secondary shrink-0 !px-3"
                >
                  Check
                </button>
              </div>
            </div>

            {/* Instant Zone Compliance Result */}
            {zoneInfo && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <ZoneBadge zoneType={zoneInfo.zoneType} />
                  <span className="text-[11px] font-medium text-slate-500">Digital Sky Check</span>
                </div>
                <p className="mt-2 leading-relaxed text-slate-600">{zoneInfo.advisory}</p>
                {zoneInfo.zoneType === 'red' && (
                  <p className="mt-2 flex items-start gap-1.5 font-semibold text-rose-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    AeroRent facilitates paperwork only; Red Zone flights require direct Central
                    Govt / DGCA approval.
                  </p>
                )}

                <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
                  <input
                    type="checkbox"
                    checked={permissionAssistanceRequested || zoneInfo.zoneType !== 'green'}
                    disabled={zoneInfo.zoneType !== 'green'}
                    onChange={(e) => setPermissionAssistanceRequested(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-sky-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-800">
                      Include AeroRent Permission Assistance
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {zoneInfo.zoneType === 'green'
                        ? 'Optional venue NOC & documentation guidance (₹299)'
                        : `Required workflow for ${zoneInfo.zoneType.toUpperCase()} zone compliance`}
                    </div>
                  </div>
                </label>
              </div>
            )}

            {/* Transparent Escrow Breakdown */}
            {estimate && (
              <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Rental ({estimate.days} day{estimate.days > 1 ? 's' : ''})</span>
                  <span>{formatINR(estimate.rentalAmount)}</span>
                </div>
                {estimate.permissionFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Permission Assistance Fee</span>
                    <span>{formatINR(estimate.permissionFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-emerald-700">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" /> Refundable Escrow Deposit
                  </span>
                  <span className="font-semibold">{formatINR(estimate.securityDeposit)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                  <span>Total Due Now (Escrow)</span>
                  <span>{formatINR(estimate.totalPaid)}</span>
                </div>
              </div>
            )}

            {bookingError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {bookingError}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              <CheckCircle2 className="h-4 w-4" />
              {user
                ? submitting
                  ? 'Creating Booking & Escrow Hold...'
                  : 'Confirm Booking & Escrow Deposit'
                : 'Sign In to Book Drone'}
            </button>

            <p className="text-center text-[11px] text-slate-500">
              Deposit is refunded automatically upon safe return &amp; inspection sign-off.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
