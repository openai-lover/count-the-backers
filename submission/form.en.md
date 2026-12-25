# Count the Backers

## HackQuest entry fields

BNB Privacy Hackathon · BLOCKED · 2026-12-25 UTC

Project — Count the Backers

Prize track — Flap

Codebase URL — https://github.com/openai-lover/count-the-backers

App website URL — https://count-the-backers-kyuminkim.vercel.app/

URL of your X post introducing the product — https://x.com/bakincoin/status/2136419965679153447

Video pitch URL — https://count-the-backers-kyuminkim.vercel.app/pitch.mp4

Custom Track — Flap

HackQuest registration was visible. Creating this independent project returned “Failed to create project”. No event submission was confirmed. The cause and reset schedule are unknown. Check the dashboard before retrying.

All 14 public Portal previews matched the model, including 12 boundary cases. The local BSC testnet fork produced one successful launch and two refund rounds with synthetic funds and memberships. [Testnet evidence](../evidence/testnet/README.md).

## Supporting project description

**Track** — Flap

**Tagline** — Twenty wallets. One endorsement changes the launch.

## Short description

Count the Backers separates deposits from private club endorsements. Two equally funded rounds close differently. A third clears the vote but misses Flap’s creation floor. Follow the pool launch and individual refunds on a BNB Smart Chain testnet fork.

## The problem

An artist club wants broad support for its first shared edition. Twenty deposits alone tell the club little about how many members approved the launch. Matching payment addresses to a published membership list would expose affiliations.

## How it works

Twenty fixed deposits and 15 distinct credentials are required. Semaphore proves membership in a frozen commitment tree. Each endorsement binds the round, action and funding wallet. A launcher-specific nullifier prevents the same credential from voting again.

In A, Flap Pool Launch creates the token, funds the DEX pair and delegates the remaining supply to an explicit strategy. In B, a fresh valid proof from another wallet repeats a credential. The count stalls at 14 and everyone can reclaim principal. C has 15 votes, but allocating only 25% to the pool raises the creation floor. After two rejected launch attempts, expiry opens refunds without an administrator.

## Try it

1. Replay the final endorsement in A and B.
2. Inspect the registered launchers, A’s pool and B’s principal claims.
3. Compare C’s fixed share with its floor and test an unavailable quote.

## Evidence and limits

Forty-eight real proofs, synthetic balances, local Portal execution and 144,024 model cases are documented separately. The three local rounds completed 20 quota claims and 40 principal refunds. No public sale or launch occurred. Wallets, quantities and timing remain public. Distinct credentials do not establish unique people. Independent membership administration remains untested.

## Team and contribution

KYUMIN KIM, solo. Original contributions include the fixed club policy, endorsement accounting, launcher and distribution logic, claim paths, tests and replay. OpenAI Codex assisted with development, design, documentation and verification. Solidity files carry MIT headers. Flap base contracts, Semaphore dependencies and Archivo fonts retain their respective notices.

[Demo](https://count-the-backers-kyuminkim.vercel.app/) · [Source](https://github.com/openai-lover/count-the-backers) · [Verified URL fields](links.json)

## Review links

[Website](https://count-the-backers-kyuminkim.vercel.app/) · [Pitch](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [Source](https://github.com/openai-lover/count-the-backers) · [Verification](https://github.com/openai-lover/count-the-backers/blob/main/submission/requirements.md)

OpenAI tools assisted with implementation and media.
