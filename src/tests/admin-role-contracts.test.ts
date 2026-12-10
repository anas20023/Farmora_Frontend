import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Frontend contract regression tests for the admin role vocabulary.
 *
 * These would have FAILED against the pre-consolidation code, where:
 *  - `DomainRole` was `'FARMER' | 'CUSTOMER' | 'ADMIN'` (uppercase), while
 *    the database stores lowercase `user` | `farmer` | `buyer` | `admin` and
 *    the backend's `requireRole` middleware compares against those lowercase
 *    values. The admin role filter could therefore never match a buyer, and
 *    the role `<select>` offered values that were not the user's real role;
 *  - the vocabulary used `CUSTOMER` where the stored value is `buyer`, so a
 *    role persisted through the old UI matched no authorization check;
 *  - the admin users page rendered two independent user tables with two
 *    independent mutators over the same `auth."user"` rows.
 */

const {
    SYSTEM_ROLES,
    DEFAULT_SYSTEM_ROLE,
    normalizeSystemRole,
} = await import('../lib/api/contracts.ts');

test('the role vocabulary matches the values persisted in the database', () => {
    assert.deepEqual(
        [...SYSTEM_ROLES].sort(),
        ['admin', 'buyer', 'farmer', 'user'],
        'The canonical roles must be the lowercase values stored in auth."user".role.',
    );

    for (const role of SYSTEM_ROLES) {
        assert.equal(
            role,
            role.toLowerCase(),
            `Role "${role}" must be stored lowercase so requireRole() matches it.`,
        );
    }
});

test('the legacy CUSTOMER spelling maps onto the stored buyer role', () => {
    assert.equal(
        normalizeSystemRole('CUSTOMER'),
        'buyer',
        'The legacy CUSTOMER spelling must resolve to the stored "buyer" role.',
    );
    assert.equal(
        normalizeSystemRole('customer'),
        'buyer',
        'The legacy CUSTOMER spelling must resolve to the stored "buyer" role.',
    );
});

test('uppercase legacy roles normalize to their stored equivalents', () => {
    assert.equal(normalizeSystemRole('FARMER'), 'farmer');
    assert.equal(normalizeSystemRole('ADMIN'), 'admin');
    assert.equal(normalizeSystemRole('USER'), 'user');
    assert.equal(normalizeSystemRole('BUYER'), 'buyer');
});

test('unknown or missing roles fall back to the default role', () => {
    assert.equal(normalizeSystemRole(undefined), DEFAULT_SYSTEM_ROLE);
    assert.equal(normalizeSystemRole(null), DEFAULT_SYSTEM_ROLE);
    assert.equal(normalizeSystemRole(''), DEFAULT_SYSTEM_ROLE);
    assert.equal(normalizeSystemRole('  '), DEFAULT_SYSTEM_ROLE);
    assert.equal(normalizeSystemRole('moderator'), DEFAULT_SYSTEM_ROLE);
    assert.equal(normalizeSystemRole(42), DEFAULT_SYSTEM_ROLE);
});

test('the default role is a member of the canonical vocabulary', () => {
    assert.ok(
        (SYSTEM_ROLES as readonly string[]).includes(DEFAULT_SYSTEM_ROLE),
        'DEFAULT_SYSTEM_ROLE must be one of SYSTEM_ROLES.',
    );
});

test('the domain role alias resolves to the canonical vocabulary', async () => {
    const { normalizeSystemRole: normalize } = await import(
        '../lib/api/contracts.ts'
    );
    for (const role of SYSTEM_ROLES) {
        assert.equal(
            normalize(role),
            role,
            `Normalizing "${role}" must be a no-op.`,
        );
    }
});
