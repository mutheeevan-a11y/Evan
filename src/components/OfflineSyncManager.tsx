import React from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Trash2,
  CloudUpload,
  AlertCircle,
} from 'lucide-react';
import { MEMBERSHIP_TIER_LABELS, OfflineQueuedMember } from '../types/party';
import { removeOfflineQueueItem } from '../lib/offlineQueue';

interface OfflineSyncManagerProps {
  browserOnline: boolean;
  fieldOfflineMode: boolean;
  effectiveOnline: boolean;
  setFieldOfflineMode: (value: boolean) => void;
  offlineQueue: OfflineQueuedMember[];
  refreshOfflineQueue: () => void;
  syncingQueue: boolean;
  lastSyncMessage: string | null;
  triggerSyncNow: () => Promise<void>;
  onGoRegister: () => void;
}

export const OfflineSyncManager: React.FC<OfflineSyncManagerProps> = ({
  browserOnline,
  fieldOfflineMode,
  effectiveOnline,
  setFieldOfflineMode,
  offlineQueue,
  refreshOfflineQueue,
  syncingQueue,
  lastSyncMessage,
  triggerSyncNow,
  onGoRegister,
}) => {
  const handleDiscard = (queueId: string) => {
    removeOfflineQueueItem(queueId);
    refreshOfflineQueue();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
            Offline Field Capture & Sync Queue
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Register members in zero-connectivity zones and upload encrypted batches once online.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void triggerSyncNow()}
          disabled={!effectiveOnline || offlineQueue.length === 0 || syncingQueue}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
          {syncingQueue
            ? 'Syncing to Cloud...'
            : `Sync Queue (${offlineQueue.length})`}
        </button>
      </div>

      {/* Connectivity Control Card */}
      <div className="bg-[#070B14] text-white border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            {effectiveOnline ? (
              <Wifi className="w-5 h-5 text-blue-400 shrink-0" />
            ) : (
              <WifiOff className="w-5 h-5 text-slate-300 shrink-0" />
            )}
            <h3 className="font-display text-base font-bold">
              {effectiveOnline
                ? 'Connected to Cloud Database'
                : !browserOnline
                ? 'Device Offline — Local Storage Active'
                : 'Field Offline Mode Active'}
            </h3>
          </div>
          <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
            Firestore persistent cache is enabled alongside the local offline entry queue. Toggle Field Offline Mode to deliberately hold new registrations on-device before batch uploading.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setFieldOfflineMode(!fieldOfflineMode)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fieldOfflineMode
                ? 'bg-blue-700 border-blue-600 text-white hover:bg-blue-800'
                : 'bg-white/10 border-slate-700 text-white hover:bg-white/15'
            }`}
          >
            {fieldOfflineMode ? 'Resume Online Sync' : 'Switch to Offline Mode'}
          </button>
        </div>
      </div>

      {lastSyncMessage && (
        <div className="px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 text-sm rounded-lg">
          {lastSyncMessage}
        </div>
      )}

      {/* Queued Items List */}
      {offlineQueue.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CloudUpload className="w-8 h-8 text-blue-700 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-950">
            Offline Queue is Empty
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mt-1 mb-5">
            All locally captured member registrations have been synchronized with the Linda Mwananchi Party cloud database.
          </p>
          <button
            type="button"
            onClick={onGoRegister}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            Open Registration Form
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {offlineQueue.map((item) => (
            <div
              key={item.queueId}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-950 text-sm">{item.fullName}</span>
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    {item.membershipNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono tabular-nums">ID {item.nationalId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.phone}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.county}, {item.constituency} ({item.ward})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{MEMBERSHIP_TIER_LABELS[item.membershipTier]}</span>
                </p>
                <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                  Captured {new Date(item.offlineCapturedAt).toLocaleString()}
                </p>
                {item.syncError && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-red-700 mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {item.syncError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDiscard(item.queueId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Discard
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
