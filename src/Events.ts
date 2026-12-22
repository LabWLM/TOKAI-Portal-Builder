export function OnGameModeStarted(): void {
  startRound();
}

export function OnGameModeEnding(): void {
  stopRound();
}

export function OnPlayerEarnedKill(
  eventPlayer: mod.Player,
  eventOtherPlayer: mod.Player,
  _death: mod.DeathType,
  _weapon: mod.WeaponUnlock
): void {
  recordKill(eventPlayer, eventOtherPlayer);
}
