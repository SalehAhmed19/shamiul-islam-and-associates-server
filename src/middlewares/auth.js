import { ClerkExpressRequireAuth } from '@clerk/clerk-sdk-node';

export const requireAuth = ClerkExpressRequireAuth({
  // আপনার .env ফাইলে CLERK_PUBLISHABLE_KEY এবং CLERK_SECRET_KEY থাকতে হবে
});