import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createCard } from './cards.js';
import { evaluateHand, categorizeHandStrength, analyzeDraws, HAND_RANKS } from './evaluator.js';

describe('evaluator', () => {
  it('detects a royal flush', () => {
    const cards = [
      createCard('A', '♠'), createCard('K', '♠'), createCard('Q', '♠'),
      createCard('J', '♠'), createCard('T', '♠'), createCard('3', '♥'),
      createCard('7', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.ROYAL_FLUSH);
  });

  it('detects a straight flush', () => {
    const cards = [
      createCard('9', '♥'), createCard('8', '♥'), createCard('7', '♥'),
      createCard('6', '♥'), createCard('5', '♥'), createCard('2', '♠'),
      createCard('3', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.STRAIGHT_FLUSH);
  });

  it('detects four of a kind', () => {
    const cards = [
      createCard('Q', '♠'), createCard('Q', '♥'), createCard('Q', '♦'),
      createCard('Q', '♣'), createCard('A', '♠'), createCard('3', '♥'),
      createCard('7', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.FOUR_OF_A_KIND);
  });

  it('detects a full house', () => {
    const cards = [
      createCard('K', '♠'), createCard('K', '♥'), createCard('K', '♦'),
      createCard('J', '♣'), createCard('J', '♠'), createCard('3', '♥'),
      createCard('7', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.FULL_HOUSE);
  });

  it('detects a flush', () => {
    const cards = [
      createCard('A', '♠'), createCard('J', '♠'), createCard('8', '♠'),
      createCard('5', '♠'), createCard('3', '♠'), createCard('K', '♥'),
      createCard('7', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.FLUSH);
  });

  it('detects a straight', () => {
    const cards = [
      createCard('T', '♠'), createCard('9', '♥'), createCard('8', '♦'),
      createCard('7', '♣'), createCard('6', '♠'), createCard('2', '♥'),
      createCard('3', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.STRAIGHT);
  });

  it('detects a wheel straight (A-2-3-4-5)', () => {
    const cards = [
      createCard('A', '♠'), createCard('2', '♥'), createCard('3', '♦'),
      createCard('4', '♣'), createCard('5', '♠'), createCard('K', '♥'),
      createCard('9', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.STRAIGHT);
  });

  it('detects three of a kind', () => {
    const cards = [
      createCard('J', '♠'), createCard('J', '♥'), createCard('J', '♦'),
      createCard('A', '♣'), createCard('8', '♠'), createCard('3', '♥'),
      createCard('2', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.THREE_OF_A_KIND);
  });

  it('detects two pair', () => {
    const cards = [
      createCard('A', '♠'), createCard('A', '♥'), createCard('K', '♦'),
      createCard('K', '♣'), createCard('8', '♠'), createCard('3', '♥'),
      createCard('2', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.TWO_PAIR);
  });

  it('detects a pair', () => {
    const cards = [
      createCard('A', '♠'), createCard('A', '♥'), createCard('K', '♦'),
      createCard('Q', '♣'), createCard('8', '♠'), createCard('3', '♥'),
      createCard('2', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.PAIR);
  });

  it('detects high card', () => {
    const cards = [
      createCard('A', '♠'), createCard('K', '♥'), createCard('J', '♦'),
      createCard('8', '♣'), createCard('6', '♠'), createCard('3', '♥'),
      createCard('2', '♦'),
    ];
    const result = evaluateHand(cards);
    assert.strictEqual(result.rank, HAND_RANKS.HIGH_CARD);
  });
});

describe('categorizeHandStrength', () => {
  it('categorizes preflop correctly', () => {
    const hole = [createCard('A', '♠'), createCard('K', '♥')];
    assert.strictEqual(categorizeHandStrength(hole, []), 'preflop');
  });

  it('categorizes an overpair as medium-strong', () => {
    const hole = [createCard('K', '♠'), createCard('K', '♥')];
    const board = [createCard('J', '♦'), createCard('8', '♣'), createCard('3', '♠')];
    const result = categorizeHandStrength(hole, board);
    assert.strictEqual(result, 'medium-strong');
  });

  it('categorizes top pair as medium', () => {
    const hole = [createCard('A', '♠'), createCard('9', '♥')];
    const board = [createCard('A', '♦'), createCard('8', '♣'), createCard('3', '♠')];
    const result = categorizeHandStrength(hole, board);
    assert.strictEqual(result, 'medium');
  });
});

describe('analyzeDraws', () => {
  it('detects a flush draw', () => {
    const hole = [createCard('A', '♠'), createCard('K', '♠')];
    const board = [createCard('J', '♠'), createCard('8', '♠'), createCard('3', '♥')];
    const draws = analyzeDraws(hole, board);
    assert.ok(draws.includes('flush draw'));
  });

  it('detects two overcards', () => {
    const hole = [createCard('A', '♠'), createCard('K', '♥')];
    const board = [createCard('J', '♦'), createCard('8', '♣'), createCard('3', '♠')];
    const draws = analyzeDraws(hole, board);
    assert.ok(draws.includes('two overcards'));
  });
});
