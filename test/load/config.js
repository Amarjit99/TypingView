export const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000/api/v1';
export const WS_URL = __ENV.WS_URL || 'ws://localhost:4000';
export const DURATION = __ENV.DURATION || '30s';
export const VUS = __ENV.VUS || 10;
export const STAGES = [
  { duration: '30s', target: 20 },
  { duration: '1m', target: 20 },
  { duration: '30s', target: 50 },
  { duration: '2m', target: 50 },
  { duration: '30s', target: 100 },
  { duration: '1m', target: 100 },
  { duration: '30s', target: 0 },
];
