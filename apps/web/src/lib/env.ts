import { z } from 'zod';

const schema = z.object({
  /** Base URL of the Yalla API. Unused while API mocking is on. */
  VITE_API_URL: z.string().url().default('http://localhost:8000'),
  /** Clerk publishable key (safe to expose). Required once Clerk is wired in. */
  VITE_CLERK_PUBLISHABLE_KEY: z.string().optional(),
  /** Serve the API from in-browser mocks (MSW). On until the backend is ready. */
  VITE_API_MOCKING: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

const parsed = schema.safeParse(import.meta.env);
if (!parsed.success) {
  throw new Error(`Invalid environment variables: ${z.prettifyError(parsed.error)}`);
}

export const env = {
  apiUrl: parsed.data.VITE_API_URL,
  clerkPublishableKey: parsed.data.VITE_CLERK_PUBLISHABLE_KEY,
  apiMocking: parsed.data.VITE_API_MOCKING,
};
