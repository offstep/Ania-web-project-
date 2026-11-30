import { requireSupabase } from "./supabase.js";
export { isSupabaseConfigured } from "./supabase.js";

export async function authCall(kind, data = {}) {
  const client = requireSupabase();
  const email = data.email?.trim().toLowerCase();
  const redirectUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;

  if (kind === "in") {
    const { error } = await client.auth.signInWithPassword({ email, password: data.pw });
    if (error) throw error;
    return;
  }
  if (kind === "up") {
    const { error } = await client.auth.signUp({
      email,
      password: data.pw,
      options: { data: { full_name: data.name.trim() } },
    });
    if (error) throw error;
    return;
  }
  if (kind === "magic") {
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectUrl },
    });
    if (error) throw error;
    return;
  }
  if (kind === "reset") {
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
    if (error) throw error;
    return;
  }
  if (kind === "google" || kind === "apple") {
    const { error } = await client.auth.signInWithOAuth({
      provider: kind,
      options: { redirectTo: redirectUrl },
    });
    if (error) throw error;
    return;
  }
  throw new Error("Unsupported authentication action.");
}

export async function subscribeNewsletter(email) {
  const client = requireSupabase();
  const { error } = await client.from("newsletter_subscribers").insert({
    email: email.trim().toLowerCase(),
    consent_at: new Date().toISOString(),
    source: "website",
  });
  if (error && error.code !== "23505") throw error;
}

export async function getCurrentUser() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  return data.user;
}

export function watchAuth(callback) {
  const client = requireSupabase();
  return client.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
}

export async function signOut() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function loadActiveProducts() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("products")
    .select("id, name, brand, category, price_cents, currency, image_url, description, product_type, is_active")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((p) => ({
    ...p,
    cat: p.category,
    price: Number(p.price_cents) / 100,
    tone: ["#E8CFCC", "#C99F9A"],
    shape: p.product_type === "digital" ? "book" : "pump",
  }));
}


export async function addFavorite(productId, userId) {
  const client = requireSupabase();
  const { error } = await client.from("favorites").insert({ product_id: productId, user_id: userId });
  if (error && error.code !== "23505") throw error;
}

export async function removeFavorite(productId) {
  const client = requireSupabase();
  const { error } = await client.from("favorites").delete().eq("product_id", productId);
  if (error) throw error;
}

export async function loadUserFavorites() {
  const client = requireSupabase();
  const { data, error } = await client.from("favorites").select("product_id");
  if (error) throw error;
  return (data ?? []).map((row) => row.product_id);
}


export async function trackStorefrontPresence(payload) {
  const client = requireSupabase();
  const { error } = await client.rpc("track_storefront_presence", {
    p_visitor_id: payload.visitor_id,
    p_current_page: payload.current_page || "/",
    p_location_consent: Boolean(payload.location_consent),
    p_city: payload.city || null,
    p_country: payload.country || null,
    p_country_code: payload.country_code || null,
    p_latitude: payload.latitude ?? null,
    p_longitude: payload.longitude ?? null,
  });
  if (error) throw error;
}
