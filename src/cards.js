// Card and deck utilities for Texas Hold'em

export const SUITS = ['♠', '♥', '♦', '♣'];
export const SUIT_NAMES = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' };
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const RANK_VALUES = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export function createCard(rank, suit) {
  return { rank, suit, value: RANK_VALUES[rank] };
}

export function cardToString(card) {
  return `${card.rank}${card.suit}`;
}

export function handToString(cards) {
  return cards.map(cardToString).join(' ');
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(rank, suit));
    }
  }
  return deck;
}

export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Classify a two-card hand for range lookups.
 * Returns e.g. "AKs", "AKo", "AA"
 */
export function classifyHoleCards(cards) {
  const [c1, c2] = cards;
  const high = c1.value >= c2.value ? c1 : c2;
  const low = c1.value >= c2.value ? c2 : c1;

  if (high.rank === low.rank) {
    return `${high.rank}${low.rank}`;
  }

  const suited = high.suit === low.suit ? 's' : 'o';
  return `${high.rank}${low.rank}${suited}`;
}

/**
 * Check if hole cards are a pocket pair.
 */
export function isPocketPair(cards) {
  return cards[0].rank === cards[1].rank;
}

/**
 * Check if hole cards are suited.
 */
export function isSuited(cards) {
  return cards[0].suit === cards[1].suit;
}

/**
 * Get the higher card value from hole cards.
 */
export function highCardValue(cards) {
  return Math.max(cards[0].value, cards[1].value);
}
