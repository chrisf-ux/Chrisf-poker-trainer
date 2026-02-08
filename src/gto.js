// GTO (Game Theory Optimal) strategy engine
// Rule-based approximation of GTO play for Texas Hold'em

import { classifyHoleCards, isPocketPair, isSuited, highCardValue, RANK_VALUES } from './cards.js';
import { evaluateHand, categorizeHandStrength, analyzeDraws, HAND_RANKS, HAND_NAMES } from './evaluator.js';

// ============================================================
// PREFLOP HAND RANGES BY POSITION (approximated from GTO solvers)
// ============================================================

// Hands listed as "raise" are open-raising hands from that position.
// Format: hand classification -> action
const OPEN_RAISE_RANGES = {
  UTG: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77',
    'AKs', 'AQs', 'AJs', 'ATs', 'A5s', 'A4s',
    'KQs', 'KJs', 'KTs',
    'QJs', 'QTs',
    'JTs',
    'T9s',
    '98s',
    'AKo', 'AQo', 'AJo',
    'KQo',
  ]),
  'UTG+1': new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A5s', 'A4s', 'A3s',
    'KQs', 'KJs', 'KTs', 'K9s',
    'QJs', 'QTs', 'Q9s',
    'JTs', 'J9s',
    'T9s', 'T8s',
    '98s', '87s',
    'AKo', 'AQo', 'AJo', 'ATo',
    'KQo', 'KJo',
  ]),
  MP: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s',
    'QJs', 'QTs', 'Q9s',
    'JTs', 'J9s',
    'T9s', 'T8s',
    '98s', '87s', '76s',
    'AKo', 'AQo', 'AJo', 'ATo',
    'KQo', 'KJo', 'KTo',
    'QJo',
  ]),
  CO: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s',
    'QJs', 'QTs', 'Q9s', 'Q8s',
    'JTs', 'J9s', 'J8s',
    'T9s', 'T8s', 'T7s',
    '98s', '97s', '87s', '86s', '76s', '75s', '65s', '54s',
    'AKo', 'AQo', 'AJo', 'ATo', 'A9o',
    'KQo', 'KJo', 'KTo',
    'QJo', 'QTo',
    'JTo',
  ]),
  BTN: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s', 'K6s', 'K5s', 'K4s',
    'QJs', 'QTs', 'Q9s', 'Q8s', 'Q7s', 'Q6s',
    'JTs', 'J9s', 'J8s', 'J7s',
    'T9s', 'T8s', 'T7s',
    '98s', '97s', '96s', '87s', '86s', '76s', '75s', '65s', '64s', '54s', '53s', '43s',
    'AKo', 'AQo', 'AJo', 'ATo', 'A9o', 'A8o', 'A7o', 'A6o', 'A5o', 'A4o',
    'KQo', 'KJo', 'KTo', 'K9o',
    'QJo', 'QTo', 'Q9o',
    'JTo', 'J9o',
    'T9o', 'T8o',
    '98o', '87o',
  ]),
  SB: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s', 'K6s', 'K5s',
    'QJs', 'QTs', 'Q9s', 'Q8s', 'Q7s',
    'JTs', 'J9s', 'J8s', 'J7s',
    'T9s', 'T8s', 'T7s',
    '98s', '97s', '87s', '86s', '76s', '75s', '65s', '64s', '54s', '53s', '43s',
    'AKo', 'AQo', 'AJo', 'ATo', 'A9o', 'A8o', 'A7o', 'A5o', 'A4o',
    'KQo', 'KJo', 'KTo', 'K9o',
    'QJo', 'QTo',
    'JTo', 'J9o',
    'T9o',
    '98o',
  ]),
};

// Hands to 3-bet (re-raise) when facing a raise
const THREE_BET_RANGE = {
  value: new Set(['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo', 'AQs']),
  bluff: new Set(['A5s', 'A4s', 'A3s', 'A2s', 'K5s', '76s', '65s', '54s']),
};

// Hands to call a 3-bet with
const CALL_3BET_RANGE = new Set([
  'TT', '99', '88', '77',
  'AQs', 'AJs', 'ATs',
  'KQs', 'KJs',
  'QJs', 'JTs', 'T9s', '98s',
  'AQo',
]);

// ============================================================
// MAIN GTO DECISION FUNCTION
// ============================================================

export function getGTODecision(scenario) {
  if (scenario.street === 'preflop') {
    return getPreflopDecision(scenario);
  }
  return getPostflopDecision(scenario);
}

// ============================================================
// PREFLOP DECISIONS
// ============================================================

function getPreflopDecision(scenario) {
  const hand = scenario.handClassification;
  const position = scenario.position;
  const action = scenario.villainAction;

  // Facing an open (folds to us)
  if (action.action === 'open' || action.foldsToYou) {
    return getPreflopOpenDecision(hand, position, scenario);
  }

  // Facing a raise
  if (action.action === 'facing_raise') {
    return getFacingRaiseDecision(hand, position, scenario);
  }

  // Facing a raise with callers
  if (action.action === 'facing_raise_caller') {
    return getFacingRaiseCallerDecision(hand, position, scenario);
  }

  // Facing limpers
  if (action.action === 'facing_limp') {
    return getFacingLimpDecision(hand, position, scenario);
  }

  // BB check option
  if (action.action === 'check_option') {
    return { action: 'check', reasoning: getBBCheckReasoning(hand) };
  }

  return { action: 'fold', reasoning: 'Default fold in unrecognized situation.' };
}

function getPreflopOpenDecision(hand, position, scenario) {
  const range = OPEN_RAISE_RANGES[position];
  const reasons = [];

  if (!range) {
    return { action: 'fold', reasoning: `Unknown position ${position}.` };
  }

  if (range.has(hand)) {
    const isPremium = ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'].includes(hand);
    const isStrong = ['TT', '99', 'AQs', 'AQo', 'AJs', 'KQs'].includes(hand);

    reasons.push(`${hand} is in the ${position} opening range.`);

    if (isPremium) {
      reasons.push(`This is a premium hand — always raise for value from any position.`);
    } else if (isStrong) {
      reasons.push(`This is a strong hand with good playability from ${position}.`);
    } else if (position === 'BTN' || position === 'CO') {
      reasons.push(`From ${position}, we can open wider because we have positional advantage postflop.`);
    } else if (position === 'SB') {
      reasons.push(`From the SB we open a wide range since only BB is left to act, but we'll be out of position postflop.`);
    }

    const raiseSize = position === 'SB' ? '3bb' : '2.5bb';
    reasons.push(`Standard open raise size from ${position}: ${raiseSize}.`);

    return {
      action: 'raise',
      size: raiseSize,
      reasoning: reasons.join(' '),
      confidence: isPremium ? 'very high' : isStrong ? 'high' : 'medium',
    };
  }

  // Not in range — fold
  reasons.push(`${hand} is not in the standard ${position} opening range.`);

  if (position === 'UTG' || position === 'UTG+1') {
    reasons.push(`Early position requires a tight range because there are many players left to act who could wake up with a strong hand.`);
  } else if (position === 'MP') {
    reasons.push(`Middle position still requires a relatively tight range.`);
  }

  // Check if it's close
  const expandedRange = OPEN_RAISE_RANGES['BTN'];
  if (expandedRange && expandedRange.has(hand)) {
    reasons.push(`This hand would be playable from a later position like BTN or CO, but it's too weak to open from ${position}.`);
  }

  return {
    action: 'fold',
    reasoning: reasons.join(' '),
    confidence: 'high',
  };
}

function getFacingRaiseDecision(hand, position, scenario) {
  const reasons = [];

  // Premium 3-bet for value
  if (THREE_BET_RANGE.value.has(hand)) {
    reasons.push(`${hand} is a premium hand — we 3-bet for value.`);
    reasons.push(`Against an open raise, we want to build the pot with our strongest hands.`);
    reasons.push(`3-betting also helps define villain's range and gives us the initiative.`);

    const threeBetSize = Math.round(scenario.villainAction.raiseSize * 3 * 10) / 10;
    return {
      action: 'raise',
      size: `${threeBetSize}bb`,
      reasoning: reasons.join(' '),
      confidence: 'very high',
    };
  }

  // 3-bet bluff candidates
  if (THREE_BET_RANGE.bluff.has(hand) && (position === 'BTN' || position === 'SB' || position === 'BB')) {
    reasons.push(`${hand} works as a 3-bet bluff candidate.`);
    if (hand.startsWith('A')) {
      reasons.push(`Suited aces block villain's premium hands (AA, AK) and have good equity when called.`);
    } else {
      reasons.push(`This suited connector has good playability if called and blocks some of villain's continuing range.`);
    }
    reasons.push(`We balance our 3-bet range by including bluffs alongside our value hands.`);

    return {
      action: 'raise',
      size: `${Math.round(scenario.villainAction.raiseSize * 3 * 10) / 10}bb`,
      reasoning: reasons.join(' '),
      confidence: 'medium',
    };
  }

  // Calling range
  if (CALL_3BET_RANGE.has(hand)) {
    reasons.push(`${hand} is strong enough to call the raise but not strong enough to 3-bet for value.`);
    reasons.push(`We have good implied odds and playability postflop.`);
    if (position === 'BTN' || position === 'CO') {
      reasons.push(`Having position postflop makes calling more profitable.`);
    }

    return {
      action: 'call',
      reasoning: reasons.join(' '),
      confidence: 'high',
    };
  }

  // Small pocket pairs — set mining
  if (isPocketPair(scenario.holeCards) && highCardValue(scenario.holeCards) <= 8) {
    if (scenario.effectiveStack >= 40) {
      reasons.push(`Small pocket pairs can call to set mine when stacks are deep enough (${scenario.effectiveStack}bb).`);
      reasons.push(`We need roughly 15:1 implied odds. With ${scenario.effectiveStack}bb effective, we can potentially win enough when we hit a set.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
    } else {
      reasons.push(`${hand} doesn't have enough implied odds with only ${scenario.effectiveStack}bb effective to set mine.`);
      return { action: 'fold', reasoning: reasons.join(' '), confidence: 'medium' };
    }
  }

  // Suited connectors in position
  if (isSuited(scenario.holeCards) && (position === 'BTN' || position === 'CO')) {
    const gap = Math.abs(scenario.holeCards[0].value - scenario.holeCards[1].value);
    if (gap <= 2 && highCardValue(scenario.holeCards) >= 7 && scenario.effectiveStack >= 50) {
      reasons.push(`Suited connectors/gappers in position can call with deep stacks for implied odds.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'low' };
    }
  }

  // Default fold
  reasons.push(`${hand} is not strong enough to continue against a raise from ${position}.`);
  reasons.push(`Folding weak hands to raises is fundamental to GTO play — we save chips for better spots.`);

  return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
}

function getFacingRaiseCallerDecision(hand, position, scenario) {
  const reasons = [];

  // Tighten up with a caller already in
  if (THREE_BET_RANGE.value.has(hand)) {
    reasons.push(`With a raise and a call in front, we can still 3-bet ${hand} for value.`);
    reasons.push(`Our range should be tighter here — we squeeze for value and to isolate.`);
    return { action: 'raise', size: `${Math.round(scenario.villainAction.raiseSize * 3.5 * 10) / 10}bb`, reasoning: reasons.join(' '), confidence: 'high' };
  }

  if (CALL_3BET_RANGE.has(hand) || (isPocketPair(scenario.holeCards) && scenario.effectiveStack >= 50)) {
    reasons.push(`${hand} can call in a multiway pot with good implied odds.`);
    return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
  }

  reasons.push(`${hand} doesn't play well enough in a multiway pot to continue.`);
  return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
}

function getFacingLimpDecision(hand, position, scenario) {
  const reasons = [];
  const range = OPEN_RAISE_RANGES[position] || OPEN_RAISE_RANGES['CO'];

  if (range.has(hand)) {
    reasons.push(`${hand} is in our opening range — we raise over the limper(s) to isolate and build the pot.`);
    reasons.push(`Limping behind is almost never correct from a GTO perspective. We raise to punish wide limping ranges.`);
    return { action: 'raise', size: `${3 + scenario.villainAction.limpCount}bb`, reasoning: reasons.join(' '), confidence: 'high' };
  }

  if (position === 'BB') {
    reasons.push(`In the BB facing limps, we can check with a wide range.`);
    return { action: 'check', reasoning: reasons.join(' '), confidence: 'medium' };
  }

  reasons.push(`${hand} is not strong enough to raise over limpers from ${position}.`);
  return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
}

function getBBCheckReasoning(hand) {
  return `In the BB with no raise, we always take the free flop. No need to raise — we get to see the flop for free with ${hand}.`;
}

// ============================================================
// POSTFLOP DECISIONS
// ============================================================

function getPostflopDecision(scenario) {
  const { holeCards, communityCards, position, villainAction, potSize, effectiveStack } = scenario;
  const strength = categorizeHandStrength(holeCards, communityCards);
  const draws = analyzeDraws(holeCards, communityCards);
  const hand = evaluateHand([...holeCards, ...communityCards]);
  const reasons = [];
  const spr = effectiveStack / potSize; // stack-to-pot ratio

  reasons.push(`Hand: ${hand.name}.`);
  if (draws.length > 0) {
    reasons.push(`Draws: ${draws.join(', ')}.`);
  }
  reasons.push(`Hand strength category: ${strength}.`);
  reasons.push(`SPR (stack-to-pot ratio): ${spr.toFixed(1)}.`);

  // Facing a bet
  if (villainAction.action === 'bet' || villainAction.action === 'allin') {
    return getFacingBetDecision(scenario, strength, draws, hand, reasons, spr);
  }

  // Checked to us
  if (villainAction.action === 'check') {
    return getCheckToUsDecision(scenario, strength, draws, hand, reasons, spr);
  }

  return { action: 'check', reasoning: 'Default check in unrecognized postflop situation.' };
}

function getFacingBetDecision(scenario, strength, draws, hand, reasons, spr) {
  const { villainAction, potSize } = scenario;
  const betSize = villainAction.betSize;
  const totalPot = potSize + betSize;
  const potOdds = betSize / (totalPot + betSize);

  reasons.push(`Pot odds: ${(potOdds * 100).toFixed(0)}% — we need at least this much equity to call.`);

  // Nuts / very strong
  if (strength === 'nuts' || strength === 'very strong') {
    if (villainAction.action === 'allin') {
      reasons.push(`With ${hand.name}, we have an extremely strong hand. Snap call.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'very high' };
    }
    reasons.push(`With ${hand.name}, we want to raise for value. We can extract more chips from villain's continuing range.`);
    const raiseSize = Math.round(betSize * 2.5);
    return { action: 'raise', size: `${raiseSize}bb`, reasoning: reasons.join(' '), confidence: 'very high' };
  }

  // Strong hands
  if (strength === 'strong') {
    if (villainAction.action === 'allin') {
      if (spr <= 3) {
        reasons.push(`With a low SPR and a strong hand, we can commit to the pot. Call.`);
        return { action: 'call', reasoning: reasons.join(' '), confidence: 'high' };
      }
      reasons.push(`Strong hand but deep stacks — this is a closer decision. Generally a call given our hand strength.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
    }
    reasons.push(`Strong hand. We should raise for value — villain can call with worse.`);
    return { action: 'raise', size: `${Math.round(betSize * 2.5)}bb`, reasoning: reasons.join(' '), confidence: 'high' };
  }

  // Medium-strong hands
  if (strength === 'medium-strong') {
    if (villainAction.action === 'allin') {
      reasons.push(`Facing all-in with a medium-strong hand is marginal. Depends on reads, but GTO leans toward a call with top pair+ type hands.`);
      if (spr <= 2) {
        return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
      }
      return { action: 'fold', reasoning: reasons.join(' ') + ' With a high SPR, folding is more prudent.', confidence: 'medium' };
    }
    reasons.push(`Medium-strong hand. Calling is standard — we have enough equity to continue.`);
    return { action: 'call', reasoning: reasons.join(' '), confidence: 'high' };
  }

  // Medium hands (e.g., top pair weak kicker)
  if (strength === 'medium') {
    if (villainAction.action === 'allin') {
      reasons.push(`Medium hand facing all-in — fold. We're often behind villain's all-in range.`);
      return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
    }
    if (villainAction.betFraction <= 0.5) {
      reasons.push(`Facing a small bet with a medium-strength hand, we can call. Pot odds are favorable.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
    }
    reasons.push(`Medium hand facing a larger bet — calling can be fine but be cautious on later streets.`);
    return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
  }

  // Draws
  if (strength === 'draw') {
    const estimatedEquity = estimateDrawEquity(draws, scenario.street);
    reasons.push(`Estimated draw equity: ~${(estimatedEquity * 100).toFixed(0)}%.`);

    if (villainAction.action === 'allin') {
      if (estimatedEquity >= potOdds) {
        reasons.push(`We have enough equity to call the all-in with our draw.`);
        return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
      }
      reasons.push(`Not enough direct equity to call the all-in.`);
      return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
    }

    if (estimatedEquity >= potOdds) {
      // Consider semi-bluff raise
      if (estimatedEquity >= 0.35 && spr >= 3) {
        reasons.push(`With strong draw equity and fold equity, we can semi-bluff raise.`);
        return { action: 'raise', size: `${Math.round(betSize * 2.5)}bb`, reasoning: reasons.join(' '), confidence: 'medium' };
      }
      reasons.push(`We have enough equity to call and continue drawing.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'high' };
    }

    // Check implied odds
    if (spr >= 5 && estimatedEquity >= 0.2) {
      reasons.push(`Even though direct odds aren't there, implied odds make calling profitable with deep stacks.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'medium' };
    }

    reasons.push(`Not enough direct or implied odds to continue with this draw.`);
    return { action: 'fold', reasoning: reasons.join(' '), confidence: 'medium' };
  }

  // Weak draw (gutshot)
  if (strength === 'weak-draw') {
    if (villainAction.betFraction <= 0.33 && spr >= 5) {
      reasons.push(`With a gutshot and a small bet, we can peel one card with good implied odds.`);
      return { action: 'call', reasoning: reasons.join(' '), confidence: 'low' };
    }
    reasons.push(`Gutshot draws don't have enough equity to continue facing this bet.`);
    return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
  }

  // Weak hand — generally fold
  reasons.push(`Weak hand with no significant draws — fold and wait for a better spot.`);
  return { action: 'fold', reasoning: reasons.join(' '), confidence: 'high' };
}

function getCheckToUsDecision(scenario, strength, draws, hand, reasons, spr) {
  // Nuts / very strong — bet for value
  if (strength === 'nuts' || strength === 'very strong') {
    const betSize = Math.round(scenario.potSize * 0.67);
    reasons.push(`Strong hand when checked to — we bet for value. Villain can have many hands that will call.`);
    reasons.push(`Betting ~2/3 pot is a standard sizing for value.`);
    return { action: 'raise', size: `${betSize}bb`, reasoning: reasons.join(' '), confidence: 'very high', isBet: true };
  }

  // Strong hands — bet for value
  if (strength === 'strong' || strength === 'medium-strong') {
    const betSize = Math.round(scenario.potSize * 0.5);
    reasons.push(`Good hand when checked to — bet for value and protection against draws.`);
    reasons.push(`We don't want to give free cards that could beat us.`);
    return { action: 'raise', size: `${betSize}bb`, reasoning: reasons.join(' '), confidence: 'high', isBet: true };
  }

  // Medium hands — can check for pot control or bet for thin value
  if (strength === 'medium') {
    if (scenario.street === 'river') {
      reasons.push(`Medium hand on the river — checking is fine for pot control. Betting thin could get raised.`);
      return { action: 'check', reasoning: reasons.join(' '), confidence: 'medium' };
    }
    reasons.push(`Medium hand — we can bet for protection and thin value, but checking to control the pot is also fine.`);
    if (scenario.villainsInHand === 1) {
      const betSize = Math.round(scenario.potSize * 0.33);
      return { action: 'raise', size: `${betSize}bb`, reasoning: reasons.join(' ') + ' In heads-up pots, a small bet is fine.', confidence: 'medium', isBet: true };
    }
    return { action: 'check', reasoning: reasons.join(' ') + ' In multiway pots, check to control the pot.', confidence: 'medium' };
  }

  // Draws — semi-bluff
  if (strength === 'draw') {
    const estimatedEquity = estimateDrawEquity(draws, scenario.street);
    if (estimatedEquity >= 0.3) {
      const betSize = Math.round(scenario.potSize * 0.67);
      reasons.push(`Strong draw — we can semi-bluff bet. We have equity if called, and we can win the pot now if villain folds.`);
      return { action: 'raise', size: `${betSize}bb`, reasoning: reasons.join(' '), confidence: 'medium', isBet: true };
    }
    reasons.push(`Drawing hand — checking is fine to see the next card for free.`);
    return { action: 'check', reasoning: reasons.join(' '), confidence: 'medium' };
  }

  // Weak hands — check or bluff
  if (scenario.villainsInHand === 1 && Math.random() < 0.33 && scenario.street !== 'river') {
    const betSize = Math.round(scenario.potSize * 0.33);
    reasons.push(`Weak hand, but in a heads-up pot we can bluff some percentage of the time for balance.`);
    reasons.push(`GTO strategy includes bluffs in our betting range to stay unexploitable.`);
    return { action: 'raise', size: `${betSize}bb`, reasoning: reasons.join(' '), confidence: 'low', isBet: true };
  }

  reasons.push(`Weak hand — check and give up. No reason to put more chips in the pot.`);
  return { action: 'check', reasoning: reasons.join(' '), confidence: 'high' };
}

function estimateDrawEquity(draws, street) {
  let equity = 0;
  const cardsTocome = street === 'flop' ? 2 : street === 'turn' ? 1 : 0;

  if (draws.includes('flush draw')) {
    equity += cardsTocome === 2 ? 0.35 : 0.19;
  }
  if (draws.includes('straight draw')) {
    equity += cardsTocome === 2 ? 0.31 : 0.17;
  }
  if (draws.includes('gutshot')) {
    equity += cardsTocome === 2 ? 0.17 : 0.09;
  }
  if (draws.includes('two overcards')) {
    equity += cardsTocome === 2 ? 0.24 : 0.13;
  }
  if (draws.includes('one overcard')) {
    equity += cardsTocome === 2 ? 0.12 : 0.06;
  }

  // Cap combined equity at reasonable levels
  return Math.min(equity, 0.60);
}

// ============================================================
// CRITIQUE SYSTEM
// ============================================================

export function critiqueUserDecision(userAction, userReasoning, gtoDecision, scenario) {
  const lines = [];
  const userNorm = normalizeAction(userAction);
  const gtoNorm = normalizeAction(gtoDecision.action);
  const isCorrect = userNorm === gtoNorm;

  lines.push('');
  lines.push('═══════════════════════════════════════════');

  if (isCorrect) {
    lines.push('  ✓ CORRECT — Your action matches GTO!');
  } else {
    lines.push('  ✗ DIFFERS FROM GTO');
  }
  lines.push('═══════════════════════════════════════════');
  lines.push('');

  // GTO recommendation
  lines.push(`  GTO Action:  ${formatAction(gtoDecision)}`);
  lines.push(`  Your Action: ${userNorm}`);
  if (gtoDecision.confidence) {
    lines.push(`  Confidence:  ${gtoDecision.confidence}`);
  }
  lines.push('');

  // GTO reasoning
  lines.push('── GTO Reasoning ──────────────────────────');
  wrapText(gtoDecision.reasoning, 43).forEach(line => lines.push(`  ${line}`));
  lines.push('');

  // Critique user reasoning
  if (userReasoning && userReasoning.trim().length > 0) {
    lines.push('── Critique of Your Reasoning ─────────────');
    const critique = generateCritique(userNorm, gtoNorm, userReasoning, gtoDecision, scenario);
    wrapText(critique, 43).forEach(line => lines.push(`  ${line}`));
  } else {
    lines.push('── Feedback ───────────────────────────────');
    if (isCorrect) {
      lines.push('  Good decision! Try to also explain your');
      lines.push('  reasoning to get more detailed feedback.');
    } else {
      lines.push('  Try providing reasoning with your answer');
      lines.push('  so I can help you understand the concepts');
      lines.push('  better.');
    }
  }

  lines.push('');

  // Key concepts
  lines.push('── Key Concepts ───────────────────────────');
  const concepts = getRelevantConcepts(scenario, gtoDecision);
  concepts.forEach(c => lines.push(`  • ${c}`));

  lines.push('');
  lines.push('═══════════════════════════════════════════');

  return lines.join('\n');
}

function normalizeAction(action) {
  const a = action.toLowerCase().trim();
  if (a.startsWith('raise') || a.startsWith('bet') || a === 'r') return 'raise';
  if (a.startsWith('call') || a === 'c') return 'call';
  if (a.startsWith('fold') || a === 'f') return 'fold';
  if (a.startsWith('check') || a === 'x') return 'check';
  if (a.startsWith('all') || a.startsWith('jam') || a.startsWith('shove') || a === 'ai') return 'all-in';
  return a;
}

function formatAction(decision) {
  if (decision.isBet) {
    return `bet ${decision.size}`;
  }
  if (decision.size) {
    return `${decision.action} to ${decision.size}`;
  }
  return decision.action;
}

function generateCritique(userAction, gtoAction, userReasoning, gtoDecision, scenario) {
  const reasoning = userReasoning.toLowerCase();
  const parts = [];

  if (userAction === gtoAction) {
    parts.push('Your action matches the GTO recommendation — nice work!');

    // Still critique the reasoning
    if (scenario.street === 'preflop') {
      if (!reasoning.includes('position') && !reasoning.includes('range')) {
        parts.push('Consider mentioning position and hand ranges in your reasoning — these are the core factors in preflop decisions.');
      }
      if (!reasoning.includes('value') && !reasoning.includes('bluff') && gtoAction === 'raise') {
        parts.push('When raising, think about whether it\'s for value or as a bluff — this distinction is important for GTO play.');
      }
    } else {
      if (!reasoning.includes('equity') && !reasoning.includes('odds') && !reasoning.includes('pot')) {
        parts.push('Consider incorporating pot odds and equity into your postflop analysis.');
      }
      if (!reasoning.includes('draw') && scenario.street !== 'river') {
        parts.push('Don\'t forget to consider draws on the board — both yours and your opponent\'s potential draws.');
      }
    }
  } else {
    parts.push(`The GTO play here is to ${gtoAction}, not ${userAction}.`);

    // Common mistakes
    if (userAction === 'fold' && (gtoAction === 'call' || gtoAction === 'raise')) {
      parts.push('You\'re folding too tight here.');
      if (reasoning.includes('scared') || reasoning.includes('afraid') || reasoning.includes('risky')) {
        parts.push('Avoid results-oriented thinking. In the long run, making mathematically correct plays will be profitable even when you lose individual hands.');
      }
      if (reasoning.includes('weak') || reasoning.includes('bad')) {
        parts.push(`This hand is stronger than you think in this spot. ${gtoDecision.reasoning}`);
      }
    }

    if (userAction === 'call' && gtoAction === 'raise') {
      parts.push('You\'re being too passive. Raising here is better because:');
      if (scenario.street === 'preflop') {
        parts.push('Calling (\"flatting\") can be fine, but raising builds the pot with strong hands and denies equity to opponents.');
      } else {
        parts.push('Raising for value extracts more chips when you have a strong hand. It also protects against draws.');
      }
    }

    if (userAction === 'call' && gtoAction === 'fold') {
      parts.push('You\'re calling too loose here.');
      if (reasoning.includes('curious') || reasoning.includes('see')) {
        parts.push('\"Calling to see\" is a costly leak. Every call should be justified by pot odds, equity, or implied odds.');
      }
      parts.push('A disciplined fold here saves chips for more profitable situations.');
    }

    if ((userAction === 'raise' || userAction === 'all-in') && gtoAction === 'fold') {
      parts.push('You\'re being too aggressive with a hand that should be folded.');
      parts.push('Not every hand needs to be played. Folding is an important weapon — it preserves your stack for better spots.');
    }

    if (userAction === 'raise' && gtoAction === 'call') {
      parts.push('Your hand is good enough to continue but raising is too aggressive here.');
      parts.push('Calling keeps the pot controlled and keeps villain\'s bluffs in their range.');
    }
  }

  return parts.join(' ');
}

function getRelevantConcepts(scenario, gtoDecision) {
  const concepts = [];

  if (scenario.street === 'preflop') {
    concepts.push('Position is the most important factor in preflop decisions');
    concepts.push('Tighter ranges from early position, wider from late position');
    if (gtoDecision.action === 'raise') {
      concepts.push('Raising > calling in most preflop spots (initiative + fold equity)');
    }
    if (gtoDecision.action === 'fold') {
      concepts.push('Discipline to fold marginal hands saves chips long-term');
    }
  } else {
    concepts.push('Pot odds determine the minimum equity needed to call');
    if (gtoDecision.reasoning.includes('draw')) {
      concepts.push('Semi-bluffing with draws adds fold equity to your draw equity');
    }
    if (gtoDecision.reasoning.includes('SPR')) {
      concepts.push('Low SPR = more committed to the pot; High SPR = more room to maneuver');
    }
    concepts.push('Balance your range between value bets and bluffs');
  }

  return concepts;
}

function wrapText(text, width) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (current.length + word.length + 1 > width) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
