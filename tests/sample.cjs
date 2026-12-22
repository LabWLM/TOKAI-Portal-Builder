const assert = require('node:assert/strict');

module.exports = async ({ load, profile }) => {
  const limit = profile === 'short' ? 3 : 10;
  const scores = new Map(), winners = [];
  const game = load({
    Equals: (a, b) => a === b,
    GetTeam: x => x.team ?? x,
    SetGameModeTargetScore: n => assert.equal(n, limit),
    SetGameModeScore: (side, n) => scores.set(side, n),
    GetGameModeScore: side => scores.get(side),
    EndGameMode: side => winners.push(side)
  });
  for (const side of [1, 2]) {
    const a = { team: side }, b = { team: 3 - side };
    game.OnGameModeStarted();
    game.OnPlayerEarnedKill(a, a);
    assert.equal(scores.get(side), 0);
    for (let i = 0; i < limit + 1; i++) game.OnPlayerEarnedKill(a, b);
    assert.equal(scores.get(side), limit);
    assert.equal(scores.get(b.team), 0);
    game.OnGameModeEnding();
    game.OnPlayerEarnedKill(b, a);
    assert.equal(scores.get(b.team), 0);
  }
  assert.deepEqual(winners, [1, 2]);
};
