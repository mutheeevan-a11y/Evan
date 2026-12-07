import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  Shield,
  LogOut,
  Menu,
  X,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { updateOwnUserProfile } from './lib/offlineQueue';
import { KENYA_COUNTIES, PartyMember } from './types/party';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { MemberRegistrationForm } from './components/MemberRegistrationForm';
import { MemberDirectory } from './components/MemberDirectory';
import { OfflineSyncManager } from './components/OfflineSyncManager';
import { AdminAccessControl } from './components/AdminAccessControl';
import { PWAInstallButton } from './components/PWAInstallButton';

type WorkspaceTab = 'analytics' | 'register' | 'directory' | 'offline' | 'admin';

const TAB_LABELS: Record<WorkspaceTab, string> = {
  analytics: 'Analytics',
  register: 'Register Member',
  directory: 'Member Directory',
  offline: 'Offline Queue',
  admin: 'Access Control',
};

function LandingPortal({
  onSignIn,
  authError,
}: {
  onSignIn: () => Promise<void>;
  authError: string | null;
}) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-950 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/images_52baf72e.png"
              alt="Linda Mwananchi Party"
              className="h-9 w-auto object-contain"
            />
            <span className="font-display text-base font-bold tracking-tight text-slate-950">
              Sifuna Mashinani
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#capabilities" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#security" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Access Control
            </a>
            <a href="#offline" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Offline Entry
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In to Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3">
                {!crestFailed ? (
                  <img
                    src="/assets/aistudio/images_52baf72e.png"
                    alt="Linda Mwananchi Party Logo"
                    referrerPolicy="no-referrer"
                    onError={() => setCrestFailed(true)}
                    className="h-12 w-auto object-contain shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-blue-700 text-white font-display font-bold flex items-center justify-center shrink-0">
                    LMP
                  </div>
                )}
                <p className="text-xs font-semibold text-blue-700">
                  Sifuna Mashinani · Linda Mwananchi Party Registry
                </p>
              </div>

              <h1
                className="font-display text-4xl sm:text-5xl font-bold text-slate-950 tracking-tight leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                Register citizens everywhere. Track growth in real time.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Built for Linda Mwananchi Party administrators and field member agents across all 47 counties. Capture enrollments offline in low-signal wards, sync securely to cloud storage, and inspect live demographic analytics.
              </p>

              {authError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg">
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Continue with Google Account
                </button>
                <PWAInstallButton variant="primary" />
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] bg-[#070B14] rounded-2xl overflow-hidden border border-slate-200 relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/civic_registration_banner_1796669908705.jpg"
                    alt="Linda Mwananchi Party community registration drive"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                    <Shield className="w-12 h-12 text-blue-500 mb-3" />
                    <p className="font-display text-lg font-bold">Linda Mwananchi Party</p>
                    <p className="text-xs text-slate-400 mt-1">National Field Registration Portal</p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-white">
                  <p className="font-mono text-xs text-blue-300">47 Counties · Real-Time Cloud Sync</p>
                  <p className="font-display text-base font-semibold mt-1">
                    Field agents enroll members online or offline with instant digital cards.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Column Capability Strip */}
        <section id="capabilities" className="border-t border-slate-200 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div id="security" className="space-y-2">
              <p className="font-mono text-xs font-semibold text-blue-700">01 · Role-Based Access</p>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Administrators & Field Agents
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Standard member agents view and manage only their own field enrollments, while party administrators verify records, audit activity, and govern county staff permissions.
              </p>
            </div>

            <div id="offline" className="space-y-2">
              <p className="font-mono text-xs font-semibold text-blue-700">02 · Offline Field Capture</p>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Resilient Zero-Signal Sync
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Continue registering citizens in remote wards without network access. Queued records persist locally and upload automatically with original capture timestamps when reconnected.
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-blue-700">03 · Real-Time Analytics</p>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Live County & Wing Telemetry
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Monitor 14-day registration velocity, county-by-county coverage, verification approval rates, and Youth and Women's League growth as records arrive.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Sifuna Mashinani · Linda Mwananchi Party Membership Registry</span>
          <span>Encrypted Cloud Storage · Role-Verified Access</span>
        </div>
      </footer>
    </div>
  );
}

function AuthenticatedWorkspace() {
  const {
    user,
    profile,
    privateInfo,
    isAdmin,
    authReady,
    profileLoading,
    authError,
    browserOnline,
    fieldOfflineMode,
    effectiveOnline,
    setFieldOfflineMode,
    offlineQueue,
    refreshOfflineQueue,
    syncingQueue,
    lastSyncMessage,
    triggerSyncNow,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('analytics');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  // Members state loaded via scoped real-time listener
  const [members, setMembers] = useState<PartyMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);

  // Own profile editor modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editCounty, setEditCounty] = useState('Nairobi');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!authReady || !user || !profile) return;

    setMembersLoading(true);
    const colRef = collection(db, 'members');
    const membersQuery = isAdmin
      ? query(colRef, orderBy('createdAt', 'desc'), limit(250))
      : query(colRef, where('registeredByUid', '==', user.uid), limit(250));

    const unsubscribe = onSnapshot(
      membersQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as PartyMember);
        // Sort client-side for agent queries so no composite index is needed
        list.sort((a, b) => {
          const aTime =
            a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (a.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          const bTime =
            b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (b.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          return bTime - aTime;
        });
        setMembers(list);
        setMembersLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'members');
      }
    );

    return unsubscribe;
  }, [authReady, user, profile, isAdmin]);

  const navItems = useMemo(() => {
    const base: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'register', label: 'Register Member', icon: UserPlus },
      { id: 'directory', label: 'Member Directory', icon: Users },
      {
        id: 'offline',
        label: 'Offline Queue',
        icon: effectiveOnline ? Wifi : WifiOff,
        badge: offlineQueue.length > 0 ? offlineQueue.length : undefined,
      },
    ];
    if (isAdmin) {
      base.push({ id: 'admin', label: 'Access Control', icon: Shield });
    }
    return base;
  }, [isAdmin, effectiveOnline, offlineQueue.length]);

  if (!authReady || (user && profileLoading && !profile)) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-700 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-700">Verifying party credentials...</p>
      </div>
    );
  }

  if (!user) {
    return <LandingPortal onSignIn={signInWithGoogle} authError={authError} />;
  }

  const displayName = profile?.displayName || user.displayName || 'Party Agent';
  const assignedCounty = profile?.assignedCounty || 'Nairobi';
  const isSuspended = profile?.status === 'suspended';

  const openProfileEditor = () => {
    setEditDisplayName(displayName);
    setEditCounty(assignedCounty);
    setEditPhone(privateInfo?.phone || '');
    setProfileModalOpen(true);
  };

  const handleSaveOwnProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || editDisplayName.trim().length < 2) return;
    setSavingProfile(true);
    try {
      await updateOwnUserProfile(user.uid, editDisplayName, editCounty, editPhone);
      setProfileModalOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const selectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 flex flex-col lg:flex-row">
      {/* Desktop Sidebar (260px Obsidian Black) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#070B14] text-white border-r border-slate-900 min-h-screen sticky top-0 h-screen">
        <div className="p-5 border-b border-slate-800/80 space-y-2.5">
          {!crestFailed ? (
            <div className="bg-white rounded-lg px-3 py-2 inline-flex items-center justify-center w-full">
              <img
                src="/assets/aistudio/images_52baf72e.png"
                alt="Linda Mwananchi Party"
                referrerPolicy="no-referrer"
                onError={() => setCrestFailed(true)}
                className="h-10 w-auto object-contain"
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-blue-700 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
              LMP
            </div>
          )}
          <div className="min-w-0 flex items-center justify-between text-[11px]">
            <span className="font-display font-semibold text-white truncate">Sifuna Mashinani</span>
            <span className="text-blue-400 font-semibold shrink-0 ml-2">
              {isAdmin ? 'Admin' : 'Agent'}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded bg-black/40 text-blue-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Agent Identity Footer */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate">{assignedCounty} County</p>
          </div>

          <PWAInstallButton variant="sidebar" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openProfileEditor}
              disabled={!effectiveOnline || isSuspended}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            >
              <Settings className="w-3.5 h-3.5" />
              Profile
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-slate-950 rounded-lg cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <img
                  src="/assets/aistudio/images_52baf72e.png"
                  alt="Sifuna Mashinani"
                  className="h-7 w-auto object-contain lg:hidden shrink-0"
                />
                <span className="font-display font-bold text-slate-950 truncate lg:hidden">
                  Sifuna Mashinani
                </span>
                <span className="hidden lg:inline text-slate-400">Sifuna Mashinani</span>
                <span className="hidden lg:inline text-slate-300">/</span>
                <span className="hidden lg:inline font-semibold text-slate-950">
                  {TAB_LABELS[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="lg:hidden">
                <PWAInstallButton variant="compact" />
              </div>

              <button
                type="button"
                onClick={() => setFieldOfflineMode(!fieldOfflineMode)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveOnline
                    ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    : 'bg-slate-950 border-slate-950 text-white hover:bg-slate-900'
                }`}
              >
                {effectiveOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-blue-700" />
                    <span className="hidden sm:inline">Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-blue-400" />
                    <span>Offline Mode</span>
                  </>
                )}
              </button>

              {activeTab !== 'register' && (
                <button
                  type="button"
                  onClick={() => selectTab('register')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  New Member
                </button>
              )}
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-[#070B14] text-white border-t border-slate-800 px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-blue-700 text-white' : 'text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono text-xs tabular-nums">{item.badge}</span>
                    )}
                  </button>
                );
              })}
              <div className="pt-2 mt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>
                  {displayName} · {isAdmin ? 'Admin' : 'Agent'}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="text-white font-medium py-1 px-2"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Suspended Account Warning */}
        {isSuspended && (
          <div className="bg-red-700 text-white px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Your field agent account is currently suspended. New registrations and edits are disabled until an administrator reactivates your access.
            </span>
          </div>
        )}

        {/* Active Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'analytics' && (
            <AnalyticsDashboard
              members={members}
              loading={membersLoading}
              isAdmin={isAdmin}
              userUid={user.uid}
              userName={displayName}
              offlineQueue={offlineQueue}
              onNavigate={(tab) => selectTab(tab)}
            />
          )}

          {activeTab === 'register' && (
            <MemberRegistrationForm
              userUid={user.uid}
              userName={displayName}
              defaultCounty={assignedCounty}
              isAdmin={isAdmin}
              isAccountSuspended={isSuspended}
              effectiveOnline={effectiveOnline}
              onOfflineEnqueued={refreshOfflineQueue}
            />
          )}

          {activeTab === 'directory' && (
            <MemberDirectory
              members={members}
              loading={membersLoading}
              isAdmin={isAdmin}
              userUid={user.uid}
              userName={displayName}
              effectiveOnline={effectiveOnline}
              onRegisterClick={() => selectTab('register')}
            />
          )}

          {activeTab === 'offline' && (
            <OfflineSyncManager
              browserOnline={browserOnline}
              fieldOfflineMode={fieldOfflineMode}
              effectiveOnline={effectiveOnline}
              setFieldOfflineMode={setFieldOfflineMode}
              offlineQueue={offlineQueue}
              refreshOfflineQueue={refreshOfflineQueue}
              syncingQueue={syncingQueue}
              lastSyncMessage={lastSyncMessage}
              triggerSyncNow={triggerSyncNow}
              onGoRegister={() => selectTab('register')}
            />
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminAccessControl
              currentUserUid={user.uid}
              currentUserName={displayName}
              effectiveOnline={effectiveOnline}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact <= 15% mobile height) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#070B14] border-t border-slate-800 flex items-center justify-around h-14 px-2">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium relative ${
                active ? 'text-blue-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">
                {item.id === 'register'
                  ? 'Enroll'
                  : item.id === 'directory'
                  ? 'Members'
                  : item.id === 'offline'
                  ? `Offline${item.badge ? ` (${item.badge})` : ''}`
                  : 'Stats'}
              </span>
            </button>
          );
        })}
        {isAdmin && (
          <button
            type="button"
            onClick={() => selectTab('admin')}
            className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              activeTab === 'admin' ? 'text-blue-400' : 'text-slate-400'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>RBAC</span>
          </button>
        )}
      </nav>

      {/* Own Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-950">
                Agent Profile Settings
              </h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveOwnProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Assigned County
                </label>
                <select
                  value={editCounty}
                  onChange={(e) => setEditCounty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {KENYA_COUNTIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone (Private)
                </label>
                <input
                  type="tel"
                  maxLength={24}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+2547..."
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthenticatedWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
