# Public Pool Launch floor replay

On 25 December 2026 at 11:08 UTC, **14 of 14 live Portal previews matched the independent integer model**. Two used the same synthetic deposit plan as the demonstration. Twelve tested the two launch floors at exactly the threshold and one native wei on either side, for each of two pool shares.

[Raw observations](observed.json) · [Runnable reader](read-only.mjs) · [Block 150524566](https://testnet.bscscan.com/block/150524566) · [Pool Launch Portal](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000)

## What the public contract returned

The [official address list](https://docs.flap.sh/en/flap/v2/developers/deployed-contract-addresses) specifies the same Portal address for mainnet and testnet. The script requires chain 97. It pins and rechecks the block hash, validates proxy and implementation hashes, then reads the quote, pause bit and salt-lock fee. The Portal returned v1.3.0, native quote enabled, $600 per test BNB, creation pause bit clear and 0.005 test BNB per salt lock.

| Pool share | Minimum for creation | Minimum for graduation | Same 20 deposits |
| --- | --- | --- | --- |
| 50% | 2.5 test BNB | 5 test BNB | Creation floor met, graduation floor missed |
| 25% | 5 test BNB | 10 test BNB | Both floors missed |

Each proposed deposit is 166,666,666,666,666,666 wei. The rounded display of 2,000 units corresponds to a Portal quote of 1,999.999999999999992 USD. Each minimum is the ceiling of threshold USD WAD times 10¹⁸ divided by the public native USD WAD price. We tested the wei immediately below, the minimum and the wei immediately above, comparing the precise returned quote and both booleans. With a multiplier of 10,000 basis points the separate supply splits change the creation floor from $1,500 to $3,000. Across all 14 lens calls, median time was 44.75 ms and nearest-rank p95 was 53.8 ms with no failures. This includes ABI handling and RPC time. It excludes wallets, signing and confirmation. Provider caching is possible.

The app’s local factory and three launcher addresses had no public code. Every public launcher lookup returned the zero factory. The factory flags read disabled and 10,000 basis points. The checks used the general `graduationFloorV2` lens. A distinct registered launcher could have different multipliers or eligibility. No transaction, token or pool was created. Funding, launch and claims were executed only as simulated calls in the separate pinned fork. The prototype’s simulated roles have no real members.

## Reproduce from the repository root

Install the lockfile with `npm ci`. Check the stored evidence without network access.

```sh
npm run verify:testnet
```

For a fresh comparison at the same historical block, run these commands in a POSIX shell. They make 32 unsigned RPC requests. Copying the reader preserves the original measurement because the reader writes to its own directory.

```sh
trial_dir=$(mktemp -d)
cp evidence/testnet/read-only.mjs "$trial_dir/"
node "$trial_dir/read-only.mjs" . 150524566 0xc2dabc64cf1edc5a27afacf3232cd5b1d4bf805c3b53c4769035202e9ca7887b
node evidence/testnet/verify-record.mjs . "$trial_dir/observed.json"
```

No signing account, API credentials or test balance are required. The node can see public calls and ordinary connection metadata. An unavailable snapshot is inconclusive.

## Entry constraints

The [HackQuest partner brief](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) asks for a working prototype combining Flap Pool Launch with privacy. It lists provisional integration, privacy design, originality, utility and end-to-end demonstration criteria. We found no explicit requirement there for a publicly traded token or a mainnet deployment. Acceptance of a fork-based prototype remains unconfirmed. The [Flap mechanism guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/basic-and-mechanism) describes fork tests. The [implementation guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/build-on-pool-launch) permits schema preview on BSC testnet before factory enablement. It distinguishes mainnet audit and activation. The [Semaphore deployment list](https://docs.semaphore.pse.dev/deployed-contracts) provided no confirmed BSC 97 deployment for this test. The fork deploys its own verifier.

At the measured quote, three simultaneously funded rounds plus three locks would require 10.014999999999999960 test BNB before gas. That is a hypothetical concurrent capital requirement. Principal and fees are distinct. The [BNB Chain web faucet](https://www.bnbchain.org/en/testnet-faucet) displayed a 0.002 BNB mainnet balance condition. [QuickNode](https://faucet.quicknode.com/binance-smart-chain/bnb-testnet) and [Chainstack](https://faucet.chainstack.com/bnb-testnet-faucet) list balance restrictions. The [BNB Chain guide](https://docs.bnbchain.org/docs/bsc-faucet/) mentions support channels. No faucet claim, support message, account access or deployment was attempted. We could not verify a subsidized launch without an existing balance.

## Integrity controls

The offline checker validates the historical network, block, proxy and implementation identities, original reader digest, and measurements supporting each result. It verifies consistency against the local fixtures. It cannot authenticate the history of an RPC server. The script uses exit 0 for matching evidence, 1 for a contradiction and 2 for a missing file or dependency. `npm test` includes a control for the original record, synthetic alterations and absent evidence. The control files exist only during the local test. These checks add no RPC measurements.

The reader can also sample the latest state by omitting the block and hash. The offline check deliberately accepts only the documented block. In the local toolchain, the Forge 1.7.1 npm launcher could return zero after a native formatter failure. The project now invokes the locked binary through `scripts/run-forge.mjs`, propagates its exit code and tests both success and deliberate failure.

[Clean installation and repeat RPC check](regression.json) records the test summaries and a second observation at the same block. All measured values and expected reverts matched apart from elapsed times.
