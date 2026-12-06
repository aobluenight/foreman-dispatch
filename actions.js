// Foreman AI site actions — browser-local handlers (demo sandbox).
// Registered via the nsdeploy action adapter interface (docs/actions.md).
// All ticket data lives in this visitor's browser localStorage under the
// "ns_foreman_" prefix. Nothing is sent to any server. Ticket content is
// English demo fiction. The evidence log is append-only JSONL.

const TICKETS_KEY = "ns_foreman_tickets";
const EVIDENCE_KEY = "ns_foreman_evidence";

function nowIso() {
  return new Date().toISOString();
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function appendEvidence(entry) {
  const log = readJson(EVIDENCE_KEY, []);
  log.push({ ts: nowIso(), ...entry });
  writeJson(EVIDENCE_KEY, log);
  return entry;
}

function nextTicketId(tickets) {
  const seq = tickets.reduce((max, t) => Math.max(max, t.seq || 0), 0) + 1;
  return { id: `TK-${String(seq).padStart(4, "0")}`, seq };
}

const TICKET_STATES = ["ready", "executing", "done"];

function validTransition(from, to) {
  if (from === "ready" && to === "executing") return true;
  if (from === "executing" && to === "done") return true;
  return false;
}

export function registerActions(actions) {
  // 1. create_ticket — WRITE (runtime confirmation required)
  actions.register({
    name: "create_ticket",
    description: "Create a demo work-order ticket on this visitor's browser ledger (sandboxed localStorage, nothing leaves the browser).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 3, maxLength: 120, title: "Ticket title" },
        details: { type: "string", maxLength: 1000, title: "What needs to be done" },
        priority: { type: "string", enum: ["low", "normal", "high"], title: "Priority" }
      },
      required: ["title", "priority"]
    },
    effect: "write",
    availability: "local-only",
    async execute({ title, details, priority }) {
      const tickets = readJson(TICKETS_KEY, []);
      const { id, seq } = nextTicketId(tickets);
      const ticket = {
        seq,
        id,
        title,
        details: details || "",
        priority,
        state: "ready",
        created_at: nowIso(),
        updated_at: nowIso()
      };
      tickets.push(ticket);
      writeJson(TICKETS_KEY, tickets);
      const evidence = appendEvidence({
        actor: "visitor",
        action: "create_ticket",
        ticket_id: id,
        from_state: null,
        to_state: "ready",
        title
      });
      return {
        created: true,
        ticket,
        ledger_size: tickets.length,
        evidence_entry: evidence,
        demo: true
      };
    }
  });

  // 2. advance_ticket — WRITE (runtime confirmation required; human gate on executing -> done)
  actions.register({
    name: "advance_ticket",
    description: "Advance a demo ticket along its state machine (ready -> executing -> done). Moving to 'done' is the human gate and requires an approval note.",
    inputSchema: {
      type: "object",
      properties: {
        ticket_id: { type: "string", title: "Ticket ID (e.g. TK-0001)" },
        next_state: { type: "string", enum: ["executing", "done"], title: "Next state" },
        approval_note: { type: "string", maxLength: 500, title: "Approval note (required for executing -> done)" }
      },
      required: ["ticket_id", "next_state"]
    },
    effect: "write",
    availability: "local-only",
    async execute({ ticket_id, next_state, approval_note }) {
      const tickets = readJson(TICKETS_KEY, []);
      const ticket = tickets.find((t) => t.id === ticket_id);
      if (!ticket) {
        throw new Error(`Ticket ${ticket_id} not found in this browser's ledger.`);
      }
      if (!validTransition(ticket.state, next_state)) {
        throw new Error(
          `Invalid transition ${ticket.state} -> ${next_state}. Allowed: ready -> executing, executing -> done. ` +
          "Human gate: executing -> done requires explicit visitor approval."
        );
      }
      if (next_state === "done" && (!approval_note || approval_note.trim().length === 0)) {
        throw new Error("Human gate: an approval_note is required to move a ticket to done.");
      }
      const from_state = ticket.state;
      ticket.state = next_state;
      ticket.updated_at = nowIso();
      if (next_state === "done") ticket.approval_note = approval_note.trim();
      writeJson(TICKETS_KEY, tickets);
      const evidence = appendEvidence({
        actor: "visitor",
        action: "advance_ticket",
        ticket_id,
        from_state,
        to_state: next_state,
        approved_by_human: next_state === "done"
      });
      return {
        advanced: true,
        ticket_id,
        from_state,
        to_state: next_state,
        human_gate_passed: next_state === "done",
        evidence_entry: evidence,
        demo: true
      };
    }
  });

  // 3. ledger_query — READ-ONLY
  actions.register({
    name: "ledger_query",
    description: "Read-only query of this visitor's demo ticket ledger (browser sandbox).",
    inputSchema: {
      type: "object",
      properties: {
        ticket_id: { type: "string", title: "Ticket ID (optional)" },
        state: { type: "string", enum: ["ready", "executing", "done"], title: "Filter by state (optional)" }
      },
      required: []
    },
    effect: "read",
    availability: "local-only",
    async execute({ ticket_id, state }) {
      let tickets = readJson(TICKETS_KEY, []);
      const total = tickets.length;
      if (ticket_id) tickets = tickets.filter((t) => t.id === ticket_id);
      if (state) tickets = tickets.filter((t) => t.state === state);
      return {
        matched: tickets.length,
        total_in_ledger: total,
        tickets,
        demo: true
      };
    }
  });

  // 4. evidence_export — READ-ONLY (exports evidence_log.jsonl)
  actions.register({
    name: "evidence_export",
    description: "Read-only export of the append-only evidence log as evidence_log.jsonl (downloaded in this browser).",
    inputSchema: { type: "object", properties: {}, required: [] },
    effect: "read",
    availability: "local-only",
    async execute() {
      const log = readJson(EVIDENCE_KEY, []);
      const jsonl = log.map((entry) => JSON.stringify(entry)).join("\n");
      try {
        const blob = new Blob([jsonl ? jsonl + "\n" : ""], { type: "application/x-ndjson" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "evidence_log.jsonl";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch (err) {
        // Plain-HTTP or restricted context: still return the log inline.
      }
      return {
        entries: log.length,
        log: log,
        download: "evidence_log.jsonl",
        demo: true
      };
    }
  });
}
