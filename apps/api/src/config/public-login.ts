/**
 * The first versions of this project came with a script that made a platform admin with this email and
 * password. The code is public, so everybody can know them. create-platform-admin.ts switches that
 * account off, and signing in with this password is refused in production.
 */
export const publicLogin = { email: "claude-session@shoppilot.local", password: "PlatformAdmin123!" } as const;
