# Browser-local sessions and statistics

## Keys and identity

English daily sessions use `cryptoquote:daily:v1:`; Polish daily sessions use `cryptoquote:daily:pl:v1:`. Each prefix is followed by the complete daily puzzle ID. Legacy English records omit the language field; Polish records require language pl. The schema version remains 1.

Preferences use separate keys: `cryptoquote-theme`, `cryptoquote:language:v1` and `cryptoquote:help:v1`. These are browser-local and are not account settings.

## Restore and save

A session contains puzzle ID/date, started flag, difficulty/easiest difficulty, guesses, undo/redo history, selected encrypted letter and optional occurrence index, status, active elapsed milliseconds and optional hint usage fields. The occurrence index must match the selected letter; legacy records can omit it.

Restore validates language, puzzle ID, date, alphabet membership, injective guesses, no self-mappings, locked hints and history. Locked hints are reconstructed from the deterministic daily puzzle. Completion is recomputed rather than trusting a stored solved flag. A mismatched or malformed record opens a fresh session with a warning. Storage access failures do not prevent play.

Save retains the nearest 200 entries in each undo/redo direction. Contextual hint history is capped at 512 identifiers; the cooldown deadline and request count persist across reload and Reset. Reset retains difficulty and locked hints. Changing to an easier mode clears history so undo cannot restore guesses that violate newly locked hints.

Changing language remounts the game and checkpoints the current session first. English and Polish records remain independent. Historical Polish beta dates are resolved with the old catalog and version tokens; the expanded rotation is resolved using its own tokens from December 11, 2026 UTC. See [compatibility](puzzle-compatibility.md).

## Time and statistics

The active clock uses monotonic performance.now() while the game is running, visible and focused. It checkpoints every second and on visibility/focus/page lifecycle events. Help, confirmation prompts and terminal states pause timing. A crash may lose the most recent checkpoint interval.

Statistics enumerate only matching language-prefix records, reconstruct their daily puzzle using the correct resolver, validate the complete key and decode the session. Future and invalid records are ignored. The current live record supersedes its saved copy for the same UTC date. Started sessions include reveals; only solved sessions count as solves. Streaks use consecutive UTC dates, with the current streak surviving through the next UTC day. Difficulty breakdowns credit the easiest mode used. Unknown zero-duration legacy solves are excluded from timing metrics. Hint averages use completed Easy solves.

## Sharing and limitations

Only solved sessions generate achievement cards. The allowlisted input contains language, date, difficulty, solved status, elapsed time and streak; the renderer does not receive quotation text, author, guesses or ciphertext. PNG generation is local, with native file sharing when supported and a download option. Cancellation is not a share failure. No third-party social SDK is used.

Storage is local to the browser and origin; clearing it removes progress. Concurrent tabs use last-write-wins, and timing is not coordinated across tabs. Local records are inspectable and mutable and must not be treated as trusted leaderboard results.
