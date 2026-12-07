import React, { useMemo, useState } from 'react';
import {
  Database,
  RefreshCw,
  UserPlus,
  ShieldCheck,
  Clock,
  WifiOff,
} from 'lucide-react';
import {
  MEMBERSHIP_TIER_LABELS,
  MembershipTier,
  OfflineQueuedMember,
  PartyMember,
} from '../types/party';
import { seedSamplePartyMembers } from '../lib/offlineQueue';

interface AnalyticsDashboardProps {
  members: PartyMember[];
  loading: boolean;
  isAdmin: boolean;
  userUid: string;
  userName: string;
  offlineQueue: OfflineQueuedMember[];
  onNavigate: (tab: 'register' | 'directory' | 'offline' | 'admin') => void;
}

function getDateValue(ts: PartyMember['createdAt'], fallbackIso?: string): Date | null {
  if (ts && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate();
  }
  if (ts instanceof Date) return ts;
  if (fallbackIso) {
    const parsed = new Date(fallbackIso);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  members,
  loading,
  isAdmin,
  userUid,
  userName,
  offlineQueue,
  onNavigate,
}) => {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const total = members.length;
    const verified = members.filter((m) => m.verificationStatus === 'verified').length;
    const pending = members.filter((m) => m.verificationStatus === 'pending').length;
    const rejected = members.filter((m) => m.verificationStatus === 'rejected').length;
    const verificationRate = total > 0 ? Math.round((verified / total) * 100) : 0;

    // County breakdown
    const countyMap = new Map<string, { total: number; verified: number }>();
    for (const m of members) {
      const current = countyMap.get(m.county) || { total: 0, verified: 0 };
      current.total += 1;
      if (m.verificationStatus === 'verified') current.verified += 1;
      countyMap.set(m.county, current);
    }
    const counties = Array.from(countyMap.entries())
      .map(([name, counts]) => ({ name, ...counts }))
      .sort((a, b) => b.total - a.total);

    // Wing / Tier breakdown
    const tierCounts: Record<MembershipTier, number> = {
      ordinary: 0,
      youth: 0,
      women_league: 0,
      life: 0,
    };
    for (const m of members) {
      if (tierCounts[m.membershipTier] !== undefined) {
        tierCounts[m.membershipTier] += 1;
      }
    }

    // Gender breakdown
    const genderCounts = {
      Female: members.filter((m) => m.gender === 'Female').length,
      Male: members.filter((m) => m.gender === 'Male').length,
      Other: members.filter((m) => m.gender === 'Other').length,
    };

    // Age group breakdown
    const ageCounts = {
      '18-25': members.filter((m) => m.ageGroup === '18-25').length,
      '26-35': members.filter((m) => m.ageGroup === '26-35').length,
      '36-50': members.filter((m) => m.ageGroup === '36-50').length,
      '51+': members.filter((m) => m.ageGroup === '51+').length,
    };

    // 14-day velocity
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days: { key: string; label: string; count: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
      days.push({ key, label, count: 0 });
    }
    const dayIndex = new Map(days.map((d, idx) => [d.key, idx]));
    for (const m of members) {
      const dt = getDateValue(m.createdAt, m.offlineCapturedAt);
      if (dt) {
        const key = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 10);
        const idx = dayIndex.get(key);
        if (idx !== undefined) {
          days[idx].count += 1;
        }
      }
    }

    // Agent leaderboard (for Admins)
    const agentMap = new Map<string, { name: string; total: number; verified: number }>();
    for (const m of members) {
      const curr = agentMap.get(m.registeredByUid) || {
        name: m.registeredByName,
        total: 0,
        verified: 0,
      };
      curr.total += 1;
      if (m.verificationStatus === 'verified') curr.verified += 1;
      agentMap.set(m.registeredByUid, curr);
    }
    const topAgents = Array.from(agentMap.entries())
      .map(([uid, data]) => ({ uid, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      total,
      verified,
      pending,
      rejected,
      verificationRate,
      counties,
      tierCounts,
      genderCounts,
      ageCounts,
      days,
      topAgents,
    };
  }, [members]);

  const maxDayCount = Math.max(1, ...metrics.days.map((d) => d.count));

  const handleSeedSamples = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const count = await seedSamplePartyMembers(userUid, userName);
      setSeedMessage(`Added ${count} sample county records to cloud registry.`);
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Unable to seed sample data.');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-28 bg-slate-100 border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-slate-100 border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
            {isAdmin ? 'National Membership Analytics' : 'Field Agent Registration Summary'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isAdmin
              ? 'Live cloud-synchronized overview across all 47 Kenyan counties and active field agents.'
              : 'Live telemetry for citizens you have enrolled into the Linda Mwananchi Party.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={handleSeedSamples}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {seeding ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              {seeding ? 'Adding Records...' : 'Seed 8 County Samples'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Register Member
          </button>
        </div>
      </div>

      {seedMessage && (
        <div className="px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 text-sm rounded-lg">
          {seedMessage}
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Cloud Members</p>
          <p className="font-display text-3xl font-bold text-slate-950 tabular-nums mt-2">
            {metrics.total.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Across {metrics.counties.length} {metrics.counties.length === 1 ? 'county' : 'counties'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Verified Members</p>
            <ShieldCheck className="w-4 h-4 text-blue-700" />
          </div>
          <p className="font-display text-3xl font-bold text-blue-700 tabular-nums mt-2">
            {metrics.verified.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {metrics.verificationRate}% approval rate
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Pending Review</p>
            <Clock className="w-4 h-4 text-slate-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-950 tabular-nums mt-2">
            {metrics.pending.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {metrics.rejected} declined
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('offline')}
          className="text-left bg-[#070B14] text-white border border-slate-800 hover:border-blue-600 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-300">Offline Field Queue</p>
            <WifiOff className="w-4 h-4 text-blue-400" />
          </div>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-2">
            {offlineQueue.length.toLocaleString()}
          </p>
          <p className="text-xs text-blue-400 mt-2">
            {offlineQueue.length === 0 ? 'All entries synced to cloud' : 'Tap to review and sync'}
          </p>
        </button>
      </div>

      {/* Empty State Prompt when no records yet */}
      {metrics.total === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center">
          <h3 className="font-display text-lg font-bold text-slate-950">
            No Cloud Membership Records Yet
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 mb-6">
            Start enrolling citizens online or offline, or load sample county data if you are testing analytics as an administrator.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Register First Member
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handleSeedSamples}
                disabled={seeding}
                className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {seeding ? 'Seeding...' : 'Load 8 Sample Members'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 14-Day Velocity Chart + County Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    14-Day Registration Velocity
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Daily cloud-recorded enrollments
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Peak: {maxDayCount} / day
                </span>
              </div>

              <div className="h-52 flex items-end gap-1.5 sm:gap-2 pt-4 border-b border-slate-200 pb-2">
                {metrics.days.map((day) => {
                  const pct = Math.max(4, Math.round((day.count / maxDayCount) * 100));
                  return (
                    <div
                      key={day.key}
                      className="flex-1 flex flex-col items-center justify-end h-full group"
                      title={`${day.label}: ${day.count} registrations`}
                    >
                      <span className="font-mono text-[10px] text-slate-600 tabular-nums mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {day.count}
                      </span>
                      <div
                        className={`w-full rounded-t-sm transition-all ${
                          day.count > 0 ? 'bg-blue-700 group-hover:bg-blue-800' : 'bg-slate-200'
                        }`}
                        style={{ height: `${day.count > 0 ? pct : 4}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-2">
                <span>{metrics.days[0]?.label}</span>
                <span>{metrics.days[Math.floor(metrics.days.length / 2)]?.label}</span>
                <span>{metrics.days[metrics.days.length - 1]?.label}</span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Top Counties by Enrollment
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Regional distribution and verified counts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('directory')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  View Directory
                </button>
              </div>

              <div className="space-y-3.5">
                {metrics.counties.slice(0, 6).map((county) => {
                  const share = Math.round((county.total / metrics.total) * 100);
                  return (
                    <div key={county.name}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-900">{county.name}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {county.total} · {county.verified} verified ({share}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full"
                          style={{ width: `${Math.max(4, share)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Wings, Demographics & Agent Leaderboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-950 mb-4">
                Membership Wings
              </h3>
              <div className="divide-y divide-slate-100">
                {(Object.keys(MEMBERSHIP_TIER_LABELS) as MembershipTier[]).map((tier) => {
                  const count = metrics.tierCounts[tier];
                  const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
                  return (
                    <div key={tier} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="text-slate-700">{MEMBERSHIP_TIER_LABELS[tier]}</span>
                      <span className="font-mono font-semibold text-slate-950 tabular-nums">
                        {count} <span className="text-slate-400 font-normal">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-950 mb-4">
                Member Demographics
              </h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Gender Representation</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Female', 'Male', 'Other'] as const).map((g) => (
                      <div key={g} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <p className="text-xs text-slate-500">{g}</p>
                        <p className="font-mono text-base font-bold text-slate-950 tabular-nums mt-0.5">
                          {metrics.genderCounts[g]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Age Distribution</p>
                  <div className="grid grid-cols-4 gap-2">
                    {(['18-25', '26-35', '36-50', '51+'] as const).map((age) => (
                      <div key={age} className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                        <p className="text-[11px] font-mono text-slate-500">{age}</p>
                        <p className="font-mono text-sm font-bold text-slate-950 tabular-nums mt-0.5">
                          {metrics.ageCounts[age]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold text-slate-950">
                  {isAdmin ? 'Top Field Agents' : 'Verification Breakdown'}
                </h3>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Manage Agents
                  </button>
                )}
              </div>

              {isAdmin ? (
                <div className="divide-y divide-slate-100">
                  {metrics.topAgents.map((agent) => (
                    <div key={agent.uid} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="text-slate-800 font-medium truncate pr-3">{agent.name}</span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                        {agent.total} total · {agent.verified} verified
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-700">Verified by Party Admin</span>
                    <span className="font-mono font-semibold text-blue-700 tabular-nums">
                      {metrics.verified}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-700">Awaiting Admin Review</span>
                    <span className="font-mono font-semibold text-slate-950 tabular-nums">
                      {metrics.pending}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-slate-700">Local Offline Queue</span>
                    <span className="font-mono font-semibold text-slate-950 tabular-nums">
                      {offlineQueue.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
