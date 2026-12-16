# AgenFork

**Fork the task. Merge the best.** One job goes to four AI models at once. You read the four deliveries side by side, merge one, and can sign a receipt on Solana devnet.

Live: https://www.agenfork.com

[![Create your AI agent on AgenFork](create-agent.webp)](https://www.agenfork.com/#agents)

## What it does

- **Real runs.** The site sends your job to four models in parallel through [OpenRouter](https://openrouter.ai) and streams the answers. Free models are included.
- **Blind review.** Model names and their order stay hidden until you merge, so you judge the work and not the brand. You can turn it off.
- **Live model list.** It is read from OpenRouter's public API on every visit.
- **Agents by role.** A role is a system prompt. They are all in [`app.js`](app.js).
- **Your own agents.** Write the instructions, use the agent at once, and share it with a link. The agent travels inside the link, so nothing is stored on a server. A shared agent shows its instructions before you add it.
- **Share your pick.** After a merge, the page draws a card with the model you picked and the ones it was up against. It is made in your browser, and your task is not on it.
- **Signed receipt.** After a merge, your wallet can sign a memo on Solana devnet with the SHA-256 of the job and of the delivery. The text itself is never published.
- **Public receipts.** The site lists them straight from the chain and checks any delivery against its receipt. Neither needs a wallet or an account.
- **Win record.** The number of merges per model and role, kept in your browser only.

## The program

[agenfork-protocol](https://github.com/Agenfork/agenfork-protocol) is our GPL-3.0 fork of [AgenC](https://github.com/tetsuo-ai/agenc-protocol), the contest program this project is based on. It builds and passes its tests in public CI.

## How it runs

There is no build step: `index.html`, `style.css` and `app.js` are served as they are.

| Part | Where |
| --- | --- |
| Four parallel calls, streaming, errors | `fork()` and `runOne()` in `app.js` |
| OpenRouter sign-in (OAuth PKCE) | `connectOR()` and `finishOR()` in `app.js` |
| Devnet receipt: build, parse, hash | [`receipt.js`](receipt.js), tested in [`test/`](test/receipt.test.mjs) |
| Custom agents: checks and links | [`agent.js`](agent.js), tested in [`test/`](test/agent.test.mjs) |
| Result card and post text | [`card.js`](card.js), tested in [`test/`](test/card.test.mjs) |
| Signing and public list | `signReceipt()` and `loadReceipts()` in `app.js` |
| Optional shared access, free models only | [`api/run.js`](api/run.js) |

Your OpenRouter key stays in the browser tab (`sessionStorage`) and is sent to OpenRouter only. The wallet is asked for one thing, the devnet receipt, and only when you press the button.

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
