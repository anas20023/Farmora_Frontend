import { createAuthClient } from 'better-auth/react';
import {
    usernameClient,
    adminClient,
    inferAdditionalFields,
    jwtClient,
} from 'better-auth/client/plugins';

// Client auth must use the origin serving this Next.js app so the session
// cookie is written and sent to the same host that protects /dashboard.
const authBaseURL =
    typeof window !== 'undefined'
        ? window.location.origin
        : process.env.BETTER_AUTH_URL;

export const authClient = createAuthClient({
    baseURL: authBaseURL,
    plugins: [
        jwtClient(),
        usernameClient({ displayUsername: false }),
        adminClient(),
        inferAdditionalFields({
            user: {
                wished_role: {
                    type: 'string',
                    required: true,
                    input: true, // Set to true if the field can be passed during sign-up
                    returned: true, // Set to true if it should be returned in API responses
                },
            },
        }),
    ],
});
export const { signIn, signUp, useSession } = authClient;
