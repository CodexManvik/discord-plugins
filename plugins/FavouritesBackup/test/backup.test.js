const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FavouritesBackup.plugin.js');

const up = (n, ex = '7fffffff') => `https://cdn.discordapp.com/attachments/1/2/f${n}.gif?ex=${ex}&is=a&hm=b`;

test('a backup holds every favourite GIF, every saved item and every category', () => {
  const b = P.makeBackup({
    gifs: { [up(1)]: { src: up(1), width: 480, height: 270, format: 1, order: 3 }, 'https://tenor.com/view/x': { src: 'https://media.tenor.com/x.mp4', format: 2, order: 2 } },
    media: { videos: [{ url: 'https://x/v.mp4', name: 'v' }], pictures: [], files: [{ url: 'https://x/a.mp3', name: 'a' }] },
    categories: { gifs: [{ id: 'c1', name: 'Funny', items: ['/attachments/1/2/f1.gif'] }] },
    at: Date.UTC(2026, 10, 30)
  });
  assert.equal(P.isBackup(b), true);
  assert.equal(b.gifs.length, 2);
  assert.deepEqual(b.gifs[0], { url: up(1), src: up(1), width: 480, height: 270, format: 1, order: 3 });
  assert.equal(b.videos.length, 1);
  assert.equal(b.files.length, 1);
  assert.equal(b.at, '2026-11-30T00:00:00.000Z');
  assert.equal(P.isBackup({ app: 'something else' }), false);
});

test('importing adds only what is missing, matching uploads by file whatever their signature', () => {
  const backup = P.makeBackup({
    gifs: { [up(1, 'aaaa')]: { src: up(1, 'aaaa') }, [up(2)]: { src: up(2) } },
    media: { videos: [{ url: 'https://x/v.mp4' }, { url: 'https://x/w.mp4' }] },
    categories: { gifs: [{ id: 'old', name: 'Funny', items: ['k1', 'k2'] }, { id: 'c9', name: 'Cats', items: ['k3'] }] }
  });
  const now = {
    gifs: { [up(1, 'bbbb')]: {} }, // the same file, its link renewed since
    media: { videos: [{ url: 'https://x/v.mp4' }], pictures: [], files: [] },
    categories: { gifs: [{ id: 'mine', name: 'funny', items: ['k1'] }] }
  };
  const p = P.plan(backup, now);
  assert.deepEqual(p.gifs.map((g) => g.url), [up(2)]);
  assert.deepEqual(p.media.videos.map((v) => v.url), ['https://x/w.mp4']);
  assert.deepEqual(p.categories.gifs.map((c) => [c.id, c.name, c.items]), [['mine', 'funny', ['k1', 'k2']], ['c9', 'Cats', ['k3']]], 'same name (any case) merged, a new one added');
  assert.equal(p.newCategories, 1);
  assert.equal(p.categorised, 2);
});

test('backups are named by date, and only the newest automatic ones are kept', () => {
  assert.match(P.backupName(new Date(2026, 10, 30, 14, 5)), /^favourites-2026-11-30-1405\.json$/);
  const names = ['favourites-2026-01-01-0000.json', 'favourites-2026-03-01-0000.json', 'favourites-2026-02-01-0000.json', 'notes.txt'];
  assert.deepEqual(P.oldBackups(names, 2), ['favourites-2026-01-01-0000.json']);
  assert.deepEqual(P.oldBackups(names, 5), []);
});
