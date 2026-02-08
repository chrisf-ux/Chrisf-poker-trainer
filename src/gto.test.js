import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createCard } from './cards.js';
import { getGTODecision, critiqueUserDecision } from './gto.js';

describe('GTO preflop decisions', () => {
  it('raises AA from UTG', () => {
    const scenario = {
      holeCards: [createCard('A', '♠'), createCard('A', '♥')],
      communityCards: [],
      position: 'UTG',
      street: 'preflop',
      effectiveStack: 100,
      potSize: 1.5,
      villainAction: { description: 'folds to you', action: 'open', foldsToYou: true },
      villainsInHand: 1,
      villainPositions: ['BB'],
      tablePlayers: 6,
      handClassification: 'AA',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'raise');
    assert.ok(decision.reasoning.includes('premium'));
  });

  it('folds 72o from UTG', () => {
    const scenario = {
      holeCards: [createCard('7', '♠'), createCard('2', '♥')],
      communityCards: [],
      position: 'UTG',
      street: 'preflop',
      effectiveStack: 100,
      potSize: 1.5,
      villainAction: { description: 'folds to you', action: 'open', foldsToYou: true },
      villainsInHand: 1,
      villainPositions: ['BB'],
      tablePlayers: 6,
      handClassification: '72o',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'fold');
  });

  it('3-bets AKo facing a raise', () => {
    const scenario = {
      holeCards: [createCard('A', '♠'), createCard('K', '♥')],
      communityCards: [],
      position: 'BTN',
      street: 'preflop',
      effectiveStack: 100,
      potSize: 1.5,
      villainAction: { description: 'raises to 2.5bb', action: 'facing_raise', raiseSize: 2.5 },
      villainsInHand: 1,
      villainPositions: ['CO'],
      tablePlayers: 6,
      handClassification: 'AKo',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'raise');
  });

  it('opens wide from BTN', () => {
    const scenario = {
      holeCards: [createCard('T', '♠'), createCard('8', '♠')],
      communityCards: [],
      position: 'BTN',
      street: 'preflop',
      effectiveStack: 100,
      potSize: 1.5,
      villainAction: { description: 'folds to you', action: 'open', foldsToYou: true },
      villainsInHand: 1,
      villainPositions: ['BB'],
      tablePlayers: 6,
      handClassification: 'T8s',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'raise');
  });
});

describe('GTO postflop decisions', () => {
  it('raises for value with a strong hand when checked to', () => {
    const scenario = {
      holeCards: [createCard('A', '♠'), createCard('A', '♥')],
      communityCards: [createCard('A', '♦'), createCard('8', '♣'), createCard('3', '♠')],
      position: 'BTN',
      street: 'flop',
      effectiveStack: 100,
      potSize: 10,
      villainAction: { description: 'checks to you', action: 'check', betSize: 0 },
      villainsInHand: 1,
      villainPositions: ['BB'],
      tablePlayers: 6,
      handClassification: 'AA',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'raise'); // This is a "bet" conceptually
    assert.ok(decision.isBet);
  });

  it('folds a weak hand facing a pot-sized bet', () => {
    const scenario = {
      holeCards: [createCard('7', '♠'), createCard('2', '♥')],
      communityCards: [createCard('A', '♦'), createCard('K', '♣'), createCard('Q', '♠')],
      position: 'BB',
      street: 'flop',
      effectiveStack: 100,
      potSize: 10,
      villainAction: { description: 'bets pot', action: 'bet', betFraction: 1.0, betSize: 10 },
      villainsInHand: 1,
      villainPositions: ['BTN'],
      tablePlayers: 6,
      handClassification: '72o',
    };
    const decision = getGTODecision(scenario);
    assert.strictEqual(decision.action, 'fold');
  });
});

describe('critique system', () => {
  it('marks correct decisions', () => {
    const gtoDecision = { action: 'raise', reasoning: 'Premium hand', confidence: 'very high' };
    const scenario = { street: 'preflop' };
    const critique = critiqueUserDecision('raise', 'Strong hand', gtoDecision, scenario);
    assert.ok(critique.includes('CORRECT'));
  });

  it('marks incorrect decisions', () => {
    const gtoDecision = { action: 'raise', reasoning: 'Premium hand', confidence: 'very high' };
    const scenario = { street: 'preflop' };
    const critique = critiqueUserDecision('fold', '', gtoDecision, scenario);
    assert.ok(critique.includes('DIFFERS'));
  });
});
