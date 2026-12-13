import service from './service.mts';

const input = service.input();
const parseOrigin = (value: string): string => {
  const url = new URL(value);
  if (url.origin !== value) throw new Error(`Invalid frontend origin: use an origin without a trailing slash or path`);
  return value;
};
export const config = {
  NODE_ENV: input.nodeEnv,
  SESSION_DAYS: input.sessionDays,
  SHIPPING_AMOUNT: input.shippingAmount,
  TRUST_PROXY_HOPS: input.trustProxyHops,
};
export const origins = [parseOrigin(input.frontendUrl), ...input.additionalFrontendOrigins.split(',').filter(Boolean).map(value => parseOrigin(value.trim()))];
if (config.NODE_ENV === 'production' && origins.some(value => !value.startsWith('https://'))) throw new Error('Production frontend origins must use HTTPS');
export const cookieName = config.NODE_ENV === 'production' ? '__Host-triger-session' : 'triger-session';
export const cookieOptions = { httpOnly: true, secure: config.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
