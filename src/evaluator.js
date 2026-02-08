// Hand evaluation for Texas Hold'em
// Evaluates the best 5-card hand from any combination of cards

import { RANK_VALUES } from './cards.js';

export const HAND_RANKS = {
  HIGH_CARD: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  THREE_OF_A_KIND: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  FOUR_OF_A_KIND: 7,
  STRAIGHT_FLUSH: 8,
  ROYAL_FLUSH: 9,
};

export const HAND_NAMES = {
  [HAND_RANKS.HIGH_CARD]: 'High Card',
  [HAND_RANKS.PAIR]: 'Pair',
  [HAND_RANKS.TWO_PAIR]: 'Two Pair',
  [HAND_RANKS.THREE_OF_A_KIND]: 'Three of a Kind',
  [HAND_RANKS.STRAIGHT]: 'Straight',
  [HAND_RANKS.FLUSH]: 'Flush',
  [HAND_RANKS.FULL_HOUSE]: 'Full House',
  [HAND_RANKS.FOUR_OF_A_KIND]: 'Four of a Kind',
  [HAND_RANKS.STRAIGHT_FLUSH]: 'Straight Flush',
  [HAND_RANKS.ROYAL_FLUSH]: 'Royal Flush',
};

/**
 * Evaluate the best 5-card hand from the given cards.
 * Returns { rank, name, description, kickers }
 */
export function evaluateHand(cards) {
  if (cards.length < 5) {
    return evaluatePartialHand(cards);
  }

  const combos = getCombinations(cards, 5);
  let best = null;

  for (const combo of combos) {
    const result = evaluate5Cards(combo);
    if (!best || compareEvaluations(result, best) > 0) {
      best = result;
    }
  }

  return best;
}

/**
 * Evaluate a partial hand (fewer than 5 cards) for draw potential etc.
 */
function evaluatePartialHand(cards) {
  const values = cards.map(c => c.value).sort((a, b) => b - a);
  const groups = groupByValue(cards);
  const maxGroup = Math.max(...Object.values(groups).map(g => g.length));

  if (maxGroup >= 2) {
    if (maxGroup === 4) return { rank: HAND_RANKS.FOUR_OF_A_KIND, name: 'Four of a Kind', values };
    if (maxGroup === 3) return { rank: HAND_RANKS.THREE_OF_A_KIND, name: 'Three of a Kind', values };
    const pairs = Object.values(groups).filter(g => g.length === 2).length;
    if (pairs >= 2) return { rank: HAND_RANKS.TWO_PAIR, name: 'Two Pair', values };
    return { rank: HAND_RANKS.PAIR, name: 'Pair', values };
  }

  return { rank: HAND_RANKS.HIGH_CARD, name: 'High Card', values };
}

function evaluate5Cards(cards) {
  const values = cards.map(c => c.value).sort((a, b) => b - a);
  const suits = cards.map(c => c.suit);
  const isFlush = suits.every(s => s === suits[0]);
  const isStraight = checkStraight(values);
  const groups = groupByValue(cards);

  // Straight flush / Royal flush
  if (isFlush && isStraight) {
    if (values[0] === 14 && values[1] === 13) {
      return { rank: HAND_RANKS.ROYAL_FLUSH, name: 'Royal Flush', values };
    }
    return { rank: HAND_RANKS.STRAIGHT_FLUSH, name: 'Straight Flush', values: straightValues(values) };
  }

  const groupSizes = Object.values(groups).map(g => g.length).sort((a, b) => b - a);

  // Four of a kind
  if (groupSizes[0] === 4) {
    const quadVal = Number(Object.keys(groups).find(k => groups[k].length === 4));
    const kicker = values.find(v => v !== quadVal);
    return { rank: HAND_RANKS.FOUR_OF_A_KIND, name: 'Four of a Kind', values: [quadVal, kicker] };
  }

  // Full house
  if (groupSizes[0] === 3 && groupSizes[1] === 2) {
    const tripVal = Number(Object.keys(groups).find(k => groups[k].length === 3));
    const pairVal = Number(Object.keys(groups).find(k => groups[k].length === 2));
    return { rank: HAND_RANKS.FULL_HOUSE, name: 'Full House', values: [tripVal, pairVal] };
  }

  // Flush
  if (isFlush) {
    return { rank: HAND_RANKS.FLUSH, name: 'Flush', values };
  }

  // Straight
  if (isStraight) {
    return { rank: HAND_RANKS.STRAIGHT, name: 'Straight', values: straightValues(values) };
  }

  // Three of a kind
  if (groupSizes[0] === 3) {
    const tripVal = Number(Object.keys(groups).find(k => groups[k].length === 3));
    const kickers = values.filter(v => v !== tripVal);
    return { rank: HAND_RANKS.THREE_OF_A_KIND, name: 'Three of a Kind', values: [tripVal, ...kickers] };
  }

  // Two pair
  if (groupSizes[0] === 2 && groupSizes[1] === 2) {
    const pairVals = Object.keys(groups).filter(k => groups[k].length === 2).map(Number).sort((a, b) => b - a);
    const kicker = values.find(v => !pairVals.includes(v));
    return { rank: HAND_RANKS.TWO_PAIR, name: 'Two Pair', values: [...pairVals, kicker] };
  }

  // Pair
  if (groupSizes[0] === 2) {
    const pairVal = Number(Object.keys(groups).find(k => groups[k].length === 2));
    const kickers = values.filter(v => v !== pairVal);
    return { rank: HAND_RANKS.PAIR, name: 'Pair', values: [pairVal, ...kickers] };
  }

  // High card
  return { rank: HAND_RANKS.HIGH_CARD, name: 'High Card', values };
}

function checkStraight(sortedValues) {
  // Normal straight
  for (let i = 0; i < sortedValues.length - 1; i++) {
    if (sortedValues[i] - sortedValues[i + 1] !== 1) {
      // Check for A-2-3-4-5 (wheel)
      if (i === 0 && sortedValues[0] === 14) {
        const lowValues = [sortedValues[1], sortedValues[2], sortedValues[3], sortedValues[4]];
        if (lowValues[0] === 5 && lowValues[1] === 4 && lowValues[2] === 3 && lowValues[3] === 2) {
          return true;
        }
      }
      return false;
    }
  }
  return true;
}

function straightValues(sortedValues) {
  // For A-2-3-4-5, ace plays low
  if (sortedValues[0] === 14 && sortedValues[1] === 5) {
    return [5, 4, 3, 2, 1];
  }
  return sortedValues;
}

function groupByValue(cards) {
  const groups = {};
  for (const card of cards) {
    if (!groups[card.value]) groups[card.value] = [];
    groups[card.value].push(card);
  }
  return groups;
}

function compareEvaluations(a, b) {
  if (a.rank !== b.rank) return a.rank - b.rank;
  for (let i = 0; i < Math.min(a.values.length, b.values.length); i++) {
    if (a.values[i] !== b.values[i]) return a.values[i] - b.values[i];
  }
  return 0;
}

function getCombinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length === 0) return [];
  const [first, ...rest] = arr;
  const withFirst = getCombinations(rest, k - 1).map(c => [first, ...c]);
  const withoutFirst = getCombinations(rest, k);
  return [...withFirst, ...withoutFirst];
}

/**
 * Analyze draws on the board.
 */
export function analyzeDraws(holeCards, communityCards) {
  const allCards = [...holeCards, ...communityCards];
  const draws = [];

  // Flush draw check
  const suitCounts = {};
  for (const card of allCards) {
    suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  }
  for (const [suit, count] of Object.entries(suitCounts)) {
    const holeSuited = holeCards.filter(c => c.suit === suit).length;
    if (count === 4 && holeSuited >= 1) {
      draws.push('flush draw');
    }
  }

  // Straight draw check
  const uniqueValues = [...new Set(allCards.map(c => c.value))].sort((a, b) => a - b);
  // Add low ace for wheel draws
  if (uniqueValues.includes(14)) {
    uniqueValues.unshift(1);
  }

  // Open-ended straight draw (4 consecutive, need either end)
  for (let i = 0; i <= uniqueValues.length - 4; i++) {
    const window = uniqueValues.slice(i, i + 4);
    if (window[3] - window[0] === 3 && window.every((v, j) => j === 0 || v === window[j - 1] + 1)) {
      // Check that at least one hole card contributes
      const holeVals = holeCards.map(c => c.value);
      if (holeVals.includes(14)) holeVals.push(1);
      if (window.some(v => holeVals.includes(v))) {
        // Check it's not already a straight
        const straightComplete = uniqueValues.length >= 5;
        if (!straightComplete || !checkStraightInValues(uniqueValues)) {
          draws.push('straight draw');
        }
        break;
      }
    }
  }

  // Gutshot (gap in the middle)
  for (let i = 0; i <= uniqueValues.length - 4; i++) {
    const window = uniqueValues.slice(i, i + 4);
    if (window[3] - window[0] === 4) {
      const gaps = [];
      for (let v = window[0]; v <= window[3]; v++) {
        if (!uniqueValues.includes(v)) gaps.push(v);
      }
      if (gaps.length === 1) {
        const holeVals = holeCards.map(c => c.value);
        if (window.some(v => holeVals.includes(v)) && !draws.includes('straight draw')) {
          draws.push('gutshot');
          break;
        }
      }
    }
  }

  // Overcards
  if (communityCards.length >= 3) {
    const boardMax = Math.max(...communityCards.map(c => c.value));
    const overcards = holeCards.filter(c => c.value > boardMax);
    if (overcards.length === 2) {
      draws.push('two overcards');
    } else if (overcards.length === 1) {
      draws.push('one overcard');
    }
  }

  return draws;
}

function checkStraightInValues(sortedValues) {
  for (let i = 0; i <= sortedValues.length - 5; i++) {
    let consecutive = true;
    for (let j = 0; j < 4; j++) {
      if (sortedValues[i + j + 1] - sortedValues[i + j] !== 1) {
        consecutive = false;
        break;
      }
    }
    if (consecutive) return true;
  }
  return false;
}

/**
 * Categorize hand strength relative to the board.
 */
export function categorizeHandStrength(holeCards, communityCards) {
  if (communityCards.length === 0) return 'preflop';

  const allCards = [...holeCards, ...communityCards];
  const hand = evaluateHand(allCards);
  const boardOnly = communityCards.length >= 5 ? evaluateHand(communityCards) : null;

  // Check if hole cards improve the board
  const holeValues = holeCards.map(c => c.value);
  const boardValues = communityCards.map(c => c.value);

  if (hand.rank >= HAND_RANKS.STRAIGHT_FLUSH) return 'nuts';
  if (hand.rank === HAND_RANKS.FOUR_OF_A_KIND) return 'nuts';
  if (hand.rank === HAND_RANKS.FULL_HOUSE) return 'very strong';
  if (hand.rank === HAND_RANKS.FLUSH) return 'strong';
  if (hand.rank === HAND_RANKS.STRAIGHT) return 'strong';
  if (hand.rank === HAND_RANKS.THREE_OF_A_KIND) {
    // Set (pocket pair + board card) vs trips (one hole card + two board cards)
    if (holeCards[0].rank === holeCards[1].rank) return 'strong'; // set
    return 'medium-strong'; // trips
  }
  if (hand.rank === HAND_RANKS.TWO_PAIR) {
    // Check if both pairs use hole cards
    const holePairs = holeValues.filter(v => boardValues.includes(v));
    if (holePairs.length >= 2) return 'medium-strong';
    return 'medium';
  }
  if (hand.rank === HAND_RANKS.PAIR) {
    // Top pair, middle pair, bottom pair, or overpair
    if (holeCards[0].rank === holeCards[1].rank) {
      if (holeCards[0].value > Math.max(...boardValues)) return 'medium-strong'; // overpair
      return 'medium';
    }
    const pairedValue = holeValues.find(v => boardValues.includes(v));
    const boardSorted = [...boardValues].sort((a, b) => b - a);
    if (pairedValue === boardSorted[0]) return 'medium'; // top pair
    if (pairedValue === boardSorted[1]) return 'weak'; // middle pair
    return 'weak'; // bottom pair
  }

  // Check for draws
  const draws = analyzeDraws(holeCards, communityCards);
  if (draws.includes('flush draw') || draws.includes('straight draw')) return 'draw';
  if (draws.includes('gutshot')) return 'weak-draw';

  return 'weak';
}
