// Only the database-backed server enables collection. Never block gameplay.
const enabled = document.body.hasAttribute('data-collection');

export async function record(event) {
  if (!enabled) return;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    n => n.toString(16).padStart(2, '0')).join('');
  const body = JSON.stringify({ id, ...event });
  for (const delay of [0, 1000, 4000]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const response = await fetch('./api/events', {
        method: 'POST', body, keepalive: true, credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) return;
      if (response.status < 500) break;
    } catch { /* retry transient errors while the page is open */ }
  }
  console.warn('Unable to save anonymous game statistics.');
}
