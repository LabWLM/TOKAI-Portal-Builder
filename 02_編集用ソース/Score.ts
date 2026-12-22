let playing = false;

function startRound(): void {
  playing = false;
  mod.SetGameModeTargetScore(targetKills);
  for (const id of [1, 2]) mod.SetGameModeScore(mod.GetTeam(id), 0);
  playing = true;
}

function stopRound(): void {
  playing = false;
}

function recordKill(killer: mod.Player, victim: mod.Player): void {
  if (!playing) return;
  const team = mod.GetTeam(killer);
  const other = mod.GetTeam(victim);
  if (mod.Equals(team, other)) return;
  const score = mod.GetGameModeScore(team) + 1;
  mod.SetGameModeScore(team, score);
  if (score >= targetKills) {
    playing = false;
    mod.EndGameMode(team);
  }
}
