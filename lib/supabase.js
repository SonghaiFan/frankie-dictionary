import { createFrankieClient, getAppSchema, resolveFrankieConfigFromEnv } from "@frankie/auth";

const isHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

const frankieOneUrl = process.env.NEXT_PUBLIC_FRANKIE_ONE_URL?.trim();
const frankieOneKey = process.env.NEXT_PUBLIC_FRANKIE_ONE_PUBLISHABLE_KEY?.trim();
export const isFrankieOneMode = Boolean(frankieOneUrl && isHttpUrl(frankieOneUrl) && frankieOneKey);

// Pass Frankie One settings as a pair so a partial cutover keeps legacy working.
const config = resolveFrankieConfigFromEnv({
  NEXT_PUBLIC_FRANKIE_ONE_URL: isFrankieOneMode ? frankieOneUrl : undefined,
  NEXT_PUBLIC_FRANKIE_ONE_PUBLISHABLE_KEY: isFrankieOneMode ? frankieOneKey : undefined,
  NEXT_PUBLIC_FRANKIE_ONE_SSO_DOMAIN: process.env.NEXT_PUBLIC_FRANKIE_ONE_SSO_DOMAIN,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
}, isFrankieOneMode ? {} : { ssoDomain: null });

if (config && !isFrankieOneMode) {
  // Match the previous Supabase client's storage key to retain legacy sessions.
  const projectRef = new URL(config.url).hostname.split(".")[0];
  config.storageKey = `sb-${projectRef}-auth-token`;
}

export const supabase = createFrankieClient(config);
export const dictionaryDb = supabase && isFrankieOneMode ? getAppSchema(supabase, "dictionary") : supabase;
export const isCommunityEnabled = Boolean(supabase);
