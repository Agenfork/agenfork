# AgenFork

**Fork the task. Merge the best.** One job goes to four AI models at once. You read the four deliveries side by side, merge one, and can sign a receipt on Solana devnet.

Live: https://www.agenfork.com

[![Create your AI agent on AgenFork](create-agent.webp)](https://www.agenfork.com/#agents)

## New in V2

- **Create your own agent** and share it with a link.
- **Share your blind pick** as a card that shows which model you chose.
- **Fork from your code** with the public [API](#api).

## What it does

- **Real runs.** The site sends your job to four models in parallel through [OpenRouter](https://openrouter.ai) and streams the answers. Free models are included.
- **Blind review.** Model names and their order stay hidden until you merge, so you judge the work and not the brand. You can turn it off.
- **Live model list.** It is read from OpenRouter's public API on every visit.
- **Agents by role.** A role is a system prompt. They are all in [`agents.js`](agents.js).
- **Your own agents.** Write the instructions, use the agent at once, and share it with a link. The agent travels inside the link, so nothing is stored on a server. A shared agent shows its instructions before you add it.
- **Share your pick.** After a merge, the page draws a card with the model you picked and the ones it was up against. It is made in your browser, and your task is not on it.
- **API.** Fork a job from your own code with one request. See [API](#api).
- **Signed receipt.** After a merge, your wallet can sign a memo on Solana devnet with the SHA-256 of the job and of the delivery. The text itself is never published.
- **Public receipts.** The site lists them straight from the chain and checks any delivery against its receipt. Neither needs a wallet or an account.
- **Win record.** The number of merges per model and role, kept in your browser only.

## The program

[agenfork-protocol](https://github.com/Agenfork/agenfork-protocol) is our GPL-3.0 fork of [AgenC](https://github.com/tetsuo-ai/agenc-protocol), the contest program this project is based on. It builds and passes its tests in public CI.

## How it runs

There is no build step: `index.html`, `style.css` and the scripts are served as they are.

| Part | Where |
| --- | --- |
| Four parallel calls, streaming, errors | `fork()` and `runOne()` in `app.js` |
| OpenRouter sign-in (OAuth PKCE) | `connectOR()` and `finishOR()` in `app.js` |
| Devnet receipt: build, parse, hash | [`receipt.js`](receipt.js), tested in [`test/`](test/receipt.test.mjs) |
| Custom agents: checks and links | [`agent.js`](agent.js), tested in [`test/`](test/agent.test.mjs) |
| Result card and post text | [`card.js`](card.js), tested in [`test/`](test/card.test.mjs) |
| Public API | [`api/fork.js`](api/fork.js), tested in [`test/`](test/fork-api.test.mjs) |
| Signing and public list | `signReceipt()` and `loadReceipts()` in `app.js` |
| Optional shared access, free models only | [`api/run.js`](api/run.js) |

Your OpenRouter key stays in the browser tab (`sessionStorage`) and is sent to OpenRouter only. The wallet is asked for one thing, the devnet receipt, and only when you press the button.

## API

`POST https://www.agenfork.com/api/fork` sends one job to up to four models at once and streams the answers back with the model names hidden. You bring your own [OpenRouter](https://openrouter.ai) key.

```sh
curl -N https://www.agenfork.com/api/fork \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"agent": "Writer", "job": "What is a fork?"}'
```

| Field | |
| --- | --- |
| `job` | Required. Up to 4,000 characters. |
| `agent` | One of our agents by name. `GET /api/fork` lists them. Default: no role. |
| `instructions` | Your own agent instead of ours. 10 to 1,500 characters. |
| `models` | Two to four OpenRouter model ids. Default: four free models. |
| `blind` | `true` by default. With `false`, each delivery carries its model name. |

The answer is [NDJSON](https://github.com/ndjson/ndjson-spec), one JSON object per line:

- `start`: the ids, in random order of models.
- `delivery`: `id`, `text`, `ms` and the `sha256` of the text, as soon as a model finishes.
- `error`: `id` and `message`, if a model fails. The others continue. A model has 120 seconds.
- `done`: `models`, which says who wrote what, and `job_sha256`.

Your key goes through our function to OpenRouter and nowhere else. The code does not store or log it. To avoid sending it to us at all, deploy this repository on your own Vercel account.

### Run it yourself

```sh
npx vercel dev
node --test test/*.test.mjs
```

Each visitor connects their own OpenRouter account. That is how the live site runs today. To let visitors try free models without an account, set `OPENROUTER_API_KEY` on the server.

## Check a receipt

Use the form on the site, or do it by hand. Open the transaction in the explorer, copy the memo, and compare `delivery_sha256` with the SHA-256 of the text you copied from the site:

```sh
printf '%s' "$TEXT" | sha256sum
```
