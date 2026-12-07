import {
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  generateLogId,
  generateMemberId,
  generateMembershipNumber,
  MemberFormInput,
  OfflineQueuedMember,
  PartyMember,
  VerificationStatus,
} from '../types/party';

const QUEUE_STORAGE_KEY = 'lmp_offline_member_queue_v1';

export function readOfflineQueue(ownerUid?: string): OfflineQueuedMember[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineQueuedMember[];
    if (!Array.isArray(parsed)) return [];
    return ownerUid ? parsed.filter((item) => item.ownerUid === ownerUid) : parsed;
  } catch {
    return [];
  }
}

function writeAllOfflineQueue(items: OfflineQueuedMember[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to persist offline queue:', err);
  }
}

export function enqueueOfflineMember(
  input: MemberFormInput,
  ownerUid: string,
  ownerName: string
): OfflineQueuedMember {
  const memberId = generateMemberId();
  const item: OfflineQueuedMember = {
    queueId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    memberId,
    membershipNumber: generateMembershipNumber(input.county),
    fullName: input.fullName.trim(),
    nationalId: input.nationalId.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    county: input.county.trim(),
    constituency: input.constituency.trim(),
    ward: input.ward.trim(),
    gender: input.gender,
    ageGroup: input.ageGroup,
    membershipTier: input.membershipTier,
    notes: input.notes.trim(),
    offlineCapturedAt: new Date().toISOString(),
    ownerUid,
    ownerName: ownerName.trim().slice(0, 100) || 'Field Agent',
  };

  const existing = readOfflineQueue();
  writeAllOfflineQueue([item, ...existing]);
  return item;
}

export function updateOfflineQueueItem(
  queueId: string,
  updates: Partial<OfflineQueuedMember>
): OfflineQueuedMember[] {
  const existing = readOfflineQueue();
  const next = existing.map((item) =>
    item.queueId === queueId ? { ...item, ...updates } : item
  );
  writeAllOfflineQueue(next);
  return next;
}

export function removeOfflineQueueItem(queueId: string): OfflineQueuedMember[] {
  const existing = readOfflineQueue();
  const next = existing.filter((item) => item.queueId !== queueId);
  writeAllOfflineQueue(next);
  return next;
}

export async function createMemberInCloud(
  input: MemberFormInput,
  actorUid: string,
  actorName: string,
  options?: {
    memberId?: string;
    membershipNumber?: string;
    offlineCapturedAt?: string;
    autoVerify?: boolean;
  }
): Promise<{ memberId: string; membershipNumber: string }> {
  const memberId = options?.memberId || generateMemberId();
  const membershipNumber = options?.membershipNumber || generateMembershipNumber(input.county);
  const logId = generateLogId();
  const safeActorName = actorName.trim().slice(0, 100) || 'Field Agent';
  const verificationStatus: VerificationStatus = options?.autoVerify ? 'verified' : 'pending';

  const batch = writeBatch(db);
  const memberRef = doc(db, 'members', memberId);
  const logRef = doc(db, 'audit_logs', logId);

  batch.set(memberRef, {
    memberId,
    membershipNumber,
    fullName: input.fullName.trim().slice(0, 120),
    nationalId: input.nationalId.trim().slice(0, 20),
    phone: input.phone.trim().slice(0, 20),
    email: input.email.trim().slice(0, 160),
    county: input.county.trim().slice(0, 64),
    constituency: input.constituency.trim().slice(0, 64),
    ward: input.ward.trim().slice(0, 64),
    gender: input.gender,
    ageGroup: input.ageGroup,
    membershipTier: input.membershipTier,
    verificationStatus,
    registeredByUid: actorUid,
    registeredByName: safeActorName,
    offlineCapturedAt: (options?.offlineCapturedAt || '').slice(0, 40),
    notes: input.notes.trim().slice(0, 500),
    verifiedByUid: options?.autoVerify ? actorUid : '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    logId,
    action: 'member_created',
    targetId: memberId,
    actorUid,
    actorName: safeActorName,
    summary: `Registered ${input.fullName.trim().slice(0, 60)} (${membershipNumber}) in ${input.county.trim()}`.slice(0, 240),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { memberId, membershipNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${memberId}`);
  }
}

export async function syncQueuedMembersToCloud(
  ownerUid: string,
  ownerName: string
): Promise<{ syncedCount: number; failedCount: number }> {
  const items = readOfflineQueue(ownerUid);
  let syncedCount = 0;
  let failedCount = 0;

  for (const item of items) {
    try {
      await createMemberInCloud(
        {
          fullName: item.fullName,
          nationalId: item.nationalId,
          phone: item.phone,
          email: item.email,
          county: item.county,
          constituency: item.constituency,
          ward: item.ward,
          gender: item.gender,
          ageGroup: item.ageGroup,
          membershipTier: item.membershipTier,
          notes: item.notes,
        },
        ownerUid,
        ownerName || item.ownerName,
        {
          memberId: item.memberId,
          membershipNumber: item.membershipNumber,
          offlineCapturedAt: item.offlineCapturedAt,
        }
      );
      removeOfflineQueueItem(item.queueId);
      syncedCount += 1;
    } catch (error) {
      failedCount += 1;
      const msg = error instanceof Error ? error.message : 'Sync failed';
      updateOfflineQueueItem(item.queueId, { syncError: msg.slice(0, 180) });
    }
  }

  return { syncedCount, failedCount };
}

export async function updateMemberDetailsInCloud(
  member: PartyMember,
  updates: MemberFormInput,
  actorUid: string,
  actorName: string
): Promise<void> {
  const memberRef = doc(db, 'members', member.memberId);
  const logId = generateLogId();
  const logRef = doc(db, 'audit_logs', logId);
  const safeActorName = actorName.trim().slice(0, 100) || 'Member Agent';

  const batch = writeBatch(db);
  batch.update(memberRef, {
    fullName: updates.fullName.trim().slice(0, 120),
    nationalId: updates.nationalId.trim().slice(0, 20),
    phone: updates.phone.trim().slice(0, 20),
    email: updates.email.trim().slice(0, 160),
    county: updates.county.trim().slice(0, 64),
    constituency: updates.constituency.trim().slice(0, 64),
    ward: updates.ward.trim().slice(0, 64),
    gender: updates.gender,
    ageGroup: updates.ageGroup,
    membershipTier: updates.membershipTier,
    notes: updates.notes.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    logId,
    action: 'member_updated',
    targetId: member.memberId,
    actorUid,
    actorName: safeActorName,
    summary: `Updated details for ${updates.fullName.trim().slice(0, 60)} (${member.membershipNumber})`.slice(0, 240),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${member.memberId}`);
  }
}

export async function setMemberVerificationStatus(
  member: PartyMember,
  status: VerificationStatus,
  adminUid: string,
  adminName: string,
  notes?: string
): Promise<void> {
  const memberRef = doc(db, 'members', member.memberId);
  const logId = generateLogId();
  const logRef = doc(db, 'audit_logs', logId);
  const safeAdminName = adminName.trim().slice(0, 100) || 'Administrator';

  const batch = writeBatch(db);
  batch.update(memberRef, {
    verificationStatus: status,
    verifiedByUid: status === 'pending' ? '' : adminUid,
    notes: (notes !== undefined ? notes : member.notes || '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });

  batch.set(logRef, {
    logId,
    action: status === 'verified' ? 'member_verified' : status === 'rejected' ? 'member_rejected' : 'member_updated',
    targetId: member.memberId,
    actorUid: adminUid,
    actorName: safeAdminName,
    summary: `${status === 'verified' ? 'Verified' : status === 'rejected' ? 'Rejected' : 'Reopened'} ${member.fullName} (${member.membershipNumber})`.slice(0, 240),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${member.memberId}`);
  }
}

export async function deleteMemberRecord(
  member: PartyMember,
  adminUid: string,
  adminName: string
): Promise<void> {
  const memberRef = doc(db, 'members', member.memberId);
  const logId = generateLogId();
  const logRef = doc(db, 'audit_logs', logId);
  const safeAdminName = adminName.trim().slice(0, 100) || 'Administrator';

  try {
    await deleteDoc(memberRef);
    const batch = writeBatch(db);
    batch.set(logRef, {
      logId,
      action: 'member_deleted',
      targetId: member.memberId,
      actorUid: adminUid,
      actorName: safeAdminName,
      summary: `Removed duplicate/invalid record ${member.fullName} (${member.membershipNumber})`.slice(0, 240),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `members/${member.memberId}`);
  }
}

export async function updateAgentRoleOrStatus(
  targetUid: string,
  targetName: string,
  updates: { role?: 'admin' | 'agent'; status?: 'active' | 'suspended'; assignedCounty?: string },
  adminUid: string,
  adminName: string
): Promise<void> {
  const userRef = doc(db, 'users', targetUid);
  const adminGrantRef = doc(db, 'admins', targetUid);
  const logId = generateLogId();
  const logRef = doc(db, 'audit_logs', logId);
  const safeAdminName = adminName.trim().slice(0, 100) || 'Administrator';

  try {
    const batch = writeBatch(db);
    const profilePatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.role !== undefined) profilePatch.role = updates.role;
    if (updates.status !== undefined) profilePatch.status = updates.status;
    if (updates.assignedCounty !== undefined) profilePatch.assignedCounty = updates.assignedCounty.trim().slice(0, 64);

    batch.update(userRef, profilePatch);

    if (updates.role === 'admin') {
      batch.set(adminGrantRef, {
        uid: targetUid,
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    } else if (updates.role === 'agent') {
      batch.delete(adminGrantRef);
    }

    const action = updates.role !== undefined ? 'role_changed' : 'status_changed';
    const summaryParts: string[] = [];
    if (updates.role) summaryParts.push(`role set to ${updates.role}`);
    if (updates.status) summaryParts.push(`status set to ${updates.status}`);
    if (updates.assignedCounty) summaryParts.push(`county set to ${updates.assignedCounty}`);

    batch.set(logRef, {
      logId,
      action,
      targetId: targetUid,
      actorUid: adminUid,
      actorName: safeAdminName,
      summary: `Updated ${targetName}: ${summaryParts.join(', ')}`.slice(0, 240),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function seedSamplePartyMembers(
  adminUid: string,
  adminName: string
): Promise<number> {
  const samples: Array<MemberFormInput & { status: VerificationStatus }> = [
    {
      fullName: 'Wanjiku Njoroge',
      nationalId: '32481920',
      phone: '+254712440192',
      email: 'wanjiku.n@example.org',
      county: 'Nairobi',
      constituency: 'Westlands',
      ward: 'Parklands',
      gender: 'Female',
      ageGroup: '26-35',
      membershipTier: 'women_league',
      notes: 'Community coordinator during Westlands civic drive',
      status: 'verified',
    },
    {
      fullName: 'Brian Ochieng Otieno',
      nationalId: '35819204',
      phone: '+254722891034',
      email: 'brian.otieno@example.org',
      county: 'Kisumu',
      constituency: 'Kisumu Central',
      ward: 'Milimani',
      gender: 'Male',
      ageGroup: '18-25',
      membershipTier: 'youth',
      notes: 'University chapter mobilization lead',
      status: 'verified',
    },
    {
      fullName: 'Fatuma Hassan Bakari',
      nationalId: '28491032',
      phone: '+254733519022',
      email: '',
      county: 'Mombasa',
      constituency: 'Nyali',
      ward: 'Kongowea',
      gender: 'Female',
      ageGroup: '36-50',
      membershipTier: 'life',
      notes: 'Coast region founding patron',
      status: 'verified',
    },
    {
      fullName: 'Kipchoge Langat',
      nationalId: '31049281',
      phone: '+254718203941',
      email: '',
      county: 'Uasin Gishu',
      constituency: 'Kapseret',
      ward: 'Langas',
      gender: 'Male',
      ageGroup: '26-35',
      membershipTier: 'ordinary',
      notes: 'Registered at Eldoret town hall desk',
      status: 'verified',
    },
    {
      fullName: 'Grace Mutua Kavindu',
      nationalId: '34910283',
      phone: '+254701928374',
      email: 'grace.mutua@example.org',
      county: 'Machakos',
      constituency: 'Machakos Town',
      ward: 'Mua',
      gender: 'Female',
      ageGroup: '26-35',
      membershipTier: 'women_league',
      notes: 'Pending ward chairperson endorsement',
      status: 'pending',
    },
    {
      fullName: 'Dennis Kiprop Too',
      nationalId: '37102938',
      phone: '+254791029384',
      email: '',
      county: 'Nakuru',
      constituency: 'Naivasha',
      ward: 'Biashara',
      gender: 'Male',
      ageGroup: '18-25',
      membershipTier: 'youth',
      notes: 'Captured at market registration tent',
      status: 'pending',
    },
    {
      fullName: 'Esther Chebet Ruto',
      nationalId: '26491827',
      phone: '+254724192837',
      email: '',
      county: 'Kiambu',
      constituency: 'Thika Town',
      ward: 'Township',
      gender: 'Female',
      ageGroup: '51+',
      membershipTier: 'ordinary',
      notes: 'Small business association representative',
      status: 'verified',
    },
    {
      fullName: 'Samuel Wafula Simiyu',
      nationalId: '33192847',
      phone: '+254715928371',
      email: '',
      county: 'Bungoma',
      constituency: 'Kanduyi',
      ward: 'Musikoma',
      gender: 'Male',
      ageGroup: '36-50',
      membershipTier: 'ordinary',
      notes: 'Awaiting national ID cross-check',
      status: 'pending',
    },
  ];

  const batch = writeBatch(db);
  const safeActorName = adminName.trim().slice(0, 100) || 'Administrator';

  for (const sample of samples) {
    const memberId = generateMemberId();
    const membershipNumber = generateMembershipNumber(sample.county);
    const memberRef = doc(db, 'members', memberId);

    batch.set(memberRef, {
      memberId,
      membershipNumber,
      fullName: sample.fullName,
      nationalId: sample.nationalId,
      phone: sample.phone,
      email: sample.email,
      county: sample.county,
      constituency: sample.constituency,
      ward: sample.ward,
      gender: sample.gender,
      ageGroup: sample.ageGroup,
      membershipTier: sample.membershipTier,
      verificationStatus: sample.status,
      registeredByUid: adminUid,
      registeredByName: safeActorName,
      offlineCapturedAt: '',
      notes: sample.notes,
      verifiedByUid: sample.status === 'verified' ? adminUid : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const logId = generateLogId();
  batch.set(doc(db, 'audit_logs', logId), {
    logId,
    action: 'member_created',
    targetId: 'batch_seed',
    actorUid: adminUid,
    actorName: safeActorName,
    summary: `Initialized ${samples.length} sample county membership records`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'members');
  }
}

export async function updateOwnUserProfile(
  uid: string,
  displayName: string,
  assignedCounty: string,
  phone: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.trim().slice(0, 100),
      assignedCounty: assignedCounty.trim().slice(0, 64),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      phone: phone.trim().slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}
