const form = document.getElementById("setup-form");
const playerCountInput = document.getElementById("player-count");
const playerNamesInput = document.getElementById("player-names");
const recommendationEl = document.getElementById("recommendation");
const roundTitle = document.getElementById("round-title");
const roundPill = document.getElementById("round-pill");
const roundContent = document.getElementById("round-content");
const standingsBody = document.getElementById("standings-body");
const roundCount = document.getElementById("round-count");
const historyBody = document.getElementById("history-body");
const winnerAlert = document.getElementById("winner-alert");
const pairNextBtn = document.getElementById("pair-next");
const saveResultsBtn = document.getElementById("save-results");

const state = {
  players: [],
  rounds: [],
  recommendedRounds: 0,
  currentRoundIndex: -1,
};

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const count = Number(playerCountInput.value);
  if (!Number.isInteger(count) || count < 2) {
    alert("Please enter at least 2 players.");
    return;
  }

  const names = playerNamesInput.value
    .split(/\n+/)
    .map((n) => n.trim())
    .filter(Boolean);

  const players = [];
  for (let i = 0; i < count; i++) {
    players.push({
      id: `${i}`,
      name: names[i] || `Player ${i + 1}`,
      wins: 0,
      losses: 0,
      draws: 0,
      points: 0,
      opponents: [],
      hadBye: false,
    });
  }

  state.players = players;
  state.rounds = [];
  state.currentRoundIndex = -1;
  state.recommendedRounds = Math.max(3, Math.ceil(Math.log2(count)));

  updateRecommendation();
  updateStandings();
  updateHistory();
  pairNextRound(true);
});

pairNextBtn.addEventListener("click", () => {
  pairNextRound(false);
});

saveResultsBtn.addEventListener("click", () => {
  commitCurrentRound();
});

function updateRecommendation() {
  if (!state.players.length) {
    recommendationEl.textContent = "—";
    roundPill.textContent = "0 / 0";
    return;
  }
  recommendationEl.textContent = `${state.recommendedRounds} rounds suggested`;
  const current = state.currentRoundIndex + 1;
  roundPill.textContent = `${current} / ${state.recommendedRounds}`;
}

function pairNextRound(isFirst) {
  if (!state.players.length) return;
  const lastRound = state.rounds[state.rounds.length - 1];
  if (lastRound && !lastRound.committed) {
    alert("Finish and save the current round before pairing the next one.");
    return;
  }

  const matches = buildPairings();
  const round = {
    number: state.rounds.length + 1,
    matches,
    committed: false,
  };

  state.rounds.push(round);
  state.currentRoundIndex = state.rounds.length - 1;
  renderRound();
  updateRecommendation();
  roundCount.textContent = `${state.rounds.length} round${state.rounds.length === 1 ? "" : "s"}`;
  updateHistory();
  refreshActions();

  if (!isFirst) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function buildPairings() {
  const sorted = [...state.players].sort((a, b) =>
    b.points - a.points || b.wins - a.wins || b.draws - a.draws || a.name.localeCompare(b.name)
  );

  const pool = new Set(sorted.map((p) => p.id));
  const matches = [];

  if (sorted.length % 2 === 1) {
    const candidate = [...sorted]
      .slice()
      .reverse()
      .find((p) => !p.hadBye) || sorted[sorted.length - 1];
    pool.delete(candidate.id);
    matches.push({ a: candidate.id, b: null, result: "bye" });
  }

  for (const player of sorted) {
    if (!pool.has(player.id)) continue;
    const opponentId = findOpponent(player.id, pool);
    if (!opponentId) break;

    matches.push({ a: player.id, b: opponentId, result: null });
    pool.delete(player.id);
    pool.delete(opponentId);
  }

  return matches;
}

function findOpponent(playerId, pool) {
  const player = getPlayer(playerId);
  const candidates = [...pool].filter((id) => id !== playerId);
  candidates.sort((a, b) => {
    const pa = getPlayer(a);
    const pb = getPlayer(b);
    const diffA = Math.abs(pa.points - player.points);
    const diffB = Math.abs(pb.points - player.points);
    return diffA - diffB || pa.name.localeCompare(pb.name);
  });

  const neverPlayed = candidates.find((id) => !player.opponents.includes(id));
  return neverPlayed || candidates[0] || null;
}

function renderRound(disableInputs = false) {
  const round = state.rounds[state.currentRoundIndex];
  roundContent.innerHTML = "";

  if (!round) {
    roundContent.classList.add("muted");
    roundContent.innerHTML = "<p>Enter players to start pairing.</p>";
    return;
  }

  roundContent.classList.remove("muted");
  roundTitle.textContent = `Round ${round.number}`;

  round.matches.forEach((match, idx) => {
    const wrapper = document.createElement("div");
    wrapper.className = "match";

    const header = document.createElement("div");
    header.className = "match-header";
    header.innerHTML = `<div class="badge">Match ${idx + 1}</div>`;

    const playersRow = document.createElement("div");
    playersRow.className = "players";

    const playerA = getPlayer(match.a);
    const playerB = match.b !== null ? getPlayer(match.b) : null;

    playersRow.appendChild(makePlayerChip(playerA));
    playersRow.appendChild(makePlayerChip(playerB, true));

    wrapper.appendChild(header);
    wrapper.appendChild(playersRow);

    if (playerB) {
      const options = document.createElement("div");
      options.className = "result-options";

      const name = `match-${round.number}-${idx}`;
      options.append(
        createResultOption(name, `${playerA.name} wins`, "A", match, disableInputs),
        createResultOption(name, "Draw", "draw", match, disableInputs),
        createResultOption(name, `${playerB.name} wins`, "B", match, disableInputs)
      );
      wrapper.appendChild(options);
    } else {
      const byeNote = document.createElement("p");
      byeNote.className = "muted";
      byeNote.textContent = `${playerA.name} receives a BYE (+3 points).`;
      wrapper.appendChild(byeNote);
    }

    roundContent.appendChild(wrapper);
  });
}

function createResultOption(name, label, value, match, disableInputs) {
  const wrapper = document.createElement("label");
  const input = document.createElement("input");
  const text = document.createElement("span");

  input.type = "radio";
  input.name = name;
  input.value = value;
  input.disabled = disableInputs || match.committed;
  input.checked = match.result === value;

  input.addEventListener("change", () => {
    match.result = value;
    refreshActions();
  });

  text.textContent = label;
  wrapper.append(input, text);
  return wrapper;
}

function makePlayerChip(player, allowNull = false) {
  const chip = document.createElement("div");
  chip.className = "player";
  if (!player && allowNull) {
    chip.textContent = "BYE";
    chip.classList.add("muted");
    return chip;
  }
  chip.innerHTML = `<span>${player.name}</span> <small>${player.wins}-${player.losses}-${player.draws}</small>`;
  return chip;
}

function commitCurrentRound() {
  const round = state.rounds[state.currentRoundIndex];
  if (!round) return;
  if (round.committed) return;

  const incomplete = round.matches.some((m) => m.b !== null && !m.result);
  if (incomplete) {
    alert("Select a result for every match.");
    return;
  }

  round.matches.forEach((match) => {
    const playerA = getPlayer(match.a);

    if (match.b === null) {
      playerA.wins += 1;
      playerA.points += 3;
      playerA.hadBye = true;
      match.result = "bye";
      match.committed = true;
      return;
    }

    const playerB = getPlayer(match.b);
    playerA.opponents.push(playerB.id);
    playerB.opponents.push(playerA.id);

    if (match.result === "A") {
      playerA.wins += 1;
      playerB.losses += 1;
      playerA.points += 3;
    } else if (match.result === "B") {
      playerB.wins += 1;
      playerA.losses += 1;
      playerB.points += 3;
    } else {
      playerA.draws += 1;
      playerB.draws += 1;
      playerA.points += 1;
      playerB.points += 1;
    }

    match.committed = true;
  });

  round.committed = true;
  updateStandings();
  updateHistory();
  renderRound(true);
  refreshActions();
}

function refreshActions() {
  const round = state.rounds[state.currentRoundIndex];
  const ready = round && round.matches.every((m) => m.b === null || m.result);
  saveResultsBtn.disabled = !round || round.committed || !ready;
  pairNextBtn.disabled = !round || !round.committed;
}

function updateStandings() {
  const ranked = [...state.players].sort((a, b) =>
    b.points - a.points || b.wins - a.wins || b.draws - a.draws || a.name.localeCompare(b.name)
  );

  standingsBody.innerHTML = "";
  ranked.forEach((player, index) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${player.name}</td>
      <td>${player.wins}</td>
      <td>${player.losses}</td>
      <td>${player.draws}</td>
      <td>${player.points}</td>
      <td class="muted">${player.opponents
        .map((id) => getPlayer(id)?.name || "")
        .join(", ") || "—"}</td>
    `;
    standingsBody.appendChild(tr);
  });

  updateWinnerNotice(ranked);
}

function updateHistory() {
  historyBody.innerHTML = "";
  if (!state.rounds.length) {
    historyBody.classList.add("muted");
    historyBody.innerHTML = "<p>No rounds yet.</p>";
    return;
  }

  historyBody.classList.remove("muted");
  state.rounds.forEach((round) => {
    const item = document.createElement("div");
    item.className = "history-item";

    const header = document.createElement("strong");
    header.textContent = `Round ${round.number}`;
    item.appendChild(header);

    const list = document.createElement("ul");
    list.style.listStyle = "none";
    list.style.padding = "6px 0 0";
    list.style.margin = "0";

    round.matches.forEach((m) => {
      const li = document.createElement("li");
      const a = getPlayer(m.a);
      const b = m.b !== null ? getPlayer(m.b) : null;
      let text;
      if (!b) {
        text = `${a.name} — BYE (+3)`;
      } else if (!m.result) {
        text = `${a.name} vs ${b.name}`;
      } else if (m.result === "draw") {
        text = `${a.name} drew with ${b.name}`;
      } else if (m.result === "A") {
        text = `${a.name} def. ${b.name}`;
      } else {
        text = `${b.name} def. ${a.name}`;
      }
      li.textContent = text;
      list.appendChild(li);
    });

    item.appendChild(list);
    historyBody.appendChild(item);
  });
}

function getPlayer(id) {
  return state.players.find((p) => p.id === id);
}

function updateWinnerNotice(ranked) {
  if (!winnerAlert) return;
  const recommendedReached = state.rounds.length >= state.recommendedRounds && state.recommendedRounds > 0;
  if (!recommendedReached || !ranked.length) {
    winnerAlert.classList.add("hidden");
    winnerAlert.textContent = "";
    return;
  }

  const top = ranked[0];
  const second = ranked[1];
  const clear = top && (!second || top.points > second.points);

  if (clear) {
    winnerAlert.classList.remove("hidden");
    winnerAlert.innerHTML = `<strong>Suggested rounds reached.</strong> ${top.name} leads at ${top.points} pts. You can keep pairing if you want more proof.`;
  } else {
    winnerAlert.classList.add("hidden");
    winnerAlert.textContent = "";
  }
}

updateRecommendation();
updateStandings();
updateHistory();
refreshActions();
