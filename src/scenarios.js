// Scenario generation for poker training

import { createDeck, shuffleDeck, classifyHoleCards, handToString } from './cards.js';

export const POSITIONS = ['UTG', 'UTG+1', 'MP', 'CO', 'BTN', 'SB', 'BB'];

export const STREETS = ['preflop', 'flop', 'turn', 'river'];

const VILLAIN_ACTIONS_PREFLOP = [
  { description: 'folds to you', action: 'open', foldsToYou: true },
  { description: 'raises to 2.5bb', action: 'facing_raise', raiseSize: 2.5 },
  { description: 'raises to 3bb', action: 'facing_raise', raiseSize: 3 },
  { description: 'raises to 2.5bb (one caller)', action: 'facing_raise_caller', raiseSize: 2.5 },
  { description: 'limps', action: 'facing_limp', limpCount: 1 },
];

const VILLAIN_ACTIONS_POSTFLOP = [
  { description: 'checks to you', action: 'check', betSize: 0 },
  { description: 'bets 1/3 pot', action: 'bet', betFraction: 0.33 },
  { description: 'bets 1/2 pot', action: 'bet', betFraction: 0.5 },
  { description: 'bets 2/3 pot', action: 'bet', betFraction: 0.67 },
  { description: 'bets pot', action: 'bet', betFraction: 1.0 },
  { description: 'jams all-in', action: 'allin' },
];

/**
 * Generate a random poker scenario.
 */
export function generateScenario() {
  const deck = shuffleDeck(createDeck());

  // Deal hole cards
  const holeCards = [deck.pop(), deck.pop()];

  // Pick position
  const position = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];

  // Pick street
  const streetWeights = [0.45, 0.30, 0.15, 0.10]; // preflop more common for training
  const streetRoll = Math.random();
  let streetIdx = 0;
  let cumulative = 0;
  for (let i = 0; i < streetWeights.length; i++) {
    cumulative += streetWeights[i];
    if (streetRoll < cumulative) { streetIdx = i; break; }
  }
  const street = STREETS[streetIdx];

  // Deal community cards
  const communityCards = [];
  const burnAndDeal = (count) => {
    for (let i = 0; i < count; i++) {
      deck.pop(); // burn
      communityCards.push(deck.pop());
    }
  };

  if (streetIdx >= 1) burnAndDeal(3); // flop
  if (streetIdx >= 2) burnAndDeal(1); // turn
  if (streetIdx >= 3) burnAndDeal(1); // river

  // Stack sizes
  const effectiveStack = pickRandom([20, 30, 40, 50, 75, 100, 150, 200]);

  // Number of players at table
  const tablePlayers = pickRandom([6, 6, 6, 9, 9]);

  // Pot size (relevant for postflop)
  let potSize;
  if (street === 'preflop') {
    potSize = 1.5; // blinds
  } else {
    // Simulate a reasonable pot for the street
    const potMultipliers = { flop: [5, 7, 10], turn: [10, 15, 20, 25], river: [15, 25, 35, 50] };
    potSize = pickRandom(potMultipliers[street]);
  }

  // Villain action
  let villainAction;
  if (street === 'preflop') {
    const availableActions = filterPreflopActions(position);
    villainAction = pickRandom(availableActions);
  } else {
    villainAction = pickRandom(VILLAIN_ACTIONS_POSTFLOP);
    if (villainAction.betFraction) {
      villainAction.betSize = Math.round(potSize * villainAction.betFraction * 10) / 10;
    }
    if (villainAction.action === 'allin') {
      villainAction.betSize = effectiveStack;
    }
  }

  // Number of villains remaining
  const villainsInHand = street === 'preflop' ? pickRandom([1, 1, 2, 2, 3]) : pickRandom([1, 1, 1, 2]);

  // Villain position(s)
  const villainPositions = getVillainPositions(position, villainsInHand, tablePlayers);

  return {
    holeCards,
    communityCards,
    position,
    street,
    effectiveStack,
    potSize,
    villainAction,
    villainsInHand,
    villainPositions,
    tablePlayers,
    handClassification: classifyHoleCards(holeCards),
  };
}

function filterPreflopActions(position) {
  // UTG can't face folds-to-you in certain positions logically, etc.
  if (position === 'UTG' || position === 'UTG+1') {
    return [
      { description: 'folds to you', action: 'open', foldsToYou: true },
    ];
  }
  if (position === 'BB') {
    return [
      { description: 'raises to 2.5bb', action: 'facing_raise', raiseSize: 2.5, raisedFrom: 'CO or BTN' },
      { description: 'raises to 3bb', action: 'facing_raise', raiseSize: 3, raisedFrom: 'EP or MP' },
      { description: 'limps (one or more limpers)', action: 'facing_limp', limpCount: pickRandom([1, 2, 3]) },
      { description: 'folds to you (SB completes)', action: 'check_option', foldsToYou: true },
    ];
  }
  if (position === 'SB') {
    return [
      { description: 'folds to you', action: 'open', foldsToYou: true },
      { description: 'raises to 2.5bb', action: 'facing_raise', raiseSize: 2.5 },
    ];
  }
  return VILLAIN_ACTIONS_PREFLOP;
}

function getVillainPositions(heroPosition, count, tablePlayers) {
  const available = POSITIONS.filter(p => p !== heroPosition).slice(0, tablePlayers - 1);
  const shuffled = [...available].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Format a scenario for display.
 */
export function formatScenario(scenario) {
  const lines = [];
  lines.push('');
  lines.push('═══════════════════════════════════════════');
  lines.push('         ♠ POKER TRAINING HAND ♥          ');
  lines.push('═══════════════════════════════════════════');
  lines.push('');
  lines.push(`  Street:      ${scenario.street.toUpperCase()}`);
  lines.push(`  Position:    ${scenario.position}`);
  lines.push(`  Table:       ${scenario.tablePlayers}-max`);
  lines.push(`  Stack:       ${scenario.effectiveStack}bb (effective)`);
  lines.push(`  Pot:         ${scenario.potSize}bb`);
  lines.push('');
  lines.push(`  Your hand:   [ ${handToString(scenario.holeCards)} ]`);

  if (scenario.communityCards.length > 0) {
    lines.push(`  Board:       [ ${handToString(scenario.communityCards)} ]`);
  }

  lines.push('');
  lines.push(`  Villains:    ${scenario.villainsInHand} (at ${scenario.villainPositions.join(', ')})`);
  lines.push(`  Action:      ${scenario.villainAction.description}`);

  if (scenario.villainAction.betSize && scenario.villainAction.betSize > 0 && scenario.street !== 'preflop') {
    lines.push(`  Bet to call: ${scenario.villainAction.betSize}bb`);
    const totalPot = scenario.potSize + scenario.villainAction.betSize;
    const odds = Math.round((scenario.villainAction.betSize / (totalPot + scenario.villainAction.betSize)) * 100);
    lines.push(`  Pot odds:    ${odds}% (need ${odds}% equity to call)`);
  }

  lines.push('');
  lines.push('───────────────────────────────────────────');
  lines.push('  What do you do? (fold / call / raise / check / all-in)');
  lines.push('  Then explain your reasoning.');
  lines.push('───────────────────────────────────────────');

  return lines.join('\n');
}
