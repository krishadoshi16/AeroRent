import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Lock, Compass, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import DroneCard from '../components/DroneCard.jsx';

const USE_CASES = [
  'All',
  'Wedding Photography',
  'Search & Rescue',
  'Land Surveying',
  'Agriculture',
  'Film Production',
  'Industrial Inspection',
];

const CITIES = ['All', 'Udaipur', 'Bengaluru', 'Mumbai', 'Pune', 'Hyderabad', 'Delhi', 'Jaipur'];

export default function MarketplacePage() {
  const [drones, setDrones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [city, setCity] = useState('All');
  const [useCase, setUseCase] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  async function fetchDrones(overrides = {}) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      const s = overrides.search ?? search;
      const c = overrides.city ?? city;
      const u = overrides.useCase ?? useCase;
      const sd = overrides.startDate ?? startDate;
      const ed = overrides.endDate ?? endDate;

      if (s) params.set('search', s);
      if (c && c !== 'All') params.set('city', c);
      if (u && u !== 'All') params.set('useCase', u);
      if (sd && ed) {
        params.set('startDate', sd);
        params.set('endDate', ed);
      }

      const data = await apiRequest(`/drones?${params.toString()}`);
      setDrones(data.drones || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDrones();
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    fetchDrones();
  }

  function handleUseCasePill(uc) {
    setUseCase(uc);
    fetchDrones({ useCase: uc });
  }

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 py-14 text-white sm:py-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(14,165,233,0.28),_transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              DGCA UIN-Verified Fleet · Escrow Deposit Protection
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Rent Certified Drones for Every Mission Across India
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg">
              From royal wedding cinematography to thermal search &amp; rescue and RTK land
              surveying — book verified drones with built-in Digital Sky zone checks, permission
              assistance, and refundable escrow deposits.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 grid grid-cols-1 gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Model, brand, or mission..."
                className="input-field !pl-9"
              />
            </div>

            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input-field"
              aria-label="City"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Indian Cities' : c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field"
              aria-label="Start date"
            />

            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field"
              aria-label="End date"
            />

            <button type="submit" className="btn-primary w-full">
              <SlidersHorizontal className="h-4 w-4" />
              Find Available Drones
            </button>
          </form>
        </div>
      </section>

      {/* Use Case Pills & Marketplace Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {USE_CASES.map((uc) => (
              <button
                key={uc}
                onClick={() => handleUseCasePill(uc)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  useCase === uc
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {uc}
              </button>
            ))}
          </div>

          <Link
            to="/compliance"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
          >
            Check Airspace Zone First <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-96 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : drones.length === 0 ? (
          <div className="card mt-8 p-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              No drones match your current filters or dates.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing the date range or selecting &ldquo;All&rdquo; cities/use cases.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setCity('All');
                setUseCase('All');
                setStartDate('');
                setEndDate('');
                fetchDrones({ search: '', city: 'All', useCase: 'All', startDate: '', endDate: '' });
              }}
              className="btn-secondary mt-4"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {drones.map((drone) => (
              <DroneCard key={drone._id} drone={drone} />
            ))}
          </div>
        )}
      </section>

      {/* Platform Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Digital Sky Zone &amp; Permission Assist
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Automatically evaluate Green, Yellow, and Red airspace zones for your shooting or
              survey location and submit required documents for authority clearance.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Escrow Security Deposit Protection
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Deposits are held safely in escrow and backed by pre-handover and post-return photo
              checklists, ensuring fair refunds or verified damage settlements.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              UIN-Verified Owners &amp; Fleet
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Every drone listing undergoes admin UIN and owner KYC verification before going live,
              so renters and enterprises book reliable hardware every time.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
