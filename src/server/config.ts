import "server-only";

export function hasSupabase() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
export function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}
export function generationConfiguration(now = new Date()) {
  const verified = Date.parse(process.env.FAL_PRICE_VERIFIED_ON ?? "");
  const age = now.getTime() - verified;
  const price = Number(process.env.FAL_KLING_USD_PER_SECOND);
  if (
    !process.env.FAL_KEY ||
    !Number.isFinite(price) ||
    price <= 0 ||
    price > 0.2 ||
    !Number.isFinite(age) ||
    age < 0 ||
    age > 7 * 86_400_000
  )
    return null;
  return {
    verifiedOn: new Date(verified).toISOString(),
    model: "fal-ai/kling-video/v2.5-turbo/pro/image-to-video",
    microusdPerSecond: Math.ceil(price * 1_000_000),
  };
}
