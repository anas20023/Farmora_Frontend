import { createAccessControl } from 'better-auth/plugins/access';

/**
 * Better Auth `admin()` plugin roles for Farmora.
 *
 * The plugin only accepts roles declared in its `roles` map. Farmora needs
 * four distinct account roles, so they are declared here with the canonical
 * lowercase vocabulary that the database stores and that the backend's
 * `requireRole` middleware compares against.
 *
 * `farmer` and `buyer` are ordinary domain roles: they grant no
 * administrative permissions. Only `admin` does.
 */

const statements = {
    user: [
        'create',
        'list',
        'set-role',
        'ban',
        'impersonate',
        'impersonate-admins',
        'delete',
        'set-password',
        'set-email',
        'get',
        'update',
    ] as const,
    session: ['list', 'revoke', 'delete'] as const,
};

const ac = createAccessControl(statements);

/** Full administrative control. */
export const adminRole = ac.newRole({
    user: [
        'create',
        'list',
        'set-role',
        'ban',
        'impersonate',
        'delete',
        'set-password',
        'set-email',
        'get',
        'update',
    ],
    session: ['list', 'revoke', 'delete'],
});

/** A regular Farmora account with no administrative permissions. */
export const userRole = ac.newRole({
    user: [],
    session: [],
});

/** A farmer account. Domain role only — no administrative permissions. */
export const farmerRole = ac.newRole({
    user: [],
    session: [],
});

/** A buyer account. Domain role only — no administrative permissions. */
export const buyerRole = ac.newRole({
    user: [],
    session: [],
});

export const farmoraAdminRoles = {
    admin: adminRole,
    user: userRole,
    farmer: farmerRole,
    buyer: buyerRole,
};
