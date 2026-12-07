import React, { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { Shield, UserCog, History } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { updateAgentRoleOrStatus } from '../lib/offlineQueue';
import { AuditLog, KENYA_COUNTIES, UserProfile } from '../types/party';

interface AdminAccessControlProps {
  currentUserUid: string;
  currentUserName: string;
  effectiveOnline: boolean;
}

export const AdminAccessControl: React.FC<AdminAccessControlProps> = ({
  currentUserUid,
  currentUserName,
  effectiveOnline,
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const qUsers = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100));
    const unsubUsers = onSnapshot(
      qUsers,
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as UserProfile));
        setLoadingUsers(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    const qLogs = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(40));
    const unsubLogs = onSnapshot(
      qLogs,
      (snap) => {
        setAuditLogs(snap.docs.map((d) => d.data() as AuditLog));
        setLoadingLogs(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'audit_logs');
      }
    );

    return () => {
      unsubUsers();
      unsubLogs();
    };
  }, []);

  const handleUpdate = async (
    target: UserProfile,
    updates: { role?: 'admin' | 'agent'; status?: 'active' | 'suspended'; assignedCounty?: string }
  ) => {
    setBusyUid(target.uid);
    setFeedback(null);
    try {
      await updateAgentRoleOrStatus(
        target.uid,
        target.displayName,
        updates,
        currentUserUid,
        currentUserName
      );
      setFeedback(`Updated access permissions for ${target.displayName}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update user permissions.');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
          Role-Based Access Control & Audit Trail
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage administrator privileges, suspend compromised agent accounts, and inspect immutable governance logs.
        </p>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 text-sm rounded-lg">
          {feedback}
        </div>
      )}

      {/* Users & Roles Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCog className="w-4 h-4 text-blue-700" />
            <h3 className="font-display text-base font-bold text-slate-950">
              Authorized Staff & Field Agents
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {users.length} accounts
          </span>
        </div>

        {loadingUsers ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((agent) => {
              const isSelf = agent.uid === currentUserUid;
              const isBusy = busyUid === agent.uid;
              return (
                <div
                  key={agent.uid}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-950 text-sm truncate">
                        {agent.displayName}
                      </p>
                      {isSelf && (
                        <span className="text-xs font-mono text-blue-700">(You)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 mt-0.5">
                      <span className="font-mono">{agent.role === 'admin' ? 'Administrator' : 'Standard Member Agent'}</span>
                      <span aria-hidden="true">·</span>
                      <span>County: {agent.assignedCounty}</span>
                      <span aria-hidden="true">·</span>
                      <span className={agent.status === 'active' ? 'text-blue-700 font-medium' : 'text-red-700 font-medium'}>
                        {agent.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Assigned county for ${agent.displayName}`}
                      value={agent.assignedCounty}
                      disabled={!effectiveOnline || isBusy}
                      onChange={(e) => handleUpdate(agent, { assignedCounty: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      {KENYA_COUNTIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          disabled={!effectiveOnline || isBusy}
                          onClick={() =>
                            handleUpdate(agent, {
                              role: agent.role === 'admin' ? 'agent' : 'admin',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          <Shield className="w-3.5 h-3.5 text-blue-700" />
                          {agent.role === 'admin' ? 'Demote to Agent' : 'Promote to Admin'}
                        </button>

                        <button
                          type="button"
                          disabled={!effectiveOnline || isBusy}
                          onClick={() =>
                            handleUpdate(agent, {
                              status: agent.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                            agent.status === 'active'
                              ? 'text-red-700 bg-red-50 hover:bg-red-100'
                              : 'text-white bg-blue-700 hover:bg-blue-800'
                          }`}
                        >
                          {agent.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Immutable Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-700" />
            <h3 className="font-display text-base font-bold text-slate-950">
              Immutable Security & Enrollment Audit Trail
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Latest {auditLogs.length} events
          </span>
        </div>

        {loadingLogs ? (
          <div className="p-6 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-9 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No audit events recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {auditLogs.map((log) => {
              const dt =
                log.createdAt && typeof (log.createdAt as { toDate?: () => Date }).toDate === 'function'
                  ? (log.createdAt as { toDate: () => Date }).toDate()
                  : null;
              return (
                <div
                  key={log.logId}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-950">{log.actorName}</span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-700">{log.summary}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                    {dt ? dt.toLocaleString() : 'Syncing...'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
