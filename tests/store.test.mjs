import test from 'node:test'; import assert from 'node:assert/strict';
const box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
const S = await import('../js/store.js');
test('a new install starts in Chinese with no player', () => { S.load(); assert.equal(S.data.lang, 'zh'); assert.equal(S.player(), undefined); });
test('players without a name are numbered, and each keeps their own game', () => {
  S.addPlayer('', 6); S.player().game = { moves: [1] }; S.addPlayer('Kim', 1); S.addPlayer('', 2); S.save(); S.load();
  assert.deepEqual(S.data.players.map((p) => p.name || p.number), [1, 'Kim', 2]); assert.equal(S.player().game, null); assert.deepEqual(S.data.players[0].game, { moves: [1] }); });
test('a broken save falls back to the last good copy', () => { S.save(); box.set('animal-chess', '{"broken'); S.load(); assert.equal(S.data.players.length, 3); });
test('an older save keeps its data and gets the new fields', () => { box.set('animal-chess', '{"version":1,"players":[{"id":4,"name":"A","animal":3,"lessons":["walk"]}]}'); S.load(); assert.equal(S.player().id, 4); assert.deepEqual(S.player().lessons, ['walk']); assert.equal(S.player().level, 'easy'); assert.deepEqual(S.player().journey, { stars: {}, losses: 0, help: true, game: null }); });
test('not more than six players', () => { for (let i = 0; i < 9; i++) S.addPlayer('', 1); assert.equal(S.data.players.length, 6); });
test('a deleted player is gone from the copy too', () => { S.addPlayer('', 1); S.data.current = 4; S.deletePlayer(); assert.ok(![...box.values()].some((v) => v.includes('"id":4,'))); });
