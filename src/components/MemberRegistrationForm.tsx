import React, { useMemo, useState } from 'react';
import { CheckCircle2, WifiOff, CloudUpload, UserPlus } from 'lucide-react';
import {
  AgeGroup,
  Gender,
  KENYA_COUNTIES,
  MemberFormInput,
  MEMBERSHIP_TIER_LABELS,
  MembershipTier,
  validateMemberInput,
} from '../types/party';
import {
  createMemberInCloud,
  enqueueOfflineMember,
} from '../lib/offlineQueue';
import { DigitalMemberCard } from './DigitalMemberCard';

interface MemberRegistrationFormProps {
  userUid: string;
  userName: string;
  defaultCounty: string;
  isAdmin: boolean;
  isAccountSuspended: boolean;
  effectiveOnline: boolean;
  onOfflineEnqueued: () => void;
}

interface SubmissionReceipt {
  mode: 'cloud' | 'offline';
  membershipNumber: string;
  fullName: string;
  nationalId: string;
  county: string;
  constituency: string;
  ward: string;
  membershipTier: MembershipTier;
  verificationStatus: 'pending' | 'verified' | 'queued_offline';
  capturedDateLabel: string;
}

export const MemberRegistrationForm: React.FC<MemberRegistrationFormProps> = ({
  userUid,
  userName,
  defaultCounty,
  isAdmin,
  isAccountSuspended,
  effectiveOnline,
  onOfflineEnqueued,
}) => {
  const initialCounty = KENYA_COUNTIES.some((c) => c.name === defaultCounty)
    ? defaultCounty
    : 'Nairobi';
  const initialConstituency =
    KENYA_COUNTIES.find((c) => c.name === initialCounty)?.constituencies[0] || '';

  const [form, setForm] = useState<MemberFormInput>({
    fullName: '',
    nationalId: '',
    phone: '',
    email: '',
    county: initialCounty,
    constituency: initialConstituency,
    ward: '',
    gender: 'Female',
    ageGroup: '26-35',
    membershipTier: 'ordinary',
    notes: '',
  });
  const [autoVerify, setAutoVerify] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  const selectedCountyObj = useMemo(
    () => KENYA_COUNTIES.find((c) => c.name === form.county),
    [form.county]
  );

  const handleCountyChange = (countyName: string) => {
    const found = KENYA_COUNTIES.find((c) => c.name === countyName);
    setForm((prev) => ({
      ...prev,
      county: countyName,
      constituency: found ? found.constituencies[0] || '' : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isAccountSuspended) {
      setErrorMsg('Your agent account is currently suspended. Contact a party administrator.');
      return;
    }

    const validationError = validateMemberInput(form);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (effectiveOnline) {
        const { membershipNumber } = await createMemberInCloud(form, userUid, userName, {
          autoVerify: isAdmin && autoVerify,
        });
        setReceipt({
          mode: 'cloud',
          membershipNumber,
          fullName: form.fullName.trim(),
          nationalId: form.nationalId.trim(),
          county: form.county.trim(),
          constituency: form.constituency.trim(),
          ward: form.ward.trim(),
          membershipTier: form.membershipTier,
          verificationStatus: isAdmin && autoVerify ? 'verified' : 'pending',
          capturedDateLabel: new Date().toLocaleDateString('en-KE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
        });
      } else {
        const queued = enqueueOfflineMember(form, userUid, userName);
        onOfflineEnqueued();
        setReceipt({
          mode: 'offline',
          membershipNumber: queued.membershipNumber,
          fullName: queued.fullName,
          nationalId: queued.nationalId,
          county: queued.county,
          constituency: queued.constituency,
          ward: queued.ward,
          membershipTier: queued.membershipTier,
          verificationStatus: 'queued_offline',
          capturedDateLabel: 'Captured offline',
        });
      }

      setForm((prev) => ({
        ...prev,
        fullName: '',
        nationalId: '',
        phone: '',
        email: '',
        ward: '',
        notes: '',
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register member.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
              Register Party Member
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Enroll a Kenyan citizen into the Linda Mwananchi Party registry.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            {effectiveOnline ? (
              <span className="inline-flex items-center gap-1.5 text-blue-700">
                <CloudUpload className="w-4 h-4" />
                Cloud Sync Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-900">
                <WifiOff className="w-4 h-4" />
                Offline Capture Mode
              </span>
            )}
          </div>
        </div>

        {!effectiveOnline && (
          <div className="mb-6 p-4 bg-slate-950 text-white rounded-lg text-sm">
            <p className="font-semibold">Offline Data Entry Enabled</p>
            <p className="text-slate-300 text-xs mt-1">
              Submissions are stored securely on this device and will automatically sync to the cloud database as soon as connectivity returns.
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="reg-fullName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Legal Name *
              </label>
              <input
                id="reg-fullName"
                type="text"
                required
                maxLength={120}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Amina Wanjiku Mwangi"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-nationalId" className="block text-xs font-semibold text-slate-700 mb-1.5">
                National ID / Passport *
              </label>
              <input
                id="reg-nationalId"
                type="text"
                required
                maxLength={20}
                value={form.nationalId}
                onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                placeholder="e.g. 32481920"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mobile Phone *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                maxLength={20}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. +254712345678"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address (Optional)
              </label>
              <input
                id="reg-email"
                type="email"
                maxLength={160}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="member@example.org"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-county" className="block text-xs font-semibold text-slate-700 mb-1.5">
                County *
              </label>
              <select
                id="reg-county"
                value={form.county}
                onChange={(e) => handleCountyChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                {KENYA_COUNTIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-constituency" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Constituency *
              </label>
              {selectedCountyObj ? (
                <select
                  id="reg-constituency"
                  value={form.constituency}
                  onChange={(e) => setForm({ ...form, constituency: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                >
                  {selectedCountyObj.constituencies.map((con) => (
                    <option key={con} value={con}>
                      {con}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="reg-constituency"
                  type="text"
                  required
                  maxLength={64}
                  value={form.constituency}
                  onChange={(e) => setForm({ ...form, constituency: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              )}
            </div>

            <div>
              <label htmlFor="reg-ward" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ward *
              </label>
              <input
                id="reg-ward"
                type="text"
                required
                maxLength={64}
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                placeholder="e.g. Parklands / Highridge"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-tier" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Membership Wing *
              </label>
              <select
                id="reg-tier"
                value={form.membershipTier}
                onChange={(e) =>
                  setForm({ ...form, membershipTier: e.target.value as MembershipTier })
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                {(Object.keys(MEMBERSHIP_TIER_LABELS) as MembershipTier[]).map((tier) => (
                  <option key={tier} value={tier}>
                    {MEMBERSHIP_TIER_LABELS[tier]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-gender" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Gender *
              </label>
              <select
                id="reg-gender"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-age" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Age Group *
              </label>
              <select
                id="reg-age"
                value={form.ageGroup}
                onChange={(e) => setForm({ ...form, ageGroup: e.target.value as AgeGroup })}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                <option value="18-25">18-25</option>
                <option value="26-35">26-35</option>
                <option value="36-50">36-50</option>
                <option value="51+">51+</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="reg-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Field Notes / Polling Station Reference (Optional)
              </label>
              <textarea
                id="reg-notes"
                rows={2}
                maxLength={500}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any community chapter or verification notes..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          {isAdmin && effectiveOnline && (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoVerify}
                onChange={(e) => setAutoVerify(e.target.checked)}
                className="w-4 h-4 text-blue-700 border-slate-300 rounded focus:ring-blue-700"
              />
              <span>Mark as Verified immediately upon submission (Administrator privilege)</span>
            </label>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting || isAccountSuspended}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              {submitting
                ? 'Saving Record...'
                : effectiveOnline
                ? 'Submit to Cloud Registry'
                : 'Save to Offline Queue'}
            </button>
          </div>
        </form>
      </div>

      {/* Right Column: Live Digital Card / Receipt */}
      <div className="lg:col-span-5 space-y-4">
        {receipt ? (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-bold text-slate-950 text-sm">
                  {receipt.mode === 'cloud'
                    ? 'Member Registered in Cloud Database'
                    : 'Saved to Local Offline Queue'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {receipt.mode === 'cloud'
                    ? `Membership ID ${receipt.membershipNumber} is now live and encrypted in Firestore.`
                    : `Provisional ID ${receipt.membershipNumber} is stored offline and queued for automatic upload.`}
                </p>
              </div>
            </div>

            <DigitalMemberCard
              membershipNumber={receipt.membershipNumber}
              fullName={receipt.fullName}
              nationalId={receipt.nationalId}
              county={receipt.county}
              constituency={receipt.constituency}
              ward={receipt.ward}
              membershipTier={receipt.membershipTier}
              verificationStatus={receipt.verificationStatus}
              registeredByName={userName}
              capturedDateLabel={receipt.capturedDateLabel}
            />
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-950">
              Live Card Preview
            </h3>
            <p className="text-xs text-slate-600">
              Complete the form to issue an official Linda Mwananchi Party digital membership card.
            </p>
            <DigitalMemberCard
              membershipNumber={`LMP-${selectedCountyObj?.code || 'KEN'}-PREVIEW`}
              fullName={form.fullName.trim() || 'Prospective Member'}
              nationalId={form.nationalId.trim() || '00000000'}
              county={form.county || 'Nairobi'}
              constituency={form.constituency || 'Westlands'}
              ward={form.ward.trim() || 'Pending Ward'}
              membershipTier={form.membershipTier}
              verificationStatus={effectiveOnline ? (isAdmin && autoVerify ? 'verified' : 'pending') : 'queued_offline'}
              registeredByName={userName}
              capturedDateLabel="Preview"
            />
          </div>
        )}
      </div>
    </div>
  );
};
