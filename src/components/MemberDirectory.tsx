import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  ShieldCheck,
  Clock,
  XCircle,
  Trash2,
  Edit3,
  X,
  Check,
} from 'lucide-react';
import {
  KENYA_COUNTIES,
  MemberFormInput,
  MEMBERSHIP_TIER_LABELS,
  MembershipTier,
  PartyMember,
  validateMemberInput,
  VERIFICATION_LABELS,
  VerificationStatus,
} from '../types/party';
import {
  deleteMemberRecord,
  setMemberVerificationStatus,
  updateMemberDetailsInCloud,
} from '../lib/offlineQueue';
import { DigitalMemberCard } from './DigitalMemberCard';

interface MemberDirectoryProps {
  members: PartyMember[];
  loading: boolean;
  isAdmin: boolean;
  userUid: string;
  userName: string;
  effectiveOnline: boolean;
  onRegisterClick: () => void;
}

export const MemberDirectory: React.FC<MemberDirectoryProps> = ({
  members,
  loading,
  isAdmin,
  userUid,
  userName,
  effectiveOnline,
  onRegisterClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [countyFilter, setCountyFilter] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<PartyMember | null>(null);
  const [editingMember, setEditingMember] = useState<PartyMember | null>(null);
  const [editForm, setEditForm] = useState<MemberFormInput | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableCounties = useMemo(() => {
    const set = new Set<string>();
    members.forEach((m) => set.add(m.county));
    return Array.from(set).sort();
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.verificationStatus !== statusFilter) return false;
      if (countyFilter !== 'all' && m.county !== countyFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.membershipNumber.toLowerCase().includes(q) ||
        m.nationalId.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.county.toLowerCase().includes(q) ||
        m.ward.toLowerCase().includes(q)
      );
    });
  }, [members, searchQuery, statusFilter, countyFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Membership Number',
      'Full Name',
      'National ID',
      'Phone',
      'Email',
      'County',
      'Constituency',
      'Ward',
      'Gender',
      'Age Group',
      'Membership Wing',
      'Verification Status',
      'Registered By',
    ];
    const escapeCell = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const rows = filteredMembers.map((m) =>
      [
        m.membershipNumber,
        m.fullName,
        m.nationalId,
        m.phone,
        m.email || '',
        m.county,
        m.constituency,
        m.ward,
        m.gender,
        m.ageGroup,
        MEMBERSHIP_TIER_LABELS[m.membershipTier],
        VERIFICATION_LABELS[m.verificationStatus],
        m.registeredByName,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `linda-mwananchi-members-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openEdit = (m: PartyMember) => {
    setActionError(null);
    setEditingMember(m);
    setEditForm({
      fullName: m.fullName,
      nationalId: m.nationalId,
      phone: m.phone,
      email: m.email || '',
      county: m.county,
      constituency: m.constituency,
      ward: m.ward,
      gender: m.gender,
      ageGroup: m.ageGroup,
      membershipTier: m.membershipTier,
      notes: m.notes || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editForm) return;
    const err = validateMemberInput(editForm);
    if (err) {
      setActionError(err);
      return;
    }
    setActionBusy(true);
    setActionError(null);
    try {
      await updateMemberDetailsInCloud(editingMember, editForm, userUid, userName);
      setEditingMember(null);
      setEditForm(null);
      setSelectedMember(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to update member.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusChange = async (member: PartyMember, status: VerificationStatus) => {
    setActionBusy(true);
    setActionError(null);
    try {
      await setMemberVerificationStatus(member, status, userUid, userName);
      setSelectedMember((prev) =>
        prev && prev.memberId === member.memberId
          ? { ...prev, verificationStatus: status }
          : prev
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to update verification status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (member: PartyMember) => {
    setActionBusy(true);
    setActionError(null);
    try {
      await deleteMemberRecord(member, userUid, userName);
      setConfirmDeleteId(null);
      setSelectedMember(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to delete record.');
    } finally {
      setActionBusy(false);
    }
  };

  const renderStatusInline = (status: VerificationStatus) => {
    if (status === 'verified') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          Verified
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Pending
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
            {isAdmin ? 'National Member Directory' : 'My Registered Members'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
            Showing {filteredMembers.length} of {members.length} cloud records
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredMembers.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, LMP number, national ID, phone, or ward..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'pending', 'verified', 'rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {status === 'all' ? 'All' : VERIFICATION_LABELS[status]}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by County"
            value={countyFilter}
            onChange={(e) => setCountyFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="all">All Counties</option>
            {availableCounties.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / Empty / Loading */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="font-display text-base font-bold text-slate-950">
            No matching membership records
          </h3>
          <p className="text-sm text-slate-600 mt-1 mb-5">
            {members.length === 0
              ? 'Register your first party member to populate this registry.'
              : 'Try clearing your search query or switching filters.'}
          </p>
          {members.length === 0 && (
            <button
              type="button"
              onClick={onRegisterClick}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Register Member
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Membership No.</th>
                  <th className="py-3 px-4">National ID</th>
                  <th className="py-3 px-4">County · Constituency</th>
                  <th className="py-3 px-4">Wing</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMembers.map((m) => (
                  <tr
                    key={m.memberId}
                    onClick={() => {
                      setActionError(null);
                      setConfirmDeleteId(null);
                      setSelectedMember(m);
                    }}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-950">{m.fullName}</p>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">{m.phone}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                      {m.membershipNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {m.nationalId}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span>{m.county}</span>
                      <span className="text-slate-400 mx-1">·</span>
                      <span className="text-xs text-slate-500">{m.constituency}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {MEMBERSHIP_TIER_LABELS[m.membershipTier]}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {renderStatusInline(m.verificationStatus)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setSelectedMember(m)}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800 px-2.5 py-1.5 rounded-md hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredMembers.map((m) => (
              <button
                key={m.memberId}
                type="button"
                onClick={() => {
                  setActionError(null);
                  setConfirmDeleteId(null);
                  setSelectedMember(m);
                }}
                className="w-full text-left p-4 hover:bg-slate-50 transition-colors space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-950 text-sm">{m.fullName}</p>
                    <p className="font-mono text-xs text-blue-700 tabular-nums mt-0.5">
                      {m.membershipNumber}
                    </p>
                  </div>
                  {renderStatusInline(m.verificationStatus)}
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono tabular-nums">ID {m.nationalId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{m.county}, {m.constituency}</span>
                  <span aria-hidden="true">·</span>
                  <span>{MEMBERSHIP_TIER_LABELS[m.membershipTier]}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Member Inspection & Governance Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-5 my-auto">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Membership Dossier
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedMember.phone} · {selectedMember.gender} · Age {selectedMember.ageGroup}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedMember(null);
                  setEditingMember(null);
                }}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg">
                {actionError}
              </div>
            )}

            {editingMember && editForm ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={editForm.fullName}
                      onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">National ID</label>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={editForm.nationalId}
                      onChange={(e) => setEditForm({ ...editForm, nationalId: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">County</label>
                    <select
                      value={editForm.county}
                      onChange={(e) => setEditForm({ ...editForm, county: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      {KENYA_COUNTIES.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Ward</label>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={editForm.ward}
                      onChange={(e) => setEditForm({ ...editForm, ward: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingMember(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {actionBusy ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <DigitalMemberCard
                  membershipNumber={selectedMember.membershipNumber}
                  fullName={selectedMember.fullName}
                  nationalId={selectedMember.nationalId}
                  county={selectedMember.county}
                  constituency={selectedMember.constituency}
                  ward={selectedMember.ward}
                  membershipTier={selectedMember.membershipTier}
                  verificationStatus={selectedMember.verificationStatus}
                  registeredByName={selectedMember.registeredByName}
                  capturedDateLabel={
                    selectedMember.offlineCapturedAt
                      ? `Offline capture · ${new Date(selectedMember.offlineCapturedAt).toLocaleDateString()}`
                      : undefined
                  }
                />

                {selectedMember.notes && (
                  <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="font-semibold text-slate-900">Notes: </span>
                    {selectedMember.notes}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-2">
                    {(isAdmin ||
                      (selectedMember.registeredByUid === userUid &&
                        selectedMember.verificationStatus === 'pending')) && (
                      <button
                        type="button"
                        disabled={!effectiveOnline || actionBusy}
                        onClick={() => openEdit(selectedMember)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Details
                      </button>
                    )}

                    {isAdmin && (
                      <>
                        {selectedMember.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            disabled={!effectiveOnline || actionBusy}
                            onClick={() => handleStatusChange(selectedMember, 'verified')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Verify Member
                          </button>
                        )}
                        {selectedMember.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            disabled={!effectiveOnline || actionBusy}
                            onClick={() => handleStatusChange(selectedMember, 'rejected')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {isAdmin && (
                    <div>
                      {confirmDeleteId === selectedMember.memberId ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-red-700 font-medium">Confirm delete?</span>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleDelete(selectedMember)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!effectiveOnline || actionBusy}
                          onClick={() => setConfirmDeleteId(selectedMember.memberId)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 rounded-lg cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Record
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
