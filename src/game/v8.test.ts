import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSandboxCountryToState,
  advanceDay,
  advanceDays,
  createNewGame,
  customizePlayerNationLive,
  executeBlackOp,
  executeTurn,
  getUnionInviteChancePct,
  getWarAllTargetLabel,
  inviteToUnion,
  launchCosmicMegaBomb,
  launchOrbitalMeteorStrike,
  massBuildCountry,
  moveMainCapital,
  proposeDiplomacy,
  rallyAllArmiesToProvince,
  requestRomanianConvoy,
  secedeFromUnion,
  tradeMarketResource,
  upgradeEverythingCountry,
  withdrawFromNpt,
} from './engine';
import { areCountriesBorderingOrAdjacent, generateAiOrdersAndActions } from './ai';
import { computeCountrySummaries, resolveProvinceBattle } from './combat';
import { createUniqueId } from './id';
import { getLeaderForCountry } from '../data/leadersAndDemographics';
import { SCENARIO_TEXT } from '../i18n/translations';

test('V8 Border & Proximity Rule: AI skips distant non-neighbor war unless hyper or global war', () => {
  const state = createNewGame('2026', '616', 'normal', 'en', 'player', undefined, {
    peacefulStartEnabled: false,
    aiAggressiveness: 'normal',
  });
  // Brazil (076) and Poland (616) do not share land or sea adjacency
  assert.equal(areCountriesBorderingOrAdjacent(state, '076', '616'), false);
  // Poland (616) and Germany (276) share a land border
  assert.equal(areCountriesBorderingOrAdjacent(state, '276', '616'), true);

  // Check AI does not declare distant war from Brazil to Poland in normal mode
  const bra = state.countries['076'];
  assert.ok(bra);
  bra.treasury = 500;
  bra.stability = 90;
  const aiRes = generateAiOrdersAndActions({ ...state, turn: 10 }, 'en');
  assert.equal(state.countries['076'].atWarWith.includes('616'), false);
  assert.ok(Array.isArray(aiRes.orders));
});

test('V8 Strict Alliance Peace Lock: NATO/Allies cannot declare war without breaking alliance + 3-mo truce', () => {
  let state = createNewGame('2026', '616', 'normal', 'en');
  assert.ok(state.countries['616'].allies.includes('276')); // Poland & Germany share NATO bloc
  const blocked = proposeDiplomacy(state, '276', 'war', 'en');
  assert.ok(blocked.error, 'Allied Peace Lock must block attacking an ally');

  const broken = proposeDiplomacy(state, '276', 'break_alliance', 'en');
  assert.equal(broken.error, undefined);
  state = broken.state;
  assert.equal(state.countries['616'].allies.includes('276'), false);
  assert.equal(state.countries['616'].truceWith['276'], 3);

  const truceBlocked = proposeDiplomacy(state, '276', 'war', 'en');
  assert.ok(truceBlocked.error, '3-mo post-alliance truce must still block immediate war');
});

test('V8 60-month Non-Aggression Pact & cancel_nap 2-mo cooldown', () => {
  let state = createNewGame('2026', '616', 'normal', 'en');
  const napRes = proposeDiplomacy(state, '112', 'nap', 'en');
  assert.equal(napRes.error, undefined);
  state = napRes.state;
  assert.equal(state.countries['616'].nonAggressionWith['112'], 60);

  const cancelRes = proposeDiplomacy(state, '112', 'cancel_nap', 'en');
  assert.equal(cancelRes.error, undefined);
  state = cancelRes.state;
  assert.equal(state.countries['616'].nonAggressionWith['112'], undefined);
  assert.equal(state.countries['616'].truceWith['112'], 2);
});

test('V8 NPT Nuclear Non-Proliferation lock and withdrawFromNpt unlock', () => {
  let state = createNewGame('2026', '616', 'normal', 'en');
  assert.equal(state.countries['616'].nptSignatory, true);
  assert.equal(state.countries['616'].nptWithdrawn, false);
  const wRes = withdrawFromNpt(state, 'en');
  assert.equal(wRes.error, undefined);
  state = wRes.state;
  assert.equal(state.countries['616'].nptWithdrawn, true);
  assert.ok(state.chronicle.some((c) => c.type === 'nuclear'));
});

test('V8 Quiet Corner Alerts default ON routes turn-3 events to non-blocking corner toasts', () => {
  let state = createNewGame('2026', '616', 'normal', 'pl', 'player');
  assert.equal(state.quietCornerAlerts, true);
  state = executeTurn(state, 'pl'); // turn 2
  state = executeTurn(state, 'pl'); // turn 3
  assert.equal(state.pendingEvent, null, 'Quiet Corner Alerts must prevent center popup');
  assert.ok(state.notifications.length > 0, 'Quiet Corner Alerts must push corner notification');
});

test('V8 Historical 1939 Romania -> Poland Ammunition & Gold Convoy', () => {
  let state = createNewGame('1939', '616', 'normal', 'en');
  const polTreasuryBefore = state.countries['616'].treasury;
  const res = requestRomanianConvoy(state, 'en');
  assert.equal(res.error, undefined);
  state = res.state;
  assert.equal(state.romaniaConvoyUsed, true);
  assert.ok(state.countries['616'].treasury > polTreasuryBefore);
  assert.ok((state.convoyVisuals ?? []).length >= 1);
  // Cannot trigger twice
  const second = requestRomanianConvoy(state, 'en');
  assert.ok(second.error);
});

test('V8 Union Secession & Invite Probability', () => {
  let state = createNewGame('world_unions', '616', 'normal', 'en');
  const player = state.countries[state.playerCountryId];
  assert.ok(player.unionId, 'World Unions scenario must assign unionId');

  const secRes = secedeFromUnion(state, 'en');
  assert.equal(secRes.error, undefined);
  state = secRes.state;
  assert.equal(state.countries[state.playerCountryId].unionId, undefined);

  const nonMember = Object.values(state.countries).find(
    (c) => c.id !== state.playerCountryId && !c.eliminated && !state.countries[state.playerCountryId].atWarWith.includes(c.id),
  )!;
  const pct = getUnionInviteChancePct(state, nonMember.id);
  assert.ok(pct >= 5 && pct <= 95);
  state.countries[state.playerCountryId].relations[nonMember.id] = 90;
  const invRes = inviteToUnion(state, nonMember.id, 'en');
  assert.equal(invRes.accepted, true);
});

test('V8 Orbital Meteor Strike & Cosmic Mega-Bomb + Upgrade Everything + Trade Log', () => {
  let state = createNewGame('2026', '616', 'normal', 'en');
  state.countries['616'].treasury = 5000;
  state.countries['616'].unlockedTechs.push('log_orbital_shields', 'log_lunar_mars');

  const meteor = launchOrbitalMeteorStrike(state, '643', 'en');
  assert.equal(meteor.error, undefined);
  state = meteor.state;
  assert.ok((state.orbitalExplosions ?? []).some((e) => e.kind === 'meteor'));

  const mega = launchCosmicMegaBomb(state, '643', 'en');
  assert.equal(mega.error, undefined);
  state = mega.state;
  assert.ok((state.orbitalExplosions ?? []).some((e) => e.kind === 'mega_bomb'));

  const upg = upgradeEverythingCountry(state, 'en');
  assert.equal(upg.error, undefined);
  assert.ok(upg.upgradedCount >= 1);
  state = upg.state;

  const trade = tradeMarketResource(state, 'steel', 'buy', 5);
  assert.equal(trade.error, undefined);
  assert.ok((trade.state.tradeLog ?? []).length >= 1);
});

test('V8 Scenarios (world_unions, battle_of_continents, planetary_worlds) & Poland 312,696 km2 Scale', () => {
  const std = createNewGame('2026', '616', 'normal', 'en');
  const polArea = computeCountrySummaries(std)['616']?.areaKm2 ?? 0;
  assert.equal(polArea, 312696, 'Poland area must be calibrated to exact 312,696 km²');

  const unions = createNewGame('world_unions', '616', 'normal', 'en');
  assert.ok(Object.values(unions.countries).filter((c) => !c.eliminated).length >= 5);

  const continents = createNewGame('battle_of_continents', '616', 'normal', 'en', 'player', undefined, {
    continentModelId: '5_geo',
  });
  assert.ok(Object.values(continents.countries).filter((c) => !c.eliminated).length >= 5);

  const worlds = createNewGame('planetary_worlds', '616', 'normal', 'en');
  assert.ok(worlds.countries['643'] && !worlds.countries['643'].eliminated, 'Mars Federation must be populated');

  const scaleLarge = createNewGame('2026', '616', 'normal', 'en', 'player', undefined, {
    provinceScaleMode: 'large',
  });
  assert.ok(scaleLarge.provinces['616_p0'].economy > std.provinces['616_p0'].economy * 1.2);
});

test('V7 Move Main Capital, Rally All Armies, Mass Build, Live Customizer & Sandbox Country', () => {
  let state = createNewGame('2026', '616', 'normal', 'en');
  state.countries['616'].treasury = 1000;
  const nonCap = Object.values(state.provinces).find((p) => p.ownerId === '616' && !p.isCapital)!;
  const moveRes = moveMainCapital(state, nonCap.id, 'en');
  assert.equal(moveRes.error, undefined);
  state = moveRes.state;
  assert.equal(state.provinces[nonCap.id].isCapital, true);

  const rallyRes = rallyAllArmiesToProvince(state, nonCap.id, 'en');
  assert.equal(rallyRes.error, undefined);
  assert.ok(rallyRes.ordersCreated >= 1);
  state = rallyRes.state;

  const mbRes = massBuildCountry(state, 'farm', 'en');
  assert.equal(mbRes.error, undefined);
  assert.ok(mbRes.builtCount >= 1);
  state = mbRes.state;

  const custRes = customizePlayerNationLive(
    state,
    { displayName: 'Apex Federation', customPresidentName: 'Jan Kowalski' },
    'en',
  );
  assert.equal(custRes.error, undefined);
  state = custRes.state;
  assert.equal(state.countries['616'].displayName, 'Apex Federation');
  assert.equal(state.countries['616'].customPresidentName, 'Jan Kowalski');

  const sbxRes = addSandboxCountryToState(
    state,
    {
      name: 'Atlantis',
      capitalName: 'Poseidonia',
      colorHex: '#06B6D4',
      flag: state.countries['616'].flag,
      lon: -30,
      lat: 35,
      areaKm2: 120000,
    },
    'en',
  );
  assert.equal(sbxRes.error, undefined);
  assert.ok(sbxRes.state.provinces[sbxRes.provinceId].sandboxPolygon);
  // advanceDay should stay clean
  const nextDay = advanceDay(sbxRes.state, 'en');
  assert.equal(nextDay.totalDays, sbxRes.state.totalDays + 1);
});

test('V8.1 createUniqueId produces strictly unique React keys within the same millisecond', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 150; i += 1) {
    seen.add(createUniqueId('notif_graf_ai'));
  }
  assert.equal(seen.size, 150);
});

test('V8.1 2026 NATO whitelist, Ural-split Russia (60°E West/East provinces), and Royal Polish Union', () => {
  const s2026 = createNewGame('2026', '616', 'normal', 'en');
  assert.ok(s2026.countries['616'].allies.includes('840'));
  assert.equal(s2026.countries['616'].allies.includes('643'), false);
  assert.equal(s2026.countries['616'].allies.includes('804'), false);
  assert.ok(s2026.countries['643'] && !s2026.countries['643'].eliminated);
  assert.ok(s2026.provinces['643_p0'] && s2026.provinces['643_p4']);
  assert.ok(s2026.provinces['643_p0'].centroid[0] < s2026.provinces['643_p4'].centroid[0]);
  const russiaArea = computeCountrySummaries(s2026)['643']?.areaKm2 ?? 0;
  assert.ok(russiaArea > 10_000_000, 'Russia total area should remain >10M km²');

  const continents = createNewGame('battle_of_continents', '616', 'normal', 'en', 'player', undefined, {
    continentModelId: '7_continents',
  });
  assert.equal(continents.provinces['643_p0'].ownerId, '616'); // West of Urals -> Europe
  assert.equal(continents.provinces['643_p4'].ownerId, '156'); // East of Urals -> Asia

  assert.equal(SCENARIO_TEXT.en.ussr_vs_polish_union.title.includes('Royal Polish Union'), true);
  assert.equal(SCENARIO_TEXT.pl.ussr_vs_polish_union.title.includes('Królewski Związek Polski'), true);
});

test('V8.1 Planetary Worlds uses sci-fi leaders, mutual orbital corridors, Cosmic Mega-Bomb 100% annexation, and dynamic War-All label', () => {
  const pw = createNewGame('planetary_worlds', '616', 'normal', 'en');
  const marsLeader = getLeaderForCountry('643', 'Mars Federation', pw.countries['643'].leaderId, 'planetary_worlds');
  assert.equal(marsLeader.fullName.includes('Putin'), false);
  assert.ok(marsLeader.fullName.length > 3);

  const earthCap = Object.values(pw.provinces).find((p) => p.ownerId === '616' && p.isCapital)!;
  const marsCap = Object.values(pw.provinces).find((p) => p.ownerId === '643' && p.isCapital)!;
  assert.ok(earthCap.seaNeighbors.includes(marsCap.id), 'Planetary capitals must have interplanetary transit links');

  assert.equal(getWarAllTargetLabel('planetary_worlds', 'en'), 'ALL Planets');

  pw.countries['616'].treasury = 5000;
  pw.countries['616'].unlockedTechs.push('log_orbital_shields', 'log_lunar_mars');
  const mega = launchCosmicMegaBomb(pw, '643', 'en');
  assert.equal(mega.error, undefined);
  assert.equal(mega.state.countries['643'].eliminated, true);
  const remainingMarsProvs = Object.values(mega.state.provinces).filter((p) => p.ownerId === '643').length;
  assert.equal(remainingMarsProvs, 0, 'Cosmic Mega-Bomb must annex 100% of target country provinces');
  assert.ok((mega.state.breakingNews ?? []).some((item) => item.category === 'space' || item.category === 'nuclear'));
});

test('V8.1 Coup Black Op, World Conquest guaranteed offense+defense win, and batched advanceDays', () => {
  const s = createNewGame('2026', '616', 'world_conquest', 'en');
  s.countries['616'].treasury = 500;
  s.countries['616'].diplomacyPoints = 5;

  const coup = executeBlackOp(s, '112', 'coup', 'en');
  assert.equal(coup.error, undefined);
  assert.equal(coup.state.countries['112'].leaderId, 'coup_regime');
  assert.ok((coup.state.breakingNews ?? []).some((b) => b.category === 'coup'));

  const targetProv = Object.values(s.provinces).find((p) => p.ownerId === '643')!;
  const offWin = resolveProvinceBattle({
    attackerId: '616',
    attackerUnits: { infantry: 500 },
    attackerMilTech: 0,
    attackerLogTech: 0,
    scenarioId: '2026',
    difficulty: 'world_conquest',
    playerCountryId: '616',
    isSpectator: false,
    defenderProvince: targetProv,
    defenderMilTech: 3,
    battleId: 'test_wc_off',
  });
  assert.equal(offWin.captured, true);

  const playerProv = Object.values(s.provinces).find((p) => p.ownerId === '616')!;
  const defWin = resolveProvinceBattle({
    attackerId: '643',
    attackerUnits: { heavy_tanks: 999999 },
    attackerMilTech: 5,
    attackerLogTech: 5,
    scenarioId: '2026',
    difficulty: 'world_conquest',
    playerCountryId: '616',
    isSpectator: false,
    defenderProvince: playerProv,
    defenderMilTech: 0,
    battleId: 'test_wc_def',
  });
  assert.equal(defWin.captured, false);

  const stepped = advanceDays(s, 3, 'en');
  assert.equal(stepped.totalDays, s.totalDays + 3);
});
