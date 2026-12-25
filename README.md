# Count the Backers

[Interactive demo](https://count-the-backers-kyuminkim.vercel.app/) · [English pitch](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/count-the-backers/blob/873d04a28c0d6f9af6809d7858f26d28f2544cd3/contracts/Backers.sol) · [Release checks](deployments/release.json)

**Twenty wallets. One endorsement changes the launch.**

[Replay the vote](https://count-the-backers-kyuminkim.vercel.app/) · [English pitch script](media/script.en.md) · [Video status](submission/links.json) · [Flap Portal call](https://github.com/openai-lover/count-the-backers/blob/e097ffa8d86cbbaf7b33be0e5511b076b9bd3af0/contracts/Backers.sol#L149-L190)

1. Choose **Replay the final endorsement**. A and B have the same funding. Watch the last mark.
2. Open **Inspect evidence** to trace the pool in A and principal refunds in B.
3. Compare C’s fixed pool share with its creation floor. Try **Test a missing quote** to see how uncertainty is handled.

The public site is a 22-second replay with no wallet prompts. It shows recorded contract execution on a **local fork of BSC testnet** with synthetic balances and membership. The project has created no public token or pool. No money is collected.

## What the public testnet verified

At [block 150524566](https://testnet.bscscan.com/block/150524566), **14 of 14 Flap Portal previews** matched the integer model. They included the two equal-funding plans and 12 checks at and within one wei of the creation and graduation thresholds. The Portal registry returned no public factory for any of the three local launcher addresses. Pool creation and refunds took place only on the separate fork.

[Testnet methods and limits](evidence/testnet/README.md) · [Raw RPC observations](evidence/testnet/observed.json) · [Offline checks](tests/public-rpc.test.ts)

## A club's first shared edition

An artist club wants evidence that enough different members actually back a release. An account tally gives one member with two wallets a second voice. Publishing the club roster next to payment addresses would expose private affiliations. A Semaphore proof establishes membership without naming the enrolled commitment. The launcher accepts a credential and wallet once each, then calls Flap to create and fund the pool under the agreed terms. All funders retain a claim regardless of their endorsement.

| Round | Distinct credentials | Pool share | Observed on the fork |
| --- | --- | --- | --- |
| A | 15 | 50% | Created a new pool. The 20 wallets each claimed 25,000 tokens. |
| B | 14 | 50% | A fresh, valid proof reused a credential. The launcher rejected it and returned all 20 deposits through separate claims. |
| C | 15 | 25% | Flap rejected the launch below its creation floor. A retry also failed. After expiry, 20 principal refunds succeeded. |

The illustration rounds the total to 2,000 units. The [Portal snapshot](evidence/public/chain.json) quotes $600 per test BNB. Each simulated deposit was 166,666,666,666,666,666 wei. The exact quote for all 20 was 1,999,999,999,999,999,992,000 in USD WAD. At a 1× multiplier, 50% in the pool requires $1,500 to create and $3,000 to graduate. Round C requires $3,000 to create. Prices and floors may change.

## Reproduce

Use a POSIX shell and Node 22.12 or newer. The measured environment used Node 25.9.0, npm 11.12.1 and macOS arm64. Foundry 1.7.1 is in the lockfile. Forge may fetch Solidity 0.8.26 on first use. No personal keys are required.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run verify:case
npm run verify:testnet
npm run build
npm run preview -- --host 127.0.0.1
```

The build produces a static `dist/` directory. Stop preview before continuing. Lint checks Solidity formatting for project code. Tests run the local model checks and compile contracts. CI excludes remote RPC checks.

```sh
npm run verify:fork
```

This command reads chain 97, checks [block 150518514](https://testnet.bscscan.com/block/150518514) before and after replay and fingerprints the Portal and implementation. Export `BSC_TESTNET_RPC_URL` for a different archive node. The default is in [.env.example](.env.example). [The integration test](tests/Club.t.sol) executes all three cases, including real proof verification and Portal calls. Foundry simulates senders, balances and time. One test contains many separate calls. Aggregate harness gas is unsuitable for estimating a user's fee. Malformed records are rejected. Missing evidence or a failed reproduction is inconclusive. Public transactions remain unverified.

## Where the privacy boundary sits

- A real club would set a cutoff before announcement, require two independent approvers, issue one credential per member and allow appeals before freezing the root. These controls are policy assumptions. The demo uses 20 synthetic identities with no independent issuer.
- [The isolated Node prover](scripts/proofs.mjs) creates ephemeral identities and sorts their commitments numerically. The entire set is in [the fixture](fixtures/proofs.json). No credential secrets or member lookup service are needed for verification. The browser is a viewer. Device-side enrollment and proving in a browser worker remain future work.
- The launcher snapshots the group, verifier, root, round and deadlines. The scope is the integer Keccak digest of ABI-encoded `("ctb/1", uint256(97), launcher)`. The message binds `(bytes32 round, address fundedWallet, "endorse")`. The contract requires the actual funded sender. [The verifier](scripts/verify.ts) reconstructs the commitment tree, factory, launcher addresses and all 48 proofs including the ABI payload used by Solidity.
- In B, two different wallet messages produce valid proofs with the same scope-specific nullifier. The second endorsement is rejected **after** verification. A different credential for the same wallet also fails. The check and accounting changes are atomic. Launchers have separate scopes.
- Addresses, amounts, transaction timing, participation and duplicate signals remain public. Credential sharing, issuer collusion, small groups and wallet reuse weaken privacy. The result counts distinct credentials. It cannot establish unique people or organic demand.

## Why the Portal is essential

The [factory and launcher](contracts/Backers.sol) use the [Flap base contracts](https://github.com/flap-sh/FlapPoolLaunchVaultExample/tree/29334f689774f6b3a39720b3fc802ab0d6a61718/src/flap). The factory accepts calls only from the Portal. It rejects upgrades and repeated creator-round pairs. The launcher locks its salt using a separate simulated fee of 0.005 test BNB. Only fixed native deposits are supported. The pool share, supply, tax rates, deadlines and reserve cannot be repriced by an admin.

After funding, endorsement and close, anyone can launch an eligible round before expiry. The [Portal](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000) receives the recorded raise with no additional creator buy. It handles token creation, liquidity and explicit distribution in one call. The strategy accepts a single callback from the Portal while launching, pulls the exact reserve and checks the returned token and pool. The example fixes buy and sell tax parameters at 300 and 500 basis points for 30 days, with a one-day anti-farmer setting. Claims in the tested path delivered the exact quota. Later trading costs and real gas are outside this example.

[Registration and settlement assertions](tests/Club.t.sol) match the Portal emitter and `FlapNewLauncherCreated`, `getLauncher`, `FlapDirectLaunched` with the recognized schema, `getLaunchToken` and `FlapDistributionInitialized`. A’s pool emitted a Mint for 500,000 tokens and the full native raise. LP issuance to the dead address matched its ending balance of 1,290,994,448,735,805,624,811 raw units. No graduation event appeared. Round C returned the exact `LaunchLiquidityTooLow` error and operands. On expiry anyone can unlock principal without another Portal call. Tests also exercise a refusing recipient, its later retry and duplicate claims.

Flap's [launch guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/build-on-pool-launch), [event guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/build-an-indexer) and [mechanism](https://docs.flap.sh/en/flap/v2/developers/pool-launch/basic-and-mechanism) inform the integration. The external Portal remains upgradeable. A new factory must recheck live permissions, versions and quotes before any public deployment. The fork establishes behavior only at the pinned state. This is an unaudited prototype.

## Measurements

- [Model](tests/local.test.ts) checked 144,024 synthetic combinations and minimum-unit boundaries against an independent formula. The model includes hypothetical 80% pool shares and 0.5× multipliers. The contract supports only 25% and 50%.
- [Proof timings](evidence/public/prover.json) cover 48/48 valid proofs on a synthetic roster. Resolving depth-five circuit artifacts took 1,357.5 ms. First generation took 349.3 ms. The next 47 median was 160.8 ms and p95 was 209.2 ms. Verification has separate per-proof samples. The [Semaphore SDK](https://docs.semaphore.pse.dev/guides/proofs) is 4.14.5 with 4.13.0 artifacts. Use `node scripts/proofs.mjs` only in a disposable copy to replace randomized fixtures.
- [Public quote reads](evidence/public/rpc.json) succeeded 31/31 times. First 47.4 ms, then 30 warm calls with median 49.4 ms and p95 66.2 ms. `node scripts/read-latency.mjs` repeats these calls. `npm run probe` overwrites the snapshot with new state. Keep those experiments separate from the pinned replay.
- [Browser feedback](evidence/browser/README.md) succeeded on 30/30 clicks. First 47.6 ms, median 31.2 ms, p95 31.9 ms. Physical phones, wallet wait and confirmation delays remain unmeasured. See the [manifest](evidence/public/manifest.json) and [recheck](evidence/public/recheck.txt).

## Credits

KYUMIN KIM, solo project assisted by OpenAI Codex on implementation, tests, interface and documentation. See [prior work](PREEXISTING.md) and [review](review/decisions.md). Solidity files carry MIT headers. Flap's interfaces and bases in `src/flap/` retain attribution. Semaphore, OpenZeppelin and Solady retain their own terms. Archivo and Archivo Narrow licenses are included in `public/`.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The signed-out checks in the release record cover a browser demonstration and playback. They cannot establish live settlement, sponsor approval or acceptance by the event. To reproduce the web release, check out the source commit recorded there, install with npm ci, run npm run build and copy media/pitch.mp4, media/captions.en.srt and media/thumbnail.png into dist. Serve dist over HTTPS with the repository's headers when provided. Keep the prior build for rollback.
