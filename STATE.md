# SUBMITTED · Count the Backers

## Judge walkthrough · 26 December 2026

Verify with public RPC checks 48 recorded Semaphore proofs in the browser and reads Flap Portal previews. A and C both have 15 votes, but only A meets the creation floor. In a separate BSC testnet fork experiment, fresh browser proofs led to 20 claims and 40 refunds. Members and balances are synthetic. No public sale.

[Open the interactive check](https://count-the-backers-kyuminkim.vercel.app/) · [Watch the new pitch](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [Verification capture](media/capture.json)

## Previous submission record

2026-12-25 UTC · Flap · KYUMIN KIM

[Website](https://count-the-backers-kyuminkim.vercel.app/) · [Pitch](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [X post](https://x.com/AlphaGgang/status/2136670850485244117) · [Event](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon)

HackQuest confirmed [Count the Backers](https://www.hackquest.io/ko/projects/Count-the-Backers) in the Flap track of BNB Privacy Hackathon on 25 December 2026 at 16:04 UTC. The refreshed dashboard listed the entry. We reopened it and verified both track selections and all four URLs. Judging eligibility is unconfirmed.

All 14 public Portal previews matched the model, including 12 boundary cases. The local BSC testnet fork produced one successful launch and two refund rounds with synthetic funds and memberships. [Testnet evidence](evidence/testnet/README.md).

See [form fields](submission/form.en.md), [actual links](submission/links.json), [event requirements](submission/requirements.md) and [published app checks](deployments/release.json). No public chain write or real payment. The announced deadline is 2027-01-15 23:59 UTC.

## Earlier development notes


2026-12-25 10:44 UTC · 21 days 13 hours until the published cutoff.

[Source](https://github.com/openai-lover/count-the-backers) · [App](https://count-the-backers-kyuminkim.vercel.app/) · [Link status](submission/links.json) · [Event](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon)

Last verified implementation `70b3886d11192f640417535367721048e8f2b505`. [Recorded recheck](evidence/public/recheck.txt) and [manifest](evidence/public/manifest.json) identify the reproducible scope. The web replay is public. The three launcher scenarios and real Semaphore verification passed locally on a historical fork. Public registration, a live Portal call, independent member issuance and public claims remain unverified. The replay cannot collect funds.

Resume with `npm run verify:fork` after a clean installation if chain reproduction is needed. Inspect the current deployment, linked media, X post and event account before any publication or submission. A null link means no confirmed URL at this checkpoint. No final receipt verified.
