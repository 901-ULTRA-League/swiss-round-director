# ULTRAMAN Swiss Rounds Director

A single-page Swiss pairing tool for the ULTRAMAN card game. Input players, pair rounds, record wins/losses/draws, and track standings/history with a clean neon UI. Includes suggested round count guidance and a clear-winner alert when the recommended rounds are reached.

## Features
- Rapid event setup with optional custom names (auto-fills Player 1, Player 2, …).
- Swiss-style pairing by points (then wins, draws, name), avoiding rematches where possible; automatic BYE (no repeat) if odd player count.
- Per-match result entry (A wins / draw / B wins) with BYE pre-resolved.
- Standings with points and record, plus opponent list for quick verification.
- Round log history and current-round view.
- Suggested round count (ceil log2 with minimum 3). Once reached, shows an on-page alert if a unique leader exists; you can still keep pairing.
- Responsive, stylized UI—no backend required.

## Scoring
- Win: 3 points
- Draw: 1 point each
- Loss: 0 points
- BYE: 3 points (tracks a single BYE per player when possible)

## Pairing Notes
- Players sorted by points, then wins, draws, then name.
- Attempts to avoid rematches; if unavoidable, pairs closest in score.
- BYE assigned to the lowest-ranked player without a prior BYE; if all had one, it goes to the lowest-ranked player.

## Usage
1) Open `index.html` in your browser.
2) Enter player count and optional names, then **Create event & pair round 1**.
3) For each match, select the result (BYE is automatic) and click **Save results**.
4) Click **Pair next round** to continue. The round count pill shows progress vs. the suggested rounds.
5) If a clear leader exists after the suggested rounds, a banner appears; continue pairing if desired.

## Files
- `index.html` — markup and layout
- `styles.css` — styling/theme
- `script.js` — Swiss logic, UI wiring, and state

## Tech
Plain HTML, CSS, and vanilla JavaScript. No build step or dependencies; works offline once the page is open.

## Development Tips
- Serve locally for best results (e.g., `python -m http.server 8000`) or open the file directly.
- To reset an event, refresh the page and re-enter players.

Copyright 2025 901 ULTRA League
