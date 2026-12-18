import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';
import { gameServer } from './http.mjs';

const path = process.env.EYE_DB ? resolve(process.env.EYE_DB)
  : fileURLToPath(new URL('../.data/game.sqlite', import.meta.url));
mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
const store = openStore(path);
if (process.argv.includes('--report')) {
  console.log(JSON.stringify(store.report(), null, 2));
  store.close();
} else {
  const host = process.env.HOST || '127.0.0.1';
  const server = gameServer(store);
  server.listen(Number(process.env.PORT ?? 8049), host, () => {
    console.log('Game listening on http://' + host + ':' + server.address().port);
  });
}
