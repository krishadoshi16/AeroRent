import { useEffect, useState } from 'react';
import { ShieldAlert, ExternalLink, FileCheck2, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusPill, ZoneBadge } from '../components/ZoneBadge.jsx';

const PRESET_LOCATIONS = [
  { label: 'Udaipur City Palace (Wedding Heritage)', city: 'Udaipur', address: 'City Palace Heritage Courtyard', lat: 24.5764, lng: 73.6835 },
  { label: 'Delhi IGI Airport Perimeter (No-Fly Red)', city: 'Delhi', address: 'IGI Airport Terminal 3', lat: 28.5562, lng: 77.1 },
  { label: 'Mulshi Agricultural Valley, Pune (Green)', city: 'Pune', address: 'Mulshi Valley Farm Plot', lat: 18.5011, lng: 73.513 },
  { label: 'Mumbai Bandra Film Studio (Yellow)', city: 'Mumbai', address: 'Bandra Reclamation Promenade', lat: 19.0544, lng: 72.82 },
];

export default function CompliancePage() {
  const { user } = useAuth();
  const [city, setCity] = useState('Udaipur');
  const [address, setAddress] = useState('City Palace Heritage Courtyard');
  const [lat, setLat] = useState('24.5764');
  const [lng, setLng] = useState('73.6835');
  const [useCase, setUseCase] = useState('Wedding Photography');

  const [evaluation, setEvaluation] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [evaluating, setEvaluating] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [docModal, setDocModal] = useState(null); // { permId, docType, fileUrl }
  const [uploadingDoc, setUploadingDoc] = useState(false);

  async function runCheckZone(params = { city, address, lat, lng, useCase }) {
    setEvaluating(true);
    setError('');
    try {
      const res = await apiRequest('/compliance/check-zone', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setEvaluation(res);
    } catch (err) {
      setError(err.message || 'Failed to evaluate airspace zone');
    } finally {
      setEvaluating(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    runCheckZone({ city, address, lat, lng, useCase });
  }

  async function loadPermissions() {
    if (!user) return;
    try {
      const res = await apiRequest('/compliance/permissions');
      setPermissions(res.permissions || []);
    } catch (err) {
      setError(err.message || 'Could not load permission requests');
    }
  }

  useEffect(() => {
    runCheckZone({ city, address, lat, lng, useCase });
    loadPermissions();
  }, [user]);

  function applyPreset(preset) {
    const nextLat = String(preset.lat);
    const nextLng = String(preset.lng);
    setCity(preset.city);
    setAddress(preset.address);
    setLat(nextLat);
    setLng(nextLng);
    setMessage('');
    runCheckZone({
      city: preset.city,
      address: preset.address,
      lat: nextLat,
      lng: nextLng,
      useCase,
    });
  }

  async function handleRequestAssistance() {
    if (!user) return;
    setRequesting(true);
    setMessage('');
    setError('');
    try {
      await apiRequest('/compliance/permissions', {
        method: 'POST',
        body: JSON.stringify({
          useCase,
          operatingLocation: {
            city,
            address,
            lat: lat ? Number(lat) : undefined,
            lng: lng ? Number(lng) : undefined,
          },
        }),
      });
      setMessage('Permission assistance ticket created! Upload your documents below.');
      await loadPermissions();
    } catch (err) {
      setError(err.message || 'Failed to create permission assistance request');
    } finally {
      setRequesting(false);
    }
  }

  function openDocModal(permId, docType) {
    const slug = docType.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setDocModal({
      permId,
      docType,
      fileUrl: `https://aerorent.in/docs/${slug}.pdf`,
    });
  }

  async function handleDocSubmit(e) {
    e.preventDefault();
    if (!docModal?.fileUrl?.trim()) return;
    setUploadingDoc(true);
    setError('');
    try {
      await apiRequest(`/compliance/permissions/${docModal.permId}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          documents: [
            {
              name: `${docModal.docType}.pdf`,
              docType: docModal.docType,
              fileUrl: docModal.fileUrl.trim(),
            },
          ],
        }),
      });
      setDocModal(null);
      await loadPermissions();
    } catch (err) {
      setError(err.message || 'Failed to submit document');
    } finally {
      setUploadingDoc(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Airspace Zone &amp; Permission Compliance Engine
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check India DGCA Digital Sky zone status (Green / Yellow / Red), view mandatory
            documents, and submit permission assistance requests.
          </p>
        </div>
        <a
          href="https://digitalsky.dgca.gov.in/"
          target="_blank"
          rel="noreferrer"
          className="btn-secondary"
        >
          DGCA Digital Sky Portal <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESET_LOCATIONS.map((p) => {
          const isSelected = city === p.city && address === p.address;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                isSelected
                  ? 'border-sky-600 bg-sky-50 text-sky-700 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Zone Checker Form */}
        <form onSubmit={handleFormSubmit} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">1. Evaluate Operating Location</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mission Type</label>
              <select
                value={useCase}
                onChange={(e) => {
                  const nextUc = e.target.value;
                  setUseCase(nextUc);
                  runCheckZone({ city, address, lat, lng, useCase: nextUc });
                }}
                className="input-field"
              >
                <option>Wedding Photography</option>
                <option>Search &amp; Rescue</option>
                <option>Land Surveying</option>
                <option>Agriculture</option>
                <option>Film Production</option>
                <option>Industrial Inspection</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Venue / Exact Location Name
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Latitude (Optional)
              </label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Longitude (Optional)
              </label>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={evaluating} className="btn-primary w-full">
            {evaluating ? 'Evaluating Zone...' : 'Evaluate Digital Sky Airspace Zone'}
          </button>
        </form>

        {/* Evaluation Output */}
        <div className="card flex flex-col justify-between p-6">
          {evaluation ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">2. Zone Assessment Result</h2>
                <ZoneBadge zoneType={evaluation.zoneType} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <strong>Matched Corridor:</strong> {evaluation.matchedAnchor}
              </div>

              <p className="text-sm leading-relaxed text-slate-700">{evaluation.advisory}</p>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Required Compliance Documents
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {evaluation.requiredDocuments?.map((doc) => (
                    <li key={doc} className="flex items-center gap-2 text-sm text-slate-700">
                      <FileCheck2 className="h-4 w-4 text-sky-600" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{evaluation.disclaimer}</span>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-slate-500">
              {evaluating ? 'Evaluating airspace zone...' : 'Enter a location and click Evaluate.'}
            </div>
          )}

          {user && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={requesting}
                onClick={handleRequestAssistance}
                className="btn-secondary w-full"
              >
                <Send className="h-4 w-4" />
                {requesting
                  ? 'Creating Request...'
                  : 'Create Permission Assistance Request for This Location'}
              </button>
              {message && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> {message}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* User's Permission Requests */}
      {user && (
        <div className="card p-6">
          <h2 className="text-lg font-bold text-slate-900">Your Permission Assistance Requests</h2>
          {permissions.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              No permission requests yet. Requests created during Yellow/Red zone bookings or above
              appear here.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {permissions.map((perm) => (
                <div key={perm._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">
                        {perm.operatingLocation?.city} — {perm.useCase}
                      </span>
                      <p className="text-xs text-slate-500">{perm.operatingLocation?.address}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <ZoneBadge zoneType={perm.zoneType} />
                      <StatusPill status={perm.status} />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {perm.requiredDocuments?.map((docName) => {
                      const uploaded = perm.submittedDocuments?.some(
                        (d) => d.docType === docName
                      );
                      return (
                        <button
                          key={docName}
                          type="button"
                          onClick={() => openDocModal(perm._id, docName)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            uploaded
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {uploaded ? '✓ ' : '+ Upload '}
                          {docName}
                        </button>
                      );
                    })}
                  </div>

                  {perm.adminNotes && (
                    <p className="mt-2 text-xs text-slate-600">
                      <strong>Compliance Desk Note:</strong> {perm.adminNotes}{' '}
                      {perm.authorityReference ? `(Ref: ${perm.authorityReference})` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline Document Submission Modal (avoids browser window.prompt blockers) */}
      {docModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleDocSubmit} className="card w-full max-w-md space-y-4 p-6">
            <h3 className="text-base font-bold text-slate-900">Submit Compliance Document</h3>
            <p className="text-xs text-slate-600">
              Document Type: <strong>{docModal.docType}</strong>
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Document Link / Reference
              </label>
              <input
                type="text"
                required
                value={docModal.fileUrl}
                onChange={(e) => setDocModal({ ...docModal, fileUrl: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocModal(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={uploadingDoc} className="btn-primary">
                {uploadingDoc ? 'Submitting...' : 'Submit Document'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
