# COURTSIDE acceptance checks

The program compiled and deployed. Four Rust tests, seven frontend tests and three live two-signer matches passed. See [live verification](README.md#live-verification). Browser wallet approval, two human players, physical mobile devices and the production rollout of online play require separate verification.

1. **Practice.** Start without a wallet. Move and dribble, miss a shot, defend, score three baskets and replay. Verify a timed finish separately. Test both keyboard and touch.
2. **Rollup proof.** Save the program ID, room address, delegation signature, rollup update signature and commit evidence. Read back the expected result on devnet. Missing credentials or toolchain access leave this milestone open.
3. **Online match.** Two wallets join the same room with matching entries. Both see possession changes, shots and the same countdown. Reload one client mid-game. Verify identical final results and a single pool award. Reject forged scores and repeated actions.
4. **Public demo.** Pass tests and production build. Open the deployed URL on desktop and mobile. Check camera framing, readable scores, touch input and wallet cancellation. Verify the README lets a judge reproduce the rollup proof.

If network access fails, keep practice available and label online play unavailable. Practice results cannot count toward rollup verification.
