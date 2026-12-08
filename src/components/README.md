# Puzzle interface

The initial playable screen is composed in App.tsx; pure state transitions live in puzzles/play.ts. Persistence, active timing, reveal and statistics are deferred to TKT-019. Difficulty may be chosen freely before the first guess; after starting, it can only be reduced, preserving nonconflicting guesses. A revealed hint overrides conflicting guesses and clears undo history to avoid undoing assistance. Reset preserves hints and easiest difficulty. The current puzzle stays fixed until page reload.
