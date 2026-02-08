#!/usr/bin/env node

// Poker Trainer — Interactive Texas Hold'em training with GTO feedback

import * as readline from 'readline';
import { generateScenario, formatScenario } from './scenarios.js';
import { getGTODecision, critiqueUserDecision } from './gto.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer));
  });
}

let stats = { hands: 0, correct: 0, streak: 0, bestStreak: 0 };

async function main() {
  console.log('');
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║        ♠ ♥ POKER TRAINER ♦ ♣             ║');
  console.log('║  Texas Hold\'em GTO Training Tool          ║');
  console.log('╠═══════════════════════════════════════════╣');
  console.log('║                                           ║');
  console.log('║  Practice your poker decisions and get    ║');
  console.log('║  instant GTO feedback and coaching.       ║');
  console.log('║                                           ║');
  console.log('║  Actions: fold / call / raise / check     ║');
  console.log('║           all-in / quit                   ║');
  console.log('║                                           ║');
  console.log('║  Type your action, then explain why.      ║');
  console.log('║  Example: "raise — strong hand in pos"    ║');
  console.log('║                                           ║');
  console.log('╚═══════════════════════════════════════════╝');
  console.log('');

  let running = true;

  while (running) {
    // Generate and display scenario
    const scenario = generateScenario();
    const gtoDecision = getGTODecision(scenario);

    console.log(formatScenario(scenario));

    // Get user input
    const input = await ask('\n  Your answer > ');

    if (input.toLowerCase().trim() === 'quit' || input.toLowerCase().trim() === 'q') {
      running = false;
      break;
    }

    if (input.toLowerCase().trim() === 'skip' || input.toLowerCase().trim() === 's') {
      console.log('\n  Skipped. Here\'s a new hand.\n');
      continue;
    }

    // Parse action and reasoning
    const { action, reasoning } = parseInput(input);

    if (!action) {
      console.log('\n  Please enter an action: fold, call, raise, check, or all-in');
      console.log('  Example: "raise — I have a strong hand in position"');
      continue;
    }

    // Generate critique
    const feedback = critiqueUserDecision(action, reasoning, gtoDecision, scenario);
    console.log(feedback);

    // Update stats
    stats.hands++;
    const userNorm = normalizeAction(action);
    const gtoNorm = normalizeAction(gtoDecision.action);
    if (userNorm === gtoNorm) {
      stats.correct++;
      stats.streak++;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
    } else {
      stats.streak = 0;
    }

    // Show stats
    const accuracy = stats.hands > 0 ? Math.round((stats.correct / stats.hands) * 100) : 0;
    console.log(`  📊 Stats: ${stats.correct}/${stats.hands} correct (${accuracy}%) | Streak: ${stats.streak} | Best: ${stats.bestStreak}`);
    console.log('');

    // Prompt for next hand
    const next = await ask('  Press Enter for next hand (or "quit" to exit) > ');
    if (next.toLowerCase().trim() === 'quit' || next.toLowerCase().trim() === 'q') {
      running = false;
    }
  }

  // Final stats
  console.log('');
  console.log('═══════════════════════════════════════════');
  console.log('           SESSION SUMMARY');
  console.log('═══════════════════════════════════════════');
  console.log(`  Hands played: ${stats.hands}`);
  if (stats.hands > 0) {
    const accuracy = Math.round((stats.correct / stats.hands) * 100);
    console.log(`  Correct:      ${stats.correct} (${accuracy}%)`);
    console.log(`  Best streak:  ${stats.bestStreak}`);
    console.log('');
    if (accuracy >= 80) {
      console.log('  Excellent session! Your GTO understanding');
      console.log('  is strong. Keep practicing edge cases.');
    } else if (accuracy >= 60) {
      console.log('  Good session! Focus on the spots you');
      console.log('  missed — review position-based ranges');
      console.log('  and pot odds calculations.');
    } else if (accuracy >= 40) {
      console.log('  Keep studying! Review preflop ranges by');
      console.log('  position and practice pot odds math.');
    } else {
      console.log('  Lots of room to improve! Start with');
      console.log('  memorizing preflop opening ranges for');
      console.log('  each position — this is the foundation.');
    }
  }
  console.log('');
  console.log('  Thanks for training! See you next time. ♠');
  console.log('');

  rl.close();
}

function parseInput(input) {
  // Try to split on common separators
  const separators = [' — ', ' - ', ' because ', ' bc ', ': ', ', '];
  let action = '';
  let reasoning = '';

  for (const sep of separators) {
    const idx = input.toLowerCase().indexOf(sep.toLowerCase());
    if (idx > 0) {
      action = input.substring(0, idx).trim();
      reasoning = input.substring(idx + sep.length).trim();
      return { action, reasoning };
    }
  }

  // No separator found — try to extract action from the first word
  const words = input.trim().split(/\s+/);
  const firstWord = words[0].toLowerCase();
  const validActions = ['fold', 'call', 'raise', 'check', 'all-in', 'allin', 'jam', 'shove', 'bet', 'f', 'c', 'r', 'x'];

  if (validActions.includes(firstWord)) {
    action = firstWord;
    reasoning = words.slice(1).join(' ');
    return { action, reasoning };
  }

  // Maybe the whole input is just an action
  if (validActions.includes(input.trim().toLowerCase())) {
    return { action: input.trim(), reasoning: '' };
  }

  return { action: '', reasoning: input };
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

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
