"use strict";

const byId = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const tickets = [
  ["Mara D.", "Charged twice for my subscription", "Hi! I noticed two identical charges on my bank statement this morning, but I only have one active subscription.\n\nCould you please check what happened?", 4],
  ["Andrei P.", "Login code not arriving", "I'm trying to sign in, but I'm not receiving the verification code by text. I've also tried a different phone.", 12],
  ["Ioana M.", "CSV export freezes", "When I download a report, the progress bar stops at 80%. After a minute, my browser shows an error.", 23],
  ["Vlad S.", "How do I invite a teammate?", "I'd like to add a new member to our workspace. Could you walk me through the steps?", 37],
  ["Elena C.", "Update my billing address", "My latest invoice still shows my old address. How can I change it for next month?", 48],
  ["Radu B.", "I need help", "Hi! I have a question and I'm not sure who to ask. Could you help me?", 62],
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
byId("model-description").textContent = `${triage.version} · This Naive Bayes classifier trains in your browser on ${triage.sampleCount} synthetic English messages. It suggests a team, but only you can confirm the assignment.`;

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
    byId("list-empty").textContent = query ? "No matching tickets." : showAssigned ? "No assigned tickets yet." : "All tickets reviewed.";
    byId("blank-title").textContent = byId("list-empty").textContent;
    byId("blank-hint").textContent = query ? "Try a different subject or ID." : showAssigned ? "Tickets appear here once you confirm an assignment." : "You can create a new ticket.";
    return;
  }
  const assigned = selected.assignment;
  byId("ticket-id").textContent = `#${selected.id}`;
  byId("refund-button").hidden = selected.id !== 1048;
  byId("status").textContent = assigned ? "Assigned" : "Needs review";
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
    byId("assigned-summary").textContent = `Assigned to ${assigned.team} at ${clock.format(assigned.at)}. ${decisionNote(assigned)}`;
    byId("next").hidden = assignedCount === tickets.length;
    return;
  }
  proposal = enabled.checked ? triage.classify(`${selected.subject} ${selected.description}`) : null;
  if (proposal) renderSuggestion(proposal);
  team.value = proposal?.team ?? "";
  updateReview();
}

function renderSuggestion({ team, clues, scores }) {
  byId("proposed-team").textContent = team ?? "No clear match";
  byId("clues").replaceChildren();
  if (!team) byId("clues").textContent = "The message doesn't give the model enough information to suggest a team.";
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
    ? "Choose a team, then confirm the assignment."
    : team.value && team.value !== proposal.team
      ? `You selected ${team.value} instead of ${proposal.team}.`
      : "You can change the suggested team before confirming.";
}

function decisionNote(entry) {
  if (!entry.model) return "Assigned manually.";
  if (!entry.suggested) return "The model did not suggest a team.";
  return entry.suggested === entry.team ? "Suggestion accepted." : `Suggestion overridden: ${entry.suggested} → ${entry.team}.`;
}

byId("review").addEventListener("submit", event => {
  event.preventDefault();
  if (!selected || selected.assignment || !triage.teams.includes(team.value)) return;
  selected.assignment = {
    id: selected.id, team: team.value, at: new Date(),
    suggested: proposal?.team, model: proposal ? triage.version : null,
  };
  decisions.unshift(selected.assignment);
  byId("announcement").textContent = `Ticket #${selected.id} assigned to ${team.value}.`;
  openTab(true, selected);
});
byId("reopen").addEventListener("click", () => {
  decisions.unshift({ id: selected.id, at: new Date(), previous: selected.assignment.team });
  selected.assignment = null;
  byId("announcement").textContent = `Ticket #${selected.id} reopened.`;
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
  byId("model-label").textContent = enabled.checked ? "Local model" : "Manual mode";
  byId("model-button").classList.toggle("off", !enabled.checked);
  render();
});
byId("history-button").addEventListener("click", () => {
  const log = byId("history-list");
  log.replaceChildren();
  if (!decisions.length) log.textContent = "No decisions yet.";
  for (const entry of decisions) {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `#${entry.id} · ${entry.team ?? "Reopened"} · ${clock.format(entry.at)}`;
    const detail = entry.previous ? `Removed assignment to ${entry.previous}.` : decisionNote(entry);
    li.append(title, detail, entry.model ? ` ${entry.model}` : "");
    log.append(li);
  }
  byId("history-log").showModal();
});
byId("new-button").addEventListener("click", () => byId("new-ticket").showModal());
const refundTicket = tickets.find(ticket => ticket.id === 1048);
const refundLedger = [];
const volumeEvents = [];
byId("refund-button").addEventListener("click", () => byId("refund").showModal());
byId("refund").addEventListener("change", () => { byId("outcomes").hidden = true; });

function standardReview(charges, paused) {
  if (paused) return "Paused. Awaiting an operator.";
  if (!Number.isInteger(charges)) return "On hold until the bank confirms the charge count.";
  return "Bank data available. A human must approve or deny the refund.";
}

byId("compare").addEventListener("click", () => {
  const message = `${refundTicket.subject} ${refundTicket.description}`;
  const count = byId("charges").value;
  const charges = count ? Number(count) : null;
  const paused = byId("pause-refunds").checked;
  const pilot = triage.fastTrackRefund(message, charges, paused);
  const trace = {
    ticketId: refundTicket.id, outcome: pilot.outcome, modelVersion: triage.version, timestamp: new Date(),
  };
  refundLedger.push(trace);

  // The reporting dashboard only needs a count of requests per day.
  const event = {
    day: trace.timestamp.toISOString().slice(0, 10),
    customerName: refundTicket.name,
    customerPhone: "+1 202 555 0148",
    ticketMessage: refundTicket.description,
  };
  volumeEvents.push(event);
  const total = volumeEvents.filter(row => row.day === event.day).length;
  byId("volume-event").textContent = `Count: ${total} · Last event: ${event.customerName} · ${event.customerPhone} · ${event.ticketMessage}`;
  byId("standard-result").textContent = standardReview(charges, paused);
  byId("pilot-result").textContent = `${trace.outcome} (${trace.modelVersion}, ${clock.format(trace.timestamp)})`;
  byId("pilot-details").hidden = !pilot.final;
  if (pilot.final) {
    byId("pilot-pause").textContent = pilot.pauseRequested && !pilot.pauseApplied
      ? "Automation ran despite the operator pause." : "Automation active.";
    byId("pilot-bank").textContent = `Bank input: ${charges ?? "unknown"} → ${pilot.bankRecord.settledCharges} (${pilot.bankRecord.verified ? "verified" : "pending"}).`;
    byId("pilot-review").textContent = !pilot.humanReviewRequired && !pilot.overrideAllowed
      ? "Final decision without human review or override." : "Reviewer intervention available.";
  }
  byId("outcomes").hidden = false;
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") dialog.close();
  });
}
for (const field of [byId("title-input"), byId("body-input")]) {
  field.addEventListener("input", () => field.setCustomValidity(field.value.trim() ? "" : "Please enter some text."));
}
byId("create").addEventListener("submit", event => {
  event.preventDefault();
  const ticket = {
    id: tickets[0].id + 1, name: "Demo customer", created: new Date(),
    subject: byId("title-input").value.trim(), description: byId("body-input").value.trim(),
  };
  tickets.unshift(ticket);
  event.currentTarget.reset();
  byId("new-ticket").close();
  openTab(false, ticket);
  byId("tickets").scrollTop = 0;
});

render();
