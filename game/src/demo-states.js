// demo-states.js — deterministic mid-battle setups reached with
// ?shot=cover|forecast|enemy|victory. These exist so screenshots show real
// game states (the same code paths a player reaches) at the interesting
// moments: a selected unit with its ranges, a forecast before the blow,
// the enemy committing, and the victory screen. Each returns instructions
// for the state machine; nothing here draws anything itself.

function place(state, name, x, y, hp) {
  const unit = state.units.find((u) => u.name === name);
  unit.x = x;
  unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function midBattlePositions(state) {
  // Turn 3: the company is across the bridge and the lines have met.
  place(state, 'Serin', 4, 3, 21);
  place(state, 'Tova', 2, 6, 24);
  place(state, 'Wren', 1, 1, 19);
  place(state, 'Ilya', 3, 5, 15);
  place(state, 'Maren', 1, 3, 20);
  place(state, 'Ghor', 5, 3, 19);
  place(state, 'Vess', 5, 5, 14);
  place(state, 'Ondine', 10, 2, 18);
  place(state, 'Rook', 9, 4, 19);
  place(state, 'Bramm', 8, 1, 24);
  place(state, 'Captain Sable', 10, 5, 30);
  state.turn = 3;
}

export function applyDemoState(state, shot) {
  if (shot === 'cover') {
    midBattlePositions(state);
    state.log = [
      'Turn 3 — your move. The company is over the bridge!',
      'Wren holds the high hill; her arrows reach range 3.',
      'Serin faces Ghor at the bridge mouth.',
    ];
    state.message = 'Serin is selected: blue tiles move, the red tile is Ghor in sword range.';
    // Select Serin and open the forecast on Ghor: ranges + numbers + HUD.
    return { select: 'Serin', forecastTarget: 'Ghor', cursor: { x: 5, y: 3 } };
  }
  if (shot === 'forecast') {
    midBattlePositions(state);
    place(state, 'Ilya', 4, 4, 15);
    place(state, 'Serin', 3, 2, 21);
    place(state, 'Vess', 6, 3, 14);
    place(state, 'Tova', 2, 6, 18);
    state.log = [
      'Ilya steps up beside the bridge fight.',
      'Ghor and Vess stand shoulder to shoulder — perfect for Emberburst.',
    ];
    state.message = 'Forecast first: damage, hit chance, counter, and the splash — then commit.';
    return { select: 'Ilya', forecastTarget: 'Ghor', cursor: { x: 5, y: 3 } };
  }
  if (shot === 'enemy') {
    midBattlePositions(state);
    place(state, 'Serin', 4, 3, 16);
    place(state, 'Tova', 4, 6, 13);
    state.phase = 'enemy';
    state.bannerText = 'ENEMY TURN';
    state.bannerColor = '#ff9d8a';
    state.bannerUntil = Number.MAX_SAFE_INTEGER;
    state.log = [
      'You ended your turn. The Ashen Company moves…',
      'Vess slips through the pinewood toward Tova.',
      'Ghor swings at Serin — the fort road is contested.',
    ];
    state.message = 'Enemy turn: the company hunts your fragile units and hugs cover.';
    return { select: 'Captain Sable', enemyPreview: true, cursor: { x: 10, y: 5 } };
  }
  if (shot === 'victory') {
    midBattlePositions(state);
    state.turn = 6;
    for (const enemy of state.units.filter((u) => u.side === 'enemy')) enemy.hp = 0;
    place(state, 'Serin', 7, 3, 14);
    place(state, 'Tova', 8, 5, 11);
    place(state, 'Wren', 5, 1, 19);
    place(state, 'Ilya', 6, 4, 9);
    place(state, 'Maren', 5, 3, 20);
    state.gameOver = { win: true };
    state.log = [
      'Captain Sable falls at the bridge!',
      'The Ashen Company breaks and runs for the east bank.',
    ];
    state.message = 'Victory — the ford is yours. Press R to play again.';
    return { cursor: { x: 7, y: 3 } };
  }
  return null;
}
