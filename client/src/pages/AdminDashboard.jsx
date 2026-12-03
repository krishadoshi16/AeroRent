import { useEffect, useState } from 'react';
import { ShieldCheck, Scale, Users, Plane, FileCheck2, IndianRupee } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client.js';
import { StatusPill, ZoneBadge } from '../components/ZoneBadge.jsx';

export default function AdminDashboard() {
  const [tab, setTab] = useState('disputes');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [drones, setDrones] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [disputes, setDisputes] = useState([]);

  async function loadAdminData() {
    const [ov, us, dr, pm, dp] = await Promise.all([
      apiRequest('/admin/overview'),
      apiRequest('/admin/users'),
      apiRequest('/admin/drones'),
      apiRequest('/compliance/permissions'),
      apiRequest('/disputes'),
    ]);
    setStats(ov.stats);
    setUsers(us.users || []);
    setDrones(dr.drones || []);
    setPermissions(pm.permissions || []);
    setDisputes(dp.disputes || []);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function verifyUser(id, kycStatus, isSuspended) {
    await apiRequest(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ kycStatus, isSuspended }),
    });
    loadAdminData();
  }

  async function verifyDrone(id, verificationStatus, featured) {
    await apiRequest(`/admin/drones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus, featured }),
    });
    loadAdminData();
  }

  async function updatePermission(perm, status) {
    const authorityReference = window.prompt(
      'Enter Digital Sky / Authority Reference (optional):',
      perm.authorityReference || 'DSKY-ATC-2026-8841'
    );
    const adminNotes = window.prompt(
      'Compliance desk notes:',
      perm.adminNotes || 'Reviewed submitted documents.'
    );
    await apiRequest(`/compliance/permissions/${perm._id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, authorityReference, adminNotes }),
    });
    loadAdminData();
  }

  async function resolveDispute(dispute, outcome) {
    let deductedAmount = 0;
    if (outcome === 'partial_deduction') {
      const val = window.prompt(
        `Enter verified repair deduction from ₹${dispute.booking?.pricing?.securityDeposit} deposit:`,
        String(dispute.claimedDeductionAmount || 0)
      );
      if (val === null) return;
      deductedAmount = Number(val);
    }
    const resolutionNotes =
      window.prompt('Resolution notes for owner and customer:', 'Settled based on return inspection evidence.') ||
      '';

    await apiRequest(`/disputes/${dispute._id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ outcome, deductedAmount, resolutionNotes }),
    });
    loadAdminData();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">AeroRent Admin Control Tower</h1>
        <p className="text-sm text-slate-600">
          Platform revenue, UIN/KYC verification, permission assistance queue, and escrow disputes.
        </p>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <IndianRupee className="h-4 w-4 text-sky-600" /> Rental GMV
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">
              {formatINR(stats.grossRentalVolume)}
            </div>
            <div className="text-xs text-slate-500">
              Commission: {formatINR(stats.commissionRevenue)}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Escrow Deposits Held
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">
              {formatINR(stats.heldEscrowDeposits)}
            </div>
            <div className="text-xs text-slate-500">
              Permission Fees: {formatINR(stats.permissionFeeRevenue)}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <FileCheck2 className="h-4 w-4 text-amber-600" /> Compliance Queue
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">
              {stats.pendingPermissions}
            </div>
            <div className="text-xs text-slate-500">
              Pending Drone UINs: {stats.pendingDrones}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Scale className="h-4 w-4 text-rose-600" /> Open Disputes
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">{stats.openDisputes}</div>
            <div className="text-xs text-slate-500">
              {stats.totalUsers} Users · {stats.totalDrones} Drones
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          ['disputes', `Damage Disputes (${disputes.length})`, Scale],
          ['permissions', `Permission Requests (${permissions.length})`, FileCheck2],
          ['drones', `Drone UIN Verification (${drones.length})`, Plane],
          ['users', `Users & KYC (${users.length})`, Users],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === key ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'disputes' && (
        <div className="space-y-4">
          {disputes.map((d) => (
            <div key={d._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900">{d.reason}</h3>
                    <StatusPill status={d.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Drone: <strong>{d.drone?.title}</strong> · Reported by {d.reportedBy?.name}{' '}
                    against {d.againstUser?.name}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">{d.damageDescription}</p>
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    Deposit Held: {formatINR(d.booking?.pricing?.securityDeposit)} · Claimed
                    Deduction: {formatINR(d.claimedDeductionAmount)}
                  </p>
                  {d.resolutionNotes && (
                    <p className="mt-1 text-xs text-emerald-700">
                      Resolution: {d.resolutionNotes} (Deducted:{' '}
                      {formatINR(d.resolvedDeductionAmount)})
                    </p>
                  )}
                </div>

                {['open', 'under_review'].includes(d.status) && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => resolveDispute(d, 'full_refund')}
                      className="btn-secondary !py-1.5 !px-3 !text-xs"
                    >
                      Full Refund to Renter
                    </button>
                    <button
                      onClick={() => resolveDispute(d, 'partial_deduction')}
                      className="btn-primary !py-1.5 !px-3 !text-xs"
                    >
                      Partial Deduction
                    </button>
                    <button
                      onClick={() => resolveDispute(d, 'forfeit')}
                      className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                    >
                      Forfeit Full Deposit
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'permissions' && (
        <div className="space-y-4">
          {permissions.map((p) => (
            <div key={p._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900">
                      {p.operatingLocation?.city} — {p.useCase}
                    </h3>
                    <ZoneBadge zoneType={p.zoneType} />
                    <StatusPill status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Applicant: {p.customer?.name} ({p.customer?.email}) · Docs:{' '}
                    {p.submittedDocuments?.length || 0} / {p.requiredDocuments?.length || 0}
                  </p>
                  {p.authorityReference && (
                    <p className="mt-1 text-xs text-sky-700">
                      Ref: {p.authorityReference} — {p.adminNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => updatePermission(p, 'under_review')}
                    className="btn-secondary !py-1.5 !px-3 !text-xs"
                  >
                    Mark Under Review
                  </button>
                  <button
                    onClick={() => updatePermission(p, 'approved')}
                    className="btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    Record Authority Approval
                  </button>
                  <button
                    onClick={() => updatePermission(p, 'rejected')}
                    className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'drones' && (
        <div className="space-y-3">
          {drones.map((d) => (
            <div key={d._id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900">{d.title}</h3>
                  <StatusPill status={d.verificationStatus} />
                </div>
                <p className="text-xs text-slate-500">
                  UIN: {d.uinNumber} · Owner: {d.owner?.name} · {d.city} ·{' '}
                  {formatINR(d.pricing?.dailyRate)}/day
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => verifyDrone(d._id, 'approved', !d.featured)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  {d.featured ? 'Unfeature' : 'Feature'}
                </button>
                <button
                  onClick={() => verifyDrone(d._id, 'approved', d.featured)}
                  className="btn-primary !py-1.5 !px-3 !text-xs"
                >
                  Approve UIN
                </button>
                <button
                  onClick={() => verifyDrone(d._id, 'rejected', false)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u._id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900">{u.name}</h3>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700">
                    {u.role}
                  </span>
                  <StatusPill status={u.kycStatus} />
                  {u.isSuspended && <StatusPill status="forfeited" />}
                </div>
                <p className="text-xs text-slate-500">
                  {u.email} · {u.city} · RPC: {u.rpcNumber || 'None'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => verifyUser(u._id, 'verified', u.isSuspended)}
                  className="btn-primary !py-1.5 !px-3 !text-xs"
                >
                  Verify KYC
                </button>
                <button
                  onClick={() => verifyUser(u._id, u.kycStatus, !u.isSuspended)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-700"
                >
                  {u.isSuspended ? 'Reinstate' : 'Suspend'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
