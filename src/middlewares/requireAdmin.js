// requireAdmin — Clerk authentication PLUS admin-role authorization.
//
// Before this, every write route used ClerkExpressRequireAuth() alone, so
// ANY signed-in Clerk user could create/edit/delete blogs, news and
// associates. The frontend ProtectedRoute already checks
// `user.publicMetadata.role === "admin"`, but that is only UI gating;
// this middleware enforces the same rule on the server.
//
// ---------------------------------------------------------------------
// CLERK DASHBOARD SETUP (one-time, do this when deploying):
//
// 1. Sessions -> "Customize session token" -> add this claim so the role
//    travels inside the session token and no extra API call is needed:
//
//        { "metadata": "{{user.public_metadata}}" }
//
//    (The admin user's public metadata must contain {"role": "admin"} —
//    Users -> select user -> Public metadata. The frontend already relies
//    on this, so it should already be set.)
//
// 2. Restrict sign-up so strangers cannot create accounts at all:
//    User & Authentication -> Restrictions -> enable "Restricted" sign-up
//    mode (only invited/allowlisted users can sign up), or disable public
//    sign-up entirely if the admin account already exists. Even with
//    requireAdmin in place, open sign-up is unnecessary attack surface.
//
// If step 1 is skipped, this middleware still works: it falls back to
// fetching the user via clerkClient.users.getUser() and reading
// publicMetadata.role (one extra Clerk API call per admin request).
// ---------------------------------------------------------------------
//
// Responses are JSON: 401 when unauthenticated, 403 when signed in but
// not an admin. Never fails open: if the Clerk SDK cannot be loaded or
// the role cannot be verified as "admin", the request is rejected.

// Loaded defensively so this module (and its pure hasAdminRole export)
// can be required in unit tests without the Clerk SDK installed, and so a
// broken SDK install fails closed with a 500 instead of crashing boot
// for the public routes.
let ClerkExpressRequireAuth = null;
let clerkClient = null;
try {
  const clerkSdk = require("@clerk/clerk-sdk-node");
  ClerkExpressRequireAuth = clerkSdk.ClerkExpressRequireAuth;
  clerkClient =
    clerkSdk.clerkClient ||
    (clerkSdk.createClerkClient
      ? clerkSdk.createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY })
      : null);
} catch (err) {
  console.error("[requireAdmin] Failed to load @clerk/clerk-sdk-node:", err.message);
}

let clerkRequireAuth = null;
if (ClerkExpressRequireAuth) {
  try {
    clerkRequireAuth = ClerkExpressRequireAuth();
  } catch (err) {
    console.error("[requireAdmin] ClerkExpressRequireAuth() failed:", err.message);
  }
}

/**
 * Extract the role from Clerk session claims, supporting every shape in
 * use: the recommended custom claim { metadata: { role } }, a
 * { publicMetadata: { role } } claim, a bare { role } claim, and
 * { public_metadata: { role } }. Returns null when no role claim is
 * present at all (caller then falls back to fetching the user).
 */
function roleFromClaims(claims) {
  if (!claims || typeof claims !== "object") return null;
  const candidates = [
    claims.metadata && claims.metadata.role,
    claims.publicMetadata && claims.publicMetadata.role,
    claims.public_metadata && claims.public_metadata.role,
    claims.role,
  ];
  for (const role of candidates) {
    if (typeof role === "string" && role) return role;
  }
  return null;
}

/** True only when the session claims carry role === "admin". Pure. */
function hasAdminRole(claims) {
  return roleFromClaims(claims) === "admin";
}

function requireAdmin(req, res, next) {
  if (!clerkRequireAuth) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured on the server.",
    });
  }

  // ClerkExpressRequireAuth verifies the session token and populates
  // req.auth ({ userId, sessionId, sessionClaims, ... }); on failure it
  // passes an "Unauthenticated" error to the callback instead of sending
  // a response, so we translate it into a 401 JSON here.
  return clerkRequireAuth(req, res, async (authError) => {
    if (res.headersSent) return undefined; // Clerk already responded
    try {
      // @clerk/clerk-sdk-node v5 sets req.auth as a plain object; newer
      // @clerk/express exposes req.auth() as a function. Support both.
      const auth = typeof req.auth === "function" ? req.auth() : req.auth;

      if (authError || !auth || !auth.userId) {
        return res.status(401).json({
          success: false,
          message: "Unauthenticated: Please login again.",
        });
      }

      let role = roleFromClaims(auth.sessionClaims);

      // No role in the token (session-token customization not done yet):
      // fall back to the user's publicMetadata via the Clerk API.
      if (role === null && clerkClient && clerkClient.users) {
        try {
          const user = await clerkClient.users.getUser(auth.userId);
          role =
            (user && user.publicMetadata && user.publicMetadata.role) || null;
        } catch (err) {
          console.error("[requireAdmin] clerkClient getUser failed:", err.message);
          role = null;
        }
      }

      if (role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Forbidden: admin access required.",
        });
      }

      req.adminUserId = auth.userId;
      return next();
    } catch (err) {
      console.error("[requireAdmin] Unexpected error:", err);
      return res.status(500).json({
        success: false,
        message: "Authentication check failed.",
      });
    }
  });
}

module.exports = { requireAdmin, hasAdminRole, roleFromClaims };
