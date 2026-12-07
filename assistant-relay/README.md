# MINFin Assistant relay

The Assistant page cannot hold an API key, so it sends each question to a small relay.
The relay adds the knowledge file and the key, calls the model and returns the answer.
It runs as a free Cloudflare Worker and keeps no record of conversations.

This folder is not published with the website. It is kept here so the relay code has a home.

## Files

- `worker.js` is the relay. Paste it into the Worker's "Edit code" screen in Cloudflare and deploy.
- `wrangler.toml` lists the settings, for people who deploy from a terminal.

## Settings, under the Worker's Variables and Secrets

| Name | Type | Value |
| --- | --- | --- |
| `API_URL` | Text | The provider's OpenAI-compatible chat completions address |
| `MODEL` | Text | The model name |
| `KNOWLEDGE_URL` | Text | The address of `assets/assistant/knowledge.md` on the live site |
| `ALLOWED_ORIGINS` | Text | The site addresses allowed to use the relay, separated by commas, no spaces |
| `API_KEY` | Secret | The provider's key |
| `FALLBACK_MODEL` | Text, optional | A second model to use when the first is unavailable or over its limit |
| `REASONING_EFFORT` | Text, optional | For example `low`. Leave unset unless the provider supports it |
| `KNOWLEDGE_BUDGET_CHARS` | Text, optional | For example `60000`. Sends only the parts of the knowledge file that match each question, about a quarter of it. Useful for workshops where many people ask at once. Leave unset to send the whole file |
| `LOG_QUESTIONS` | Text, optional | `1` writes each question, without the visitor's address or the answer, to the Worker's logs. If turned on, add a `data-note` to the chat box saying questions are recorded anonymously |

## What the assistant knows

Everything it knows is in `assets/assistant/knowledge.md`. Edit that file to change its answers.
The relay re-reads the file every five minutes.
