import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  createCard, cardToString, handToString, createDeck, shuffleDeck,
  classifyHoleCards, isPocketPair, isSuited, highCardValue,
} from './cards.js';

describe('cards', () => {
  it('creates a card correctly', () => {
    const card = createCard('A', '♠');
    assert.strictEqual(card.rank, 'A');
    assert.strictEqual(card.suit, '♠');
    assert.strictEqual(card.value, 14);
  });

  it('converts card to string', () => {
    const card = createCard('K', '♥');
    assert.strictEqual(cardToString(card), 'K♥');
  });

  it('converts hand to string', () => {
    const hand = [createCard('A', '♠'), createCard('K', '♠')];
    assert.strictEqual(handToString(hand), 'A♠ K♠');
  });

  it('creates a full 52-card deck', () => {
    const deck = createDeck();
    assert.strictEqual(deck.length, 52);
    // All unique
    const strings = deck.map(c => cardToString(c));
    assert.strictEqual(new Set(strings).size, 52);
  });

  it('shuffles the deck', () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);
    assert.strictEqual(shuffled.length, 52);
    // Original deck unchanged
    assert.strictEqual(deck[0].rank, '2');
    // Shuffled should differ (astronomically unlikely to be same)
    const same = shuffled.every((c, i) => c.rank === deck[i].rank && c.suit === deck[i].suit);
    assert.strictEqual(same, false);
  });

  it('classifies pocket pairs', () => {
    const aa = [createCard('A', '♠'), createCard('A', '♥')];
    assert.strictEqual(classifyHoleCards(aa), 'AA');
    assert.strictEqual(isPocketPair(aa), true);
  });

  it('classifies suited hands', () => {
    const aks = [createCard('A', '♠'), createCard('K', '♠')];
    assert.strictEqual(classifyHoleCards(aks), 'AKs');
    assert.strictEqual(isSuited(aks), true);
  });

  it('classifies offsuit hands', () => {
    const ako = [createCard('A', '♠'), createCard('K', '♥')];
    assert.strictEqual(classifyHoleCards(ako), 'AKo');
    assert.strictEqual(isSuited(ako), false);
  });

  it('puts high card first in classification', () => {
    const hand = [createCard('T', '♠'), createCard('A', '♥')];
    assert.strictEqual(classifyHoleCards(hand), 'ATo');
  });

  it('gets high card value', () => {
    const hand = [createCard('7', '♠'), createCard('Q', '♥')];
    assert.strictEqual(highCardValue(hand), 12);
  });
});
