import React, { useState } from 'react';
import { ShieldCheck, Clock, XCircle, Printer } from 'lucide-react';
import {
  MEMBERSHIP_TIER_LABELS,
  MembershipTier,
  VerificationStatus,
} from '../types/party';

interface DigitalMemberCardProps {
  membershipNumber: string;
  fullName: string;
  nationalId: string;
  county: string;
  constituency: string;
  ward: string;
  membershipTier: MembershipTier;
  verificationStatus: VerificationStatus | 'queued_offline';
  registeredByName: string;
  capturedDateLabel?: string;
}

export const DigitalMemberCard: React.FC<DigitalMemberCardProps> = ({
  membershipNumber,
  fullName,
  nationalId,
  county,
  constituency,
  ward,
  membershipTier,
  verificationStatus,
  registeredByName,
  capturedDateLabel,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const statusConfig = {
    verified: {
      label: 'Verified Member',
      icon: ShieldCheck,
      colorClass: 'text-blue-400',
    },
    pending: {
      label: 'Pending Verification',
      icon: Clock,
      colorClass: 'text-slate-300',
    },
    rejected: {
      label: 'Verification Declined',
      icon: XCircle,
      colorClass: 'text-red-400',
    },
    queued_offline: {
      label: 'Queued Offline',
      icon: Clock,
      colorClass: 'text-blue-300',
    },
  }[verificationStatus];

  const StatusIcon = statusConfig.icon;

  return (
    <div className="bg-[#070B14] text-white border border-slate-800 rounded-xl overflow-hidden">
      <div className="bg-blue-700 px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {!imgFailed ? (
            <div className="bg-white rounded-lg px-2 py-1 shrink-0">
              <img
                src="/assets/aistudio/images_52baf72e.png"
                alt="Linda Mwananchi Party Logo"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-8 w-auto object-contain"
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-white text-blue-700 flex items-center justify-center font-display font-bold text-xs shrink-0">
              LMP
            </div>
          )}
          <div className="min-w-0">
            <p className="font-display font-bold text-sm tracking-tight text-white truncate">
              Linda Mwananchi Party
            </p>
            <p className="text-xs text-blue-100 truncate">
              Official Digital Membership Card
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-black/25 hover:bg-black/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer print:hidden"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Card
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400 mb-1">Member Full Name</p>
            <h3 className="font-display text-xl font-bold text-white tracking-tight truncate">
              {fullName}
            </h3>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-400 mb-1">Membership No.</p>
            <p className="font-mono text-sm font-semibold text-blue-400 tabular-nums">
              {membershipNumber}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-400 mb-0.5">National ID</p>
            <p className="font-mono text-slate-100 tabular-nums">{nationalId}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Party Wing</p>
            <p className="text-slate-100 font-medium">{MEMBERSHIP_TIER_LABELS[membershipTier]}</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-400 mb-0.5">Status</p>
            <p className={`inline-flex items-center gap-1.5 font-medium ${statusConfig.colorClass}`}>
              <StatusIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{statusConfig.label}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">County</p>
            <p className="text-slate-100">{county}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Constituency</p>
            <p className="text-slate-100">{constituency}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Ward</p>
            <p className="text-slate-100">{ward}</p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>Registered by {registeredByName}</span>
          {capturedDateLabel && <span className="font-mono tabular-nums">{capturedDateLabel}</span>}
        </div>
      </div>
    </div>
  );
};
