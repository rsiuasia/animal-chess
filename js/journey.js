// The 20 levels, without a screen: which board, how KiKi plays, the stars, and what is open.
// player.journey: { stars: { level: 0-5 }, losses: lost games in a row, help: easier after three of them, game: the unfinished game }
export const STARS = 5;
// [board, head start, wander, sees, plans]. The last three are explained in kiki.mjs. They were chosen with many games against a
// careless beginner, who wins about 98 % of the games in level 1, 80 % in level 6, 50 % in level 15 and 5 % in level 20
const TABLE = [
  ['little', true, 0.95, 0.1, 0], ['little', true, 0.9, 0.2, 0], ['little', true, 0.8, 0.3, 0],
  ['little', false, 0.88, 0.4, 0], ['little', false, 0.8, 0.5, 0], ['little', false, 0.76, 0.58, 0],
  ['big', true, 0.65, 0.75, 0], ['big', true, 0.52, 0.88, 0], ['big', true, 0.45, 0.95, 0],
  ['big', false, 0.65, 0.75, 0], ['big', false, 0.6, 0.8, 0], ['big', false, 0.56, 0.84, 0], ['big', false, 0.52, 0.88, 0],
  ['big', false, 0.47, 0.95, 0], ['big', false, 0.4, 1, 0], ['big', false, 0.33, 1, 0],
  ['big', false, 0.3, 1, 0.07], ['big', false, 0.3, 1, 0.15], ['big', false, 0.3, 1, 0.28], ['big', false, 0, 1, 1],
];
export const LEVELS = TABLE.map(([board, head, wander, sees, plans], i) => ({ n: i + 1, board, head, mind: { wander, sees, plans } }));
// These levels give a badge: the animal with this strength
const BADGES = { 3: 1, 6: 2, 9: 3, 11: 4, 13: 5, 16: 6, 19: 7, 20: 8 };
export const badge = (n) => BADGES[n];

export const freshJourney = () => ({ stars: {}, losses: 0, help: true, game: null });
export const starsOf = (J, n) => J.stars[n] ?? 0;
export const allStars = (J) => LEVELS.reduce((a, { n }) => a + starsOf(J, n), 0);
export const nextLevel = (J) => LEVELS.find(({ n }) => starsOf(J, n) < STARS)?.n ?? null;
export const levelState = (J, n) => (starsOf(J, n) >= STARS ? 'done' : nextLevel(J) === n ? 'next' : 'later');
export const newGame = (n) => ({ level: n, board: LEVELS[n - 1].board, head: LEVELS[n - 1].head, two: false, moves: [] });

// How KiKi plays this level now. After three lost games in a row she makes more mistakes, until the player wins
export const helping = (J) => J.help && J.losses >= 3;
export function mindOf(J, n) {
  const { wander, sees, plans } = LEVELS[n - 1].mind;
  return helping(J) ? { wander: Math.min(0.95, wander + 0.2), sees: sees * 0.85, plans: plans * 0.3 } : { wander, sees, plans };
}
// Called once, when a game ends. A lost game or a draw never takes a star away. game.star: the star that this game gave
export function score(J, game, winner) {
  if (winner === 'r') J.losses++;
  if (winner !== 'b') return;
  J.losses = 0;
  if (starsOf(J, game.level) < STARS) game.star = J.stars[game.level] = starsOf(J, game.level) + 1;
}
