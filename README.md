# Count the Backers

One member tries to vote from two wallets. A club needs 15 different member credentials and enough liquidity to open a Flap pool.

[Try the app](https://count-the-backers-kyuminkim.vercel.app/) · [Watch the English demo](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [Read the captions](media/captions.en.srt) · [Check the files](deployments/walkthrough.json)

## Interactive edition

Try the last vote, compare cards, change the pool share and select Check Flap.

Check Flap generates 16 new proofs in the browser and reads two Portal previews. We observed floors of $1,500 and $3,000. A separate BSC testnet fork produced 20 claims and 40 refunds. Cards and funds are synthetic. Membership issuance still matters. No public sale took place.

[Film and reproduction](media/README.md) · [Browser capture](media/capture.json) · [Media checks](media/qc.json) · [Submission links](submission/links.json)

## Technical record

The notes below preserve earlier experiments and their limitations. Some controls had different names in those builds. Use the interactive edition above for the current walkthrough.

## Earlier browser test

Prove & check Flap makes 16 fresh Semaphore proofs in your browser. The same member with a different wallet leaves the vote at 14. A new member brings it to 15. Live Portal previews put the creation floors at $1,500 and $3,000 for the same deposits. Members and funds are synthetic. A separate BSC testnet fork produced 20 claims and 40 refunds. No public sale.

## Trial notes · 26 December 2026

**Prove & check Flap** generates 16 fresh Semaphore proofs in your browser. One member tries a second wallet and the count stays at 14. A new member makes 15. With the same deposits, only the 50% pool clears Flap’s creation floor. In a separate BSC testnet fork experiment, fresh browser proofs led to 20 claims and 40 refunds. Members and balances are synthetic. No public sale.


[Interactive demo](https://count-the-backers-kyuminkim.vercel.app/) · [English pitch](https://count-the-backers-kyuminkim.vercel.app/pitch.mp4) · [Sponsor integration](https://github.com/openai-lover/count-the-backers/blob/873d04a28c0d6f9af6809d7858f26d28f2544cd3/contracts/Backers.sol) · [Release checks](deployments/release.json)

**Twenty wallets. One endorsement changes the launch.**

[Replay the vote](https://count-the-backers-kyuminkim.vercel.app/) · [English pitch script](media/script.en.md) · [Video status](submission/links.json) · [Flap Portal call](https://github.com/openai-lover/count-the-backers/blob/e097ffa8d86cbbaf7b33be0e5511b076b9bd3af0/contracts/Backers.sol#L149-L190)

1. Choose **Replay the final endorsement**. A and B have the same funding. Watch the last mark.
2. Open **Inspect evidence** to trace the pool in A and principal refunds in B.
3. Compare C’s fixed pool share with its creation floor. Try **Test a missing quote** to see how uncertainty is handled.

The default view is a 22-second replay with no wallet prompts. It shows recorded contract execution on a **local fork of BSC testnet** with synthetic balances and membership. The project has created no public token or pool. No money is collected.

## Try a new group in the browser

Select **Prove & check Flap** over HTTPS or localhost. [The browser](src/fresh.ts) creates 20 synthetic identities and a new group for a separate test launcher. The first 14 endorsements count. The fifteenth proof uses another simulated wallet and a different message, but the same member produces the same nullifier for this launch. That valid proof adds no vote. A new member supplies the sixteenth proof and raises the count to 15. All sixteen proofs are verified. The new group exists only in this page. No identity, proof or membership data goes to the RPC.

The 14-vote outcome must be refundable under both plans. At 15, the browser checks both decisions against Flap’s returned creation floors. Without the Flap response, a vote tally alone cannot establish that either plan qualifies. This compares two possible plans before a launch. Live approvals would belong to one fixed launch. A group credential measures membership and does not establish a unique person.

The two locally served [WASM](public/semaphore-5.wasm) and [proving](public/semaphore-5.zkey) files are public Semaphore circuit artifacts, depth 5, version 4.13.0. They contain no member or wallet secrets. The browser checks both against the prior [SHA-256 manifest](evidence/public/prover.json) before use. The result is incomplete if either file fails.

In [a Chrome run with public reads](evidence/testnet/fresh-button-live.json) at 1440 and 360 pixels, the fresh proof loop took 2.6 and 2.5 seconds and the full click took 2,837 and 2,776 ms. BSC testnet blocks were 150697978 and 150697985. These two samples are observations, not latency percentiles. [Blocking external requests](evidence/testnet/fresh-button-offline.json) still produced new proofs and clearly labeled the saved Portal fallback.

## Compare the recorded rounds

During the same check the browser separately verifies all [48 saved Semaphore proofs](fixtures/proofs.json) locally, rebuilds the commitment tree and recomputes the launcher scope and funded-wallet message. Four valid proofs do not add votes. Each round includes a second credential for one wallet. B also has one member returning through a second wallet. The totals are 15, 14 and 15. Deposits and membership are synthetic.

The same click sends six unsigned calls to the public BSC testnet RPC at PublicNode. The service can observe the caller’s connection and the fixed quote inputs. It receives no proofs, wallet signatures or personal credentials. The [reader](src/portal.ts) checks chain 97, pins a recent block, queries the native quote and asks Flap’s general `graduationFloorV2` lens about two supply splits. It rechecks the block hash and compares both responses with the integer model. Each example uses 20 equal deposits rounded down to whole wei to approximate $2,000 together. With both rounds at 15 approvals, the 50% plan met the $1,500 creation floor. The 25% plan missed the $3,000 floor.

In an earlier version that only verified stored proofs, [Chrome with public reads](evidence/testnet/browser-live.json) returned live results on both tested layouts. The click-to-result samples were 622 ms at 1440 px and 692 ms at 360 px, at blocks 150669468 and 150669471. These two observations do not establish latency percentiles. [Chrome with external requests blocked](evidence/testnet/browser-offline.json) instead displayed **Live read incomplete · Saved Portal result** for the earlier block 150524566. Failed transport or missing data can trigger that fallback. A wrong network, inconsistent hash or mismatched numeric comparison stops the decision.

This is a read-only preview. It checks the general creation floor only. It cannot establish factory access, claim settlement or the price at the time of a future launch. All minting, pool and refund assertions belong to the local fork. Use `node --import tsx scripts/verify-browser.ts` to repeat the browser ballot logic in Node and reject modified messages and switched launches.

## Fresh proofs from Chrome into the fork

A separate [browser experiment](evidence/browser/fresh.mjs) generated another 20 synthetic identities, built a different group root, and generated and verified 48 new proofs inside Chrome. [The trial record](evidence/testnet/browser-fork.json) includes the test code hashes, artifact digests, proof timing samples and encoded-vector digest. The first proof includes circuit loading. The next 47 proofs took a median 334.9 ms and p95 437.7 ms to generate. Chrome used only locally intercepted resources. No identity secrets left its temporary test profile.

The runner encoded the new proofs into the same ABI read by [Club.t.sol](tests/Club.t.sol). It used a fresh scratch directory without changing the published fixtures. The independent Node checker accepted all 48 proofs. At the pinned BSC testnet fork block 150518514, the unchanged launcher and Flap Portal again produced 15, 14 and 15 endorsements. All 20 token claims and 40 principal claims passed and the contracts retained no native principal. The test uses synthetic funds, simulated senders and a real verifier deployed inside the fork. It creates no public contracts. The public button generates a separate 16-proof trial and calls the general Portal lens. Only this 48-proof experiment executes claims and refunds on a local fork.

From a checkout with Node dependencies installed, Chrome available and a completed build, use the commands below. The first browser test blocks all external requests. The second permits the six public reads. The fresh generation trial may download the official depth-five circuit artifacts and uses unsigned RPC reads from the Node and Forge processes. Allow space for a scratch copy. The command reports its output path.

```sh
npm ci --prefix evidence/browser --ignore-scripts
node evidence/browser/button.mjs
node evidence/browser/button.mjs --live
scratch=$(mktemp -d)
node evidence/browser/fresh.mjs "$scratch"
```

The launcher addresses in this trial are deterministic local addresses. New proofs, synthetic identities, timing and vector hashes vary. An unavailable archive or a failed fork run leaves the end-to-end check unresolved.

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
- [The isolated Node prover](scripts/proofs.mjs) creates ephemeral identities and sorts their commitments numerically. The entire set is in [the fixture](fixtures/proofs.json). No credential secrets or member lookup service are needed for verification. The public browser verifies saved proofs and generates fresh proofs for a synthetic group on demand. Independent enrollment and proof generation by actual club members remain future work.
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
- The earlier [replay feedback check](evidence/browser/README.md) succeeded on 30/30 clicks. Those timings exclude fresh proof generation and live Portal reads. First 47.6 ms, median 31.2 ms, p95 31.9 ms. Physical phones, wallet wait and confirmation delays remain unmeasured. See the [manifest](evidence/public/manifest.json) and [recheck](evidence/public/recheck.txt).

## Credits

KYUMIN KIM, solo project assisted by OpenAI Codex on implementation, tests, interface and documentation. See [prior work](PREEXISTING.md) and [review](review/decisions.md). Solidity files carry MIT headers. Flap's interfaces and bases in `src/flap/` retain attribution. Semaphore, OpenZeppelin and Solady retain their own terms. Archivo and Archivo Narrow licenses are included in `public/`.

## Reproducibility

[Browser measurements](evidence/browser/README.md) · [Video and captions](media/README.md) · [Review decisions](review/decisions.md) · [Submission evidence](submission/requirements.md)

The historical release record describes an earlier build. For current file hashes use the [walkthrough manifest](deployments/walkthrough.json).
