# Local daily session storage (TKT-019)

One browser-local record per versioned puzzle ID, under `cryptoquote:daily:v1:`. Theme preferences use their own key. No identity, network, Telaryn credentials, or API calls are required.

Records contain schema version, puzzle ID/date, started flag, difficulty/easiest difficulty, guesses, undo/redo history, selection, status (ready/in_progress/solved), and elapsedMs reserved for the timer increment. Hints are reconstructed from the deterministic puzzle, not trusted from storage. Completion is rechecked from guesses. Save history is limited to the nearest 200 entries in each direction. Reset retains difficulty and does not erase the day's start state. Pre-start preferences may change freely and are restored on reload.

Malformed or incompatible records open a fresh puzzle with a warning; denied/quota-limited storage does not prevent play. Old puzzle records are not applied to new puzzle IDs. Browser-local data can be cleared or manipulated; this is not a trusted leaderboard record. Concurrent tabs currently use last-write-wins; synchronization and cross-tab timing are not implemented. Future server-authoritative ranked sessions must use separate records and identity. Timer, aggregate statistics, reveal status and sharing are subsequent increments. Preview records may be incompatible after catalog/version changes.
