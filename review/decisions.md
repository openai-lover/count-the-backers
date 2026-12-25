# Club launch · internal decision record

Recorded 25 December 2026. OpenAI Codex compared the initial runnable prototype with the strengthened evidence retrospectively. The three perspectives below are AI self-review from the same implementation process. They carry no official judging authority.

## Strongest objections

| Perspective | Reason to reject | Response and remaining gap |
| --- | --- | --- |
| Club organizer | A repeated wallet might be an obvious invalid signature instead of a genuine second endorsement attempt. | B uses a second funded wallet, a fresh message and a separately valid proof. Its scope-specific credential marker repeats. The two-round display keeps the funding fixed. |
| Integration engineer | A successful-looking address could be unrelated to the claimed factory, token or DEX pool. | The recheck validates registration, emitters, launch event schema, token–pair lookup, liquidity Mint and dead-address LP issuance. Public receipts remain absent. |
| Flap reviewer | A local count might predict a launch that the Portal would refuse. | Round C passes the endorsement rule and then receives the precise Portal creation-floor error twice. Expiry makes refunds available without changing the promised pool share. A live factory must still be checked. |

The club's decision concerns the count of approved credentials while deposits remain visible. A private auction or a hidden fundraising target answers a different question. Comparison descriptions were background only. Rival implementations and current gallery rankings were not independently verified.

## Reproduction and revisions

1. An upstream example suite passed three of four checks. A test expecting rejection of an unenabled factory did not revert against the v1.3.0 snapshot. The example assumption is unsafe to extrapolate. The project tests use the recorded Portal state and make no permission override or claim of current listing.
2. Initial local integration completed A, B and C. The stronger event assertions exceeded the compiler's stack allocation. Moving first-round log verification into its own helper made the same three-round test compile and pass. [Event checks](../evidence/public/events.txt) connect launcher, supply and pool.
3. The tightened replay verifies the public proof array against the Solidity ABI payload. It tests malformed evidence, an unauthorized callback, a repeated callback, a rejecting native recipient and a successful individual retry. The test checks outstanding principal after each refund, launches again one second before expiry and protects the exact expiry boundary. The [original replay](../evidence/public/recheck.txt) passed four local tests and one integrated three-round test. The [expanded regression](../evidence/testnet/regression.json) passed seven local tests and one integrated test. All 48 proofs verified including deliberate credential and wallet repeats.
4. Browser validation captured four viewport sizes and five states. Controls work with keyboard and reduced motion in the tested scope. Automated contrast classification remained incomplete in the initial and fault views. [Solid-color checks](../evidence/public/contrast.json) yielded ratios from 6.24 to 8.37. Two desktop evidence frames include a target under 24 CSS pixels on one axis. A full accessibility review is open. Later assertion changes left the local asset hashes unchanged, so the captured interaction still reflects the build.

## Internal rubric

Equal 25% weights for the four provisional criteria. Values are internal judgments on a 0–10 scale. The total is the weighted mean multiplied by ten.

| Dimension | First integration | Recheck | Basis |
| --- | --- | --- | --- |
| Pool Launch integration | 6 | 7 | On-fork lifecycle supported by emitter and event checks |
| Privacy model | 6 | 7 | Valid proof replay and cross-wallet rejection, synthetic enrollment |
| Originality and utility | 7 | 7 | Membership decision distinct from funding size, no adoption study |
| Working prototype | 6 | 7 | Three reproducible outcomes, individual refund failure and recovery |
| Internal total | 62.5% | 70% | Four equal weights |

**Not tested with users.** Zero of five planned viewers were recruited. Ask first-time viewers why equal funding closed differently, who can trace deposits and what forced C to refund. Target four correct interpretations and no belief in a public sale or guaranteed personhood. Next verify real pre-announcement enrollment governance, device-side proving, Portal eligibility, live claim receipts and observed behavior when the Portal is paused. The current adverse case uses a real floor rejection on the fork. A Portal pause has not been exercised.
