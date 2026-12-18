import type { ConfirmedPoint } from './workspace';
import { authHeaders } from './supabase';

export interface GatewayConfig { url: string; publicKey: string; }
export interface PostcodeLookup { postcode: string; valid: boolean; administrative_address?: { state_name?: string; lga_name?: string; locality_name?: string; zone?: string }; recent_house_address?: { recent?: string }; building_use_status?: string; }
export interface PostcodeSuggestion { postcode: string; label: string; }
export type GatewayAction = 'health' | 'lookup' | 'search' | 'geocode';
const defaultConfig: GatewayConfig = { url: import.meta.env?.VITE_SUPABASE_URL || '', publicKey: import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || '' };
export function loadGateway(): GatewayConfig { return defaultConfig; }
export function validateGateway(config: GatewayConfig) {
  let url: URL;
  try { url = new URL(config.url); } catch { throw new Error('The address service is not configured. Please contact the application administrator.'); }
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co') || url.pathname !== '/' || url.username || url.password || url.search || url.hash) throw new Error('The address service configuration is invalid. Please contact the application administrator.');
  if (!config.publicKey.trim().startsWith('sb_publishable_')) throw new Error('The address service is not configured. Please contact the application administrator.');
  return { url: url.origin, publicKey: config.publicKey.trim() };
}
export async function gatewayRequest(config: GatewayConfig, action: GatewayAction, values: Record<string, unknown> = {}, signal?: AbortSignal) {
  const safe = validateGateway(config);
  const response = await fetch(`${safe.url}/functions/v1/wakapoint-gateway`, { method: 'POST', headers: await authHeaders(safe), body: JSON.stringify({ action, ...values }), signal: signal ?? AbortSignal.timeout(12000) });
  let body: { data?: unknown; error?: { message?: string } };
  try { body = await response.json(); } catch { throw new Error('The gateway returned an unreadable response. Check its deployment.'); }
  if (!response.ok) throw new Error(body.error?.message || `Gateway request failed (${response.status}).`);
  return body.data;
}
/**
 * Ask the gateway to geocode a redacted delivery description through Mapbox (country=ng).
 * Returns a geocoded_estimate point, or null when Mapbox had no match. Throws on transport,
 * timeout or gateway errors so callers can keep the locality-centre fallback and surface status.
 */
export async function geocodeAddress(config: GatewayConfig, query: string, signal?: AbortSignal): Promise<ConfirmedPoint | null> {
  const text = typeof query === 'string' ? query.trim().slice(0, 300) : '';
  if (text.length < 2) return null;
  const data = await gatewayRequest(config, 'geocode', { query: text }, signal ?? AbortSignal.timeout(9000));
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  const { latitude, longitude } = record;
  if (typeof latitude !== 'number' || !Number.isFinite(latitude) || Math.abs(latitude) > 90 || typeof longitude !== 'number' || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  const label = typeof record.place_name === 'string' && record.place_name.trim() ? record.place_name.trim().slice(0, 200) : undefined;
  const placeType = typeof record.place_type === 'string' && /^[a-z_]{1,30}$/.test(record.place_type) ? record.place_type : undefined;
  return { latitude, longitude, source: 'geocoded_estimate', ...(label ? { label } : {}), ...(placeType ? { placeType } : {}) };
}
