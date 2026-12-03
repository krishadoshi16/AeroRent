import { Link } from 'react-router-dom';
import { MapPin, Star, Clock, Shield, Radio } from 'lucide-react';
import { formatINR } from '../api/client.js';

export default function DroneCard({ drone }) {
  const imageSrc = drone.images?.[0] || '/drones/cinema.svg';

  return (
    <Link
      to={`/drones/${drone._id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-48 overflow-hidden bg-slate-900">
        <img
          src={imageSrc}
          alt={drone.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {drone.featured && (
            <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
              Featured
            </span>
          )}
          <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-100 backdrop-blur">
            UIN: {drone.uinNumber}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">
              {drone.brand} · {drone.weightClass?.split(' ')[0]}
            </p>
            <h3 className="mt-0.5 line-clamp-2 text-base font-bold text-slate-900 group-hover:text-sky-700">
              {drone.title}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            {drone.ratingAvg ? drone.ratingAvg.toFixed(1) : 'New'}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {drone.useCases?.slice(0, 3).map((uc) => (
            <span
              key={uc}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {uc}
            </span>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-100 py-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span className="truncate">{drone.city}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>{drone.specs?.flightTimeMins}m flight</span>
          </div>
          <div className="flex items-center gap-1">
            <Radio className="h-3.5 w-3.5 text-slate-400" />
            <span>{drone.specs?.maxRangeKm}km range</span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <span className="text-lg font-extrabold text-slate-900">
              {formatINR(drone.pricing?.dailyRate)}
            </span>
            <span className="text-xs text-slate-500"> / day</span>
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <Shield className="h-3 w-3 text-emerald-600" />
              Deposit: {formatINR(drone.pricing?.securityDeposit)}
            </div>
          </div>
          <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 group-hover:bg-sky-600 group-hover:text-white">
            Book & Check Zone
          </span>
        </div>
      </div>
    </Link>
  );
}
