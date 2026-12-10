import 'server-only';

export type AllowedMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RouteRule {
    pattern: RegExp;
    methods: ReadonlyArray<AllowedMethod>;
    auth: 'public' | 'required';
    includeIdentityClaims?: boolean;
}

const UUID_OR_ID = '[A-Za-z0-9_-]{1,128}';

const ALLOWLIST: ReadonlyArray<RouteRule> = [
    // Public catalog & profiles
    { pattern: /^\/public\/farms$/, methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/public/farms/${UUID_OR_ID}$`), methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/public/farmers/${UUID_OR_ID}$`), methods: ['GET'], auth: 'public' },
    { pattern: /^\/marketplace\/listings$/, methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/marketplace/listings/${UUID_OR_ID}$`), methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/marketplace/listings/${UUID_OR_ID}/reviews$`), methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/farmers/${UUID_OR_ID}$`), methods: ['GET'], auth: 'public' },
    { pattern: new RegExp(`^/farmers/${UUID_OR_ID}/ratings$`), methods: ['GET'], auth: 'public' },
    { pattern: /^\/crops$/, methods: ['GET'], auth: 'public' },
    { pattern: /^\/crop-types$/, methods: ['GET', 'POST'], auth: 'required' },

    // Auth enrollment & account profile
    { pattern: /^\/auth\/enroll$/, methods: ['POST'], auth: 'required', includeIdentityClaims: true },
    { pattern: /^\/auth\/me$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/users\/me$/, methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: /^\/users\/apply-role$/, methods: ['POST'], auth: 'required' },
    { pattern: /^\/users\/role-application$/, methods: ['GET'], auth: 'required' },

    // Farms & plots (/farmer/* canonical backend routes + legacy aliases)
    { pattern: /^\/farmer\/me$/, methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: /^\/farmer\/farms$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/farmer/farms/${UUID_OR_ID}$`), methods: ['GET', 'PATCH', 'DELETE'], auth: 'required' },
    { pattern: new RegExp(`^/farmer/farms/${UUID_OR_ID}/plots$`), methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/farmer/plots/${UUID_OR_ID}$`), methods: ['GET', 'PATCH', 'DELETE'], auth: 'required' },
    { pattern: /^\/farmers\/me$/, methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: /^\/farms$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/farms/${UUID_OR_ID}$`), methods: ['GET', 'PATCH', 'DELETE'], auth: 'required' },
    { pattern: new RegExp(`^/farms/${UUID_OR_ID}/plots$`), methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/farms/${UUID_OR_ID}/verification$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/plots/${UUID_OR_ID}$`), methods: ['GET', 'PATCH', 'DELETE'], auth: 'required' },

    // ImageKit Media
    { pattern: /^\/media\/auth$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/media\/upload$/, methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/media/${UUID_OR_ID}$`), methods: ['DELETE'], auth: 'required' },
    { pattern: /^\/media$/, methods: ['POST'], auth: 'required' },

    // Crop cycles & cultivation
    { pattern: new RegExp(`^/plots/${UUID_OR_ID}/crop-cycles$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/crop-cycles$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/crop-cycles/${UUID_OR_ID}$`), methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: new RegExp(`^/crop-cycles/${UUID_OR_ID}/progress$`), methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/crop-cycles/${UUID_OR_ID}/harvest$`), methods: ['POST'], auth: 'required' },

    // Farmer listings
    { pattern: /^\/listings$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/listings/${UUID_OR_ID}$`), methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: new RegExp(`^/listings/${UUID_OR_ID}/submit$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/listings/${UUID_OR_ID}/unpublish$`), methods: ['POST'], auth: 'required' },

    // Cart & checkout
    { pattern: /^\/cart$/, methods: ['GET', 'DELETE'], auth: 'required' },
    { pattern: new RegExp(`^/cart/items/${UUID_OR_ID}$`), methods: ['PUT', 'DELETE'], auth: 'required' },
    { pattern: /^\/checkout\/quote$/, methods: ['POST'], auth: 'required' },
    { pattern: /^\/checkout$/, methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/checkout/${UUID_OR_ID}$`), methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/checkout/${UUID_OR_ID}/cancel$`), methods: ['POST'], auth: 'required' },

    // Payments
    { pattern: new RegExp(`^/payments/${UUID_OR_ID}/simulate$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/payments/${UUID_OR_ID}$`), methods: ['GET'], auth: 'required' },

    // Orders & fulfillment
    { pattern: /^\/orders$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}$`), methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/accept$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/reject$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/status$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/payment$`), methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/delivery$`), methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/cancellation-requests$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/cancellation-requests/${UUID_OR_ID}/resolve$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/farmer-rating$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/items/${UUID_OR_ID}/review$`), methods: ['POST'], auth: 'required' },
    // Two-way reviews (buyer -> farmer and farmer -> buyer)
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/items/${UUID_OR_ID}/reviews$`), methods: ['POST'], auth: 'required' },
    // Buyer-confirmed delivery receipt (idempotent)
    { pattern: new RegExp(`^/orders/${UUID_OR_ID}/delivery/confirm$`), methods: ['POST'], auth: 'required' },

    // Addresses
    { pattern: /^\/addresses$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/addresses/${UUID_OR_ID}$`), methods: ['PATCH', 'DELETE'], auth: 'required' },

    // Reviews & disputes
    { pattern: /^\/reviews\/me$/, methods: ['GET'], auth: 'required' },
    // Public landing-page testimonials (PUBLISHED reviews only)
    { pattern: /^\/public\/reviews$/, methods: ['GET'], auth: 'public' },
    { pattern: /^\/disputes$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/disputes/${UUID_OR_ID}$`), methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/disputes/${UUID_OR_ID}/messages$`), methods: ['POST'], auth: 'required' },

    // Notifications
    { pattern: /^\/notifications$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/notifications\/unread-count$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/notifications/${UUID_OR_ID}/read$`), methods: ['PATCH', 'POST'], auth: 'required' },
    { pattern: /^\/notifications\/read-all$/, methods: ['POST'], auth: 'required' },

    // Analytics, recommendations, preferences & AgriAI
    { pattern: /^\/analytics\/(farmer|customer|admin|sustainability)$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/recommendations\/(customer|farmer)$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/preferences\/me$/, methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: /^\/ai\/conversations$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/ai/conversations/${UUID_OR_ID}$`), methods: ['GET', 'DELETE'], auth: 'required' },
    { pattern: new RegExp(`^/ai/conversations/${UUID_OR_ID}/messages$`), methods: ['POST'], auth: 'required' },
    // Weather-grounded farmer advisory (forecast + crop cycle → do / don't)
    { pattern: /^\/ai\/advisory$/, methods: ['GET'], auth: 'required' },

    // Admin
    { pattern: /^\/admin\/users$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/users/${UUID_OR_ID}/status$`), methods: ['PATCH'], auth: 'required' },
    // Better Auth's `admin()` plugin owns `role`/`banned`. These backend
    // routes are the domain layer: a precheck that enforces the
    // last-administrator guard, and a record step that writes the audit
    // trail and applies the domain side effects.
    { pattern: new RegExp(`^/admin/users/${UUID_OR_ID}/role/precheck$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/users/${UUID_OR_ID}/role$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/users/${UUID_OR_ID}/ban/precheck$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/users/${UUID_OR_ID}/ban$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/role-requests$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/role-requests/(farmer|buyer)/${UUID_OR_ID}$`), methods: ['PATCH'], auth: 'required' },
    { pattern: new RegExp(`^/admin/farmers/${UUID_OR_ID}/verification$`), methods: ['PATCH'], auth: 'required' },
    { pattern: /^\/admin\/verifications$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/verifications/${UUID_OR_ID}/resolve$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/listings$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/listings/${UUID_OR_ID}/moderate$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/disputes/${UUID_OR_ID}/resolve$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/deliveries$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/deliveries/${UUID_OR_ID}/assign$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/deliveries/${UUID_OR_ID}/status$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/delivery-partners$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: /^\/admin\/settings\/commission$/, methods: ['GET', 'PATCH'], auth: 'required' },
    { pattern: /^\/admin\/reviews$/, methods: ['GET'], auth: 'required' },
    { pattern: new RegExp(`^/admin/reviews/${UUID_OR_ID}/remove$`), methods: ['POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/reviews/${UUID_OR_ID}/approve$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/ai\/metrics$/, methods: ['GET'], auth: 'required' },
    { pattern: /^\/admin\/knowledge$/, methods: ['GET', 'POST'], auth: 'required' },
    { pattern: new RegExp(`^/admin/knowledge/${UUID_OR_ID}/approve$`), methods: ['POST'], auth: 'required' },
    { pattern: /^\/admin\/audit$/, methods: ['GET'], auth: 'required' },
];

export type RouteMatchResult =
    | { ok: true; rule: RouteRule }
    | { ok: false; status: 400 | 403 | 405; code: string; message: string };

export function normalizeDomainPath(segments: string[]): string | null {
    if (!segments.length) return null;

    for (const seg of segments) {
        if (
            !seg ||
            seg === '.' ||
            seg === '..' ||
            seg.includes('..') ||
            seg.includes('/') ||
            seg.includes('\\') ||
            seg.includes('%2f') ||
            seg.includes('%2F')
        ) {
            return null;
        }
    }

    return `/${segments.join('/')}`;
}

export function matchAllowlistedRoute(
    path: string,
    method: string,
): RouteMatchResult {
    const upperMethod = method.toUpperCase() as AllowedMethod;
    const matchedByPath = ALLOWLIST.filter((rule) => rule.pattern.test(path));

    if (matchedByPath.length === 0) {
        return {
            ok: false,
            status: 403,
            code: 'BFF_ROUTE_FORBIDDEN',
            message: 'The requested domain route is not allowlisted.',
        };
    }

    const matchedWithMethod = matchedByPath.find((rule) =>
        rule.methods.includes(upperMethod),
    );

    if (!matchedWithMethod) {
        return {
            ok: false,
            status: 405,
            code: 'METHOD_NOT_ALLOWED',
            message: `HTTP method ${upperMethod} is not allowed on this route.`,
        };
    }

    return { ok: true, rule: matchedWithMethod };
}
