/**
 * Security Rules Specification Verification Tests (Dirty Dozen Adversarial Suite)
 * Designed for @firebase/rules-unit-testing against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on Profile Create',
    collectionPath: 'users/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'attackerUid',
      displayName: 'Rogue Agent',
      role: 'admin',
      assignedCounty: 'Nairobi',
      status: 'active',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
  },
  {
    id: 2,
    name: 'Self-Role Escalation on Profile Update',
    collectionPath: 'users/agentUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin', updatedAt: 'SERVER_TIMESTAMP' },
  },
  {
    id: 3,
    name: 'Admin Grant Forgery',
    collectionPath: 'admins/agentUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'agentUid', grantedBy: 'agentUid', createdAt: 'SERVER_TIMESTAMP' },
  },
  {
    id: 4,
    name: 'Email Spoofing Admin Bypass (email_verified=false)',
    collectionPath: 'members',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { authEmail: 'mutheeevan@gmail.com', emailVerified: false },
  },
  {
    id: 5,
    name: 'PII Cross-Agent Read',
    collectionPath: 'members/memberOwnedByAgentB',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'agentAUid' },
  },
  {
    id: 6,
    name: 'Blanket Query Scraping',
    collectionPath: 'members',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'agentAUid', queryHasOwnerFilter: false },
  },
  {
    id: 7,
    name: 'User Private Info Cross-Read',
    collectionPath: 'users/agentBUid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'agentAUid' },
  },
  {
    id: 8,
    name: 'Member Self-Verification by Standard Agent',
    collectionPath: 'members/mem_008',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      memberId: 'mem_008',
      membershipNumber: 'LMP-NRB-0008',
      fullName: 'Amina Wanjiku',
      nationalId: '31234567',
      phone: '+254712345678',
      county: 'Nairobi',
      constituency: 'Westlands',
      ward: 'Parklands',
      gender: 'Female',
      ageGroup: '26-35',
      membershipTier: 'ordinary',
      verificationStatus: 'verified',
      registeredByUid: 'agentAUid',
      registeredByName: 'Agent A',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
  },
  {
    id: 9,
    name: 'Terminal State Tampering (Agent updating verified member)',
    collectionPath: 'members/mem_verified_001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { fullName: 'Altered Name', updatedAt: 'SERVER_TIMESTAMP' },
  },
  {
    id: 10,
    name: 'Shadow / Ghost Field Injection',
    collectionPath: 'members/mem_010',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      memberId: 'mem_010',
      membershipNumber: 'LMP-NRB-0010',
      fullName: 'John Kamau',
      nationalId: '29876543',
      phone: '+254700000010',
      county: 'Kiambu',
      constituency: 'Thika Town',
      ward: 'Township',
      gender: 'Male',
      ageGroup: '36-50',
      membershipTier: 'ordinary',
      verificationStatus: 'pending',
      registeredByUid: 'agentAUid',
      registeredByName: 'Agent A',
      isExempt: true,
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collectionPath: 'members/mem_011',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      memberId: 'mem_011',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 12,
    name: 'ID Poisoning & Notes Resource Exhaustion',
    collectionPath: `members/${'a'.repeat(256)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { notes: 'x'.repeat(1200) },
  },
];
