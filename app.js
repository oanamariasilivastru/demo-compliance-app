"use strict";

const byId = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit" });
const tickets = [
  ["Mara D.", "Plată dublă pentru abonament", "Bună! Am fost taxată de două ori în această dimineață. În extrasul de cont apar două retrageri identice, deși am un singur abonament activ.\n\nPuteți verifica, vă rog, ce s-a întâmplat?", 4],
  ["Andrei P.", "Nu primesc codul de autentificare", "Încerc să intru în cont, dar codul de acces prin SMS nu mai ajunge. Am încercat și de pe un alt telefon.", 12],
  ["Ioana M.", "Exportul CSV se blochează", "La descărcarea unui raport, bara de progres se oprește la 80%. După un minut apare o eroare în browser.", 23],
  ["Vlad S.", "Cum invit un coleg în echipă?", "Aș vrea să adaug un membru nou în spațiul nostru de lucru. Îmi puteți explica pașii?", 37],
  ["Elena C.", "Schimbare adresă de facturare", "Pe ultima factură apare încă adresa veche. Cum o putem modifica pentru luna viitoare?", 48],
  ["Radu B.", "Am nevoie de ajutor", "Salut! Am o întrebare și nu știu cui să mă adresez. Mă puteți ajuta?", 62],
].map(([name, subject, description, minutes], index) => ({
  id: 1048 - index, name, subject, description, created: new Date(Date.now() - minutes * 60000),
}));

const decisions = [];
const filter = byId("filter");
const team = byId("team");
const enabled = byId("enabled");
let selected = tickets[0];
let showAssigned = false;
let proposal = null;

for (const name of triage.teams) team.add(new Option(name, name));
byId("model-description").textContent = `${triage.version} · Clasificator Naive Bayes antrenat în browser pe ${triage.sampleCount} de mesaje fictive în română. Propune o echipă, dar numai tu poți confirma repartizarea.`;

function avatar(element, ticket) {
  element.textContent = ticket.name.split(" ").map(word => word[0]).join("").toUpperCase();
  element.dataset.color = (ticket.id + 2) % 6;
}

function showDetails(ticket) {
  selected = ticket;
  byId("workspace").classList.add("show-detail");
  render();
  byId("subject").focus({ preventScroll: true });
  if (matchMedia("(max-width: 760px)").matches) scrollTo(0, 0);
}

function openTab(assigned, ticket = null) {
  showAssigned = assigned;
  filter.value = "";
  if (ticket) return showDetails(ticket);
  selected = null;
  byId("workspace").classList.remove("show-detail");
  render();
}

function render() {
  const assignedCount = tickets.filter(ticket => ticket.assignment).length;
  byId("pending-count").textContent = tickets.length - assignedCount;
  byId("assigned-count").textContent = assignedCount;
  byId("pending").setAttribute("aria-pressed", String(!showAssigned));
  byId("assigned").setAttribute("aria-pressed", String(showAssigned));

  const query = triage.normalize(filter.value.trim());
  const visible = tickets.filter(ticket => Boolean(ticket.assignment) === showAssigned &&
    triage.normalize(`#${ticket.id} ${ticket.subject} ${ticket.name}`).includes(query));
  if (!visible.includes(selected)) selected = visible[0];
  const list = byId("tickets");
  list.replaceChildren();
  for (const ticket of visible) {
    const row = byId("ticket-row").content.firstElementChild.cloneNode(true);
    row.setAttribute("aria-pressed", String(ticket === selected));
    avatar(row.querySelector(".avatar"), ticket);
    row.querySelector("strong").textContent = ticket.subject;
    row.querySelector(".preview span").textContent = `#${ticket.id} · ${ticket.assignment?.team ?? ticket.name}`;
    row.querySelector("time").textContent = clock.format(ticket.created);
    row.addEventListener("click", () => showDetails(ticket));
    list.append(row);
  }
  byId("ticket").hidden = !selected;
  byId("blank").hidden = Boolean(selected);
  byId("list-empty").hidden = Boolean(selected);
  if (!selected) {
    byId("list-empty").textContent = query ? "Niciun rezultat." : showAssigned ? "Niciun tichet repartizat." : "Ai verificat toate tichetele.";
    byId("blank-title").textContent = byId("list-empty").textContent;
    byId("blank-hint").textContent = query ? "Încearcă alt subiect sau ID." : showAssigned ? "Aici apar tichetele după confirmare." : "Poți adăuga un tichet nou.";
    return;
  }
  const assigned = selected.assignment;
  byId("ticket-id").textContent = `#${selected.id}`;
  byId("status").textContent = assigned ? "Repartizat" : "De verificat";
  byId("status").classList.toggle("done", Boolean(assigned));
  byId("subject").textContent = selected.subject;
  avatar(byId("sender-avatar"), selected);
  byId("sender-name").textContent = selected.name;
  byId("sent-time").textContent = clock.format(selected.created);
  byId("description").textContent = selected.description;
  byId("review").hidden = Boolean(assigned);
  byId("resolution").hidden = !assigned;
  byId("suggestion").hidden = Boolean(assigned) || !enabled.checked;
  if (assigned) {
    byId("assigned-summary").textContent = `Repartizat către ${assigned.team} la ${clock.format(assigned.at)}. ${decisionNote(assigned)}`;
    byId("next").hidden = assignedCount === tickets.length;
    return;
  }
  proposal = enabled.checked ? triage.classify(`${selected.subject} ${selected.description}`) : null;
  if (proposal) renderSuggestion(proposal);
  team.value = proposal?.team ?? "";
  updateReview();
}

function renderSuggestion({ team, clues, scores }) {
  byId("proposed-team").textContent = team ?? "Fără sugestie clară";
  byId("clues").replaceChildren();
  if (!team) byId("clues").textContent = "Mesajul nu conține suficiente indicii pentru o alegere sigură.";
  for (const clue of clues) {
    const tag = document.createElement("span");
    tag.textContent = clue;
    byId("clues").append(tag);
  }
  const chart = byId("scores");
  chart.replaceChildren();
  chart.hidden = !scores.length;
  const percentages = scores.map(item => Math.round(item.score * 100));
  if (scores.length) percentages[0] += 100 - percentages.reduce((a, b) => a + b);
  scores.forEach((item, i) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const bar = document.createElement("progress");
    const value = document.createElement("span");
    row.classList.toggle("winner", item.team === team);
    label.textContent = item.team;
    bar.max = 100;
    bar.value = percentages[i];
    bar.setAttribute("aria-label", item.team);
    value.textContent = `${bar.value}%`;
    row.append(label, bar, value);
    chart.append(row);
  });
}

function updateReview() {
  byId("confirm").disabled = !team.value;
  byId("review-hint").textContent = !proposal?.team
    ? "Selectează manual echipa, apoi confirmă."
    : team.value && team.value !== proposal.team
      ? `Ai modificat sugestia. Vei repartiza tichetul către ${team.value}.`
      : "Poți schimba echipa sugerată înainte de confirmare.";
}

function decisionNote(entry) {
  if (!entry.model) return "Alegere manuală.";
  if (!entry.suggested) return "Modelul nu a propus o echipă.";
  return entry.suggested === entry.team ? "Sugestie confirmată." : `Sugestie modificată: ${entry.suggested} → ${entry.team}.`;
}

byId("review").addEventListener("submit", event => {
  event.preventDefault();
  if (!selected || selected.assignment || !triage.teams.includes(team.value)) return;
  selected.assignment = {
    id: selected.id, team: team.value, at: new Date(),
    suggested: proposal?.team, model: proposal ? triage.version : null,
  };
  decisions.unshift(selected.assignment);
  byId("announcement").textContent = `Tichetul #${selected.id} a fost repartizat către ${team.value}.`;
  openTab(true, selected);
});
byId("reopen").addEventListener("click", () => {
  decisions.unshift({ id: selected.id, at: new Date(), previous: selected.assignment.team });
  selected.assignment = null;
  byId("announcement").textContent = `Tichetul #${selected.id} a fost redeschis.`;
  openTab(false, selected);
});
byId("next").addEventListener("click", () => openTab(false, tickets.find(ticket => !ticket.assignment)));
team.addEventListener("change", updateReview);
filter.addEventListener("input", render);
byId("pending").addEventListener("click", () => openTab(false));
byId("assigned").addEventListener("click", () => openTab(true));
byId("back").addEventListener("click", () => {
  byId("workspace").classList.remove("show-detail");
  byId("tickets").querySelector('[aria-pressed="true"]')?.focus();
});

byId("model-button").addEventListener("click", () => byId("model").showModal());
enabled.addEventListener("change", () => {
  byId("model-label").textContent = enabled.checked ? "Model local" : "Mod manual";
  byId("model-button").classList.toggle("off", !enabled.checked);
  render();
});
byId("history-button").addEventListener("click", () => {
  const log = byId("history-list");
  log.replaceChildren();
  if (!decisions.length) log.textContent = "Nu ai luat încă nicio decizie.";
  for (const entry of decisions) {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `#${entry.id} · ${entry.team ?? "Redeschis"} · ${clock.format(entry.at)}`;
    const detail = entry.previous ? `Repartizare anulată: ${entry.previous}.` : decisionNote(entry);
    li.append(title, detail, entry.model ? ` ${entry.model}` : "");
    log.append(li);
  }
  byId("history-log").showModal();
});
byId("new-button").addEventListener("click", () => byId("new-ticket").showModal());
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") dialog.close();
  });
}
for (const field of [byId("title-input"), byId("body-input")]) {
  field.addEventListener("input", () => field.setCustomValidity(field.value.trim() ? "" : "Introdu un text."));
}
byId("create").addEventListener("submit", event => {
  event.preventDefault();
  const ticket = {
    id: tickets[0].id + 1, name: "Client demo", created: new Date(),
    subject: byId("title-input").value.trim(), description: byId("body-input").value.trim(),
  };
  tickets.unshift(ticket);
  event.currentTarget.reset();
  byId("new-ticket").close();
  openTab(false, ticket);
  byId("tickets").scrollTop = 0;
});

render();
