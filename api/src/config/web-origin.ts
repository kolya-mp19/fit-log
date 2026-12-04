export function readWebOrigin(): URL {
  return new URL(process.env.WEB_ORIGIN ?? 'http://localhost:3000');
}
