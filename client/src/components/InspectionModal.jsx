import { useState } from 'react';
import { X, Camera, CheckCircle2 } from 'lucide-react';

export default function InspectionModal({ booking, stage, onClose, onSubmit, submitting }) {
  const [conditionSummary, setConditionSummary] = useState('excellent');
  const [checklist, setChecklist] = useState({
    airframeIntact: true,
    propellersIntact: true,
    gimbalCameraWorking: true,
    batteryHealthy: true,
    controllerLinked: true,
  });
  const [notes, setNotes] = useState('');
  const [photoInput, setPhotoInput] = useState('/drones/cinema.svg');

  function toggleItem(key) {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const photoUrls = photoInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onSubmit({ stage, conditionSummary, checklist, notes, photoUrls });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-lg p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {stage === 'handover' ? 'Pre-Handover Inspection' : 'Post-Return Inspection'}
            </h3>
            <p className="text-xs text-slate-500">
              {booking.drone?.title} · UIN {booking.drone?.uinNumber}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Overall Condition
            </label>
            <select
              value={conditionSummary}
              onChange={(e) => setConditionSummary(e.target.value)}
              className="input-field"
            >
              <option value="excellent">Excellent — No visible issues</option>
              <option value="minor_wear">Minor Cosmetic Wear — Fully functional</option>
              <option value="damaged">Damaged — Requires repair / deposit review</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Hardware Checklist
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ['airframeIntact', 'Airframe & Arms Intact'],
                ['propellersIntact', 'Propellers Undamaged'],
                ['gimbalCameraWorking', 'Gimbal & Camera Operational'],
                ['batteryHealthy', 'Batteries & Charger Healthy'],
                ['controllerLinked', 'RC Controller & Telemetry OK'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={checklist[key]}
                    onChange={() => toggleItem(key)}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Camera className="h-3.5 w-3.5" /> Evidence Photo URLs (comma-separated)
              </span>
            </label>
            <input
              type="text"
              value={photoInput}
              onChange={(e) => setPhotoInput(e.target.value)}
              placeholder="https://... or /drones/cinema.svg"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Inspection Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record serial numbers, battery cycles, scratches, or return remarks..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Save Inspection Log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
