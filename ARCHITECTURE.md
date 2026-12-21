# COURTSIDE hackathon MVP

Players can finish a 3D half-court match in a browser. Judges should be able to verify a live MagicBlock match from delegation through the final Solana account.

## In scope

- Practice against a computer opponent with keyboard or touch controls.
- Create or join a room with a Solana wallet. Both players agree to equal demo COURT POINTS entries.
- Move, dribble, charge and release shots, defend, steal and block. Each basket earns two. The first score at or above five is six. Otherwise the leader wins after 60 seconds. A tie starts sudden death. The next basket wins.
- Show both players, the clock and scores throughout play. Show the winner, full pool and zero loser award once the match ends.
- Ship a tested Vercel demo with setup instructions and evidence of real rollup execution.

## Implementation

Use React, strict TypeScript, Vite and React Three Fiber. Follow the four REF images for the player-led menu, matchup, elevated trailing camera, compact scoreboard and bold winner screen. Build an original wood court with orange and charcoal graphics.

Practice runs locally without a wallet. Online, two signed room entries create a shared match on Solana devnet. Delegate the match account to MagicBlock before starting the clock. Clients send movement intent and timed actions, predict locally and correct from account updates.

The program checks identity, action sequence, elapsed time, speed, possession and defensive range. It computes shot outcomes, scores and a single final award. Reconnecting clients reload the same state while the clock runs. Commit the result and verify it on Solana before showing settlement as confirmed.

## Verified configuration

Anchor 1.2.2, ephemeral-rollups-sdk 0.16.2 and platform tools v1.54 targeting sBPF v3 passed a live two-signer devnet match. The program pins MagicBlock EU. See the [transaction evidence and limitations](README.md#live-verification).

## Out of scope

No cash, redeemable tokens, SOL wagers or mainnet custody.

See [tasks](TASKS.md) and [milestones](MILESTONES.md).

