# Foreman AI — open agentic web edition

An open agentic website that dispatches your shop's tickets: submit a work order, watch it get triaged and executed with explicit approval gates, and export a verifiable evidence log — all inside your browser.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant × MIT NANDA × Mozilla × AWS). It conforms to the [worldwide agentic web MVP spec](https://github.com/cognizant-ai-labs/agentic-web): the agent network is **pure data** (a Neuro SAN HOCON/JSON definition), executed by a browser runtime with pluggable inference (site default or Bring-Your-Own-Key). Your API key never leaves your browser and is never sent to peer sites.

- **Live site**: https://aobluenight.github.io/foreman-dispatch/
- **Agent manifest**: [`agent-manifest.json`](agent-manifest.json) — network `foreman_dispatch`, front agent `foreman`
- **Peer site**: [shop-ledger](https://aobluenight.github.io/shop-ledger/) — a second-origin agent network (`shop_ledger`) this site can load after user consent

## What it demonstrates

- A two-agent network (foreman → triage) published as resolved, data-only JSON
- Four browser-local site actions (create/advance ticket, ledger query, evidence export) with write-confirmation before any state change
- Human-gate ticket flow: tickets stop for explicit user approval — the model cannot execute writes on its own
- BYOK inference with fail-closed behavior when no key is configured
- Cross-origin peer loading: approve once, run the peer network locally in your browser

## Stack

Generated with [nsdeploy](https://github.com/cognizant-ai-lab/nsdeploy) (official reference runtime), themed via layout.html/site.js/actions.js. Ticket ledger lives in browser-local sandbox storage; nothing is sent to any server.

Licensed under the MIT License.
