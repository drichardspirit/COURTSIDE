# COURTSIDE · 1v1 basketball on Solana

**[Play COURTSIDE](https://courtside-halfcourt.vercel.app/) · [Inspect a settled match](https://explorer.solana.com/address/CM8edcG48WDWi2haQe3rDidJ6r8VHhGEKq2JQJxQw6wR?cluster=devnet) · [Read the game program](programs/courtside/src/lib.rs)**

COURTSIDE is a 3D half-court basketball game built for the MagicBlock Solana Blitz hackathon. Challenge a friend across devices or warm up against the CPU. You have 60 seconds to create space, time your release and defend the next possession.

**MagicBlock runs the online match.** Both browsers send signed actions to the same Ephemeral Rollup. The Solana program decides whether a shot beats the defender, updates the score and awards the winner 200 demo COURT POINTS. The final room returns to Solana Devnet for inspection.

## Try it as a judge

**Solo · No wallet needed**
Open the [live game](https://courtside-halfcourt.vercel.app/) and select **Play practice**. You wear orange. Hold Shoot until the meter turns green, then release. Try a second shot with the defender in your face. Practice runs locally and includes rebounds.

**Head-to-head · Two devices or browser profiles**
Use two different Solana Wallet Standard wallets with Devnet enabled and enough Devnet SOL for fees. The host also covers room rent and delegation costs. Use one wallet extension per profile.

1. **Host** — Select **Create match**, approve the Devnet transaction and share the eight-character code.
2. **Guest** — Enter the code, select **Join** and approve the transaction.
3. **Host** — Approve delegation to MagicBlock. Keep both tabs open. The clock starts when both sessions are ready.
4. **Both players** — Each sees themselves in orange and their opponent in blue. Take a shot, then compare the score and possession on both screens.
5. **Verify the result** — Wait for **Confirmed on Solana devnet**, then select **View match on Solana**. The client displays confirmation after reading the returned room and checking its owner, player identity, room code and award.

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick |
| Shoot | Hold Space, release on green | Hold Shoot, release on green |
| Steal or block | E | Guard |

Every basket adds **2**. First to **5 or more** wins, so three baskets end a match at 6. Otherwise the leader wins at 60 seconds. A tie goes to sudden death. Online possession changes after a shot or a ten-second timeout. Guard up close before the shooter charges to steal, or time a block during the release.

## Entertainment finance · COURT POINTS

COURTSIDE uses a points competition to demonstrate how a game can settle a reward from a verified result. The basketball score decides **who wins**. The room's entry value decides **how many points the winner gets**.

| Example from [room BBDBMLUU](https://explorer.solana.com/address/CM8edcG48WDWi2haQe3rDidJ6r8VHhGEKq2JQJxQw6wR?cluster=devnet) | Host | Guest |
| --- | ---: | ---: |
| Demo entry per seat | 100 CP | 100 CP |
| Final basketball score | 6 | 0 |
| Match award | **200 CP** | **0 CP** |

The program sets `entry = 100` at creation. Once the winner is known, [the award function](programs/courtside/src/lib.rs#L85-L88) records the winning seat and writes `2 × entry` to that seat's points field. A 4–2 win at the buzzer earns the same award as a 6–0 win. Neither browser can submit its own winner or reward amount.

> **Demo economy only.** Entries are match parameters. No balance is debited, no funds are pooled in escrow, and points do not carry over between rooms. COURT POINTS cannot be transferred, redeemed or exchanged for SOL. Devnet SOL covers network operations only. Practice results stay on the device.

## How MagicBlock powers the match

~~~mermaid
flowchart LR
    A["Solana Devnet<br/>Create and join room"] -->|Delegate room| B["MagicBlock EU<br/>Execute game actions"]
    C["Host browser"] <-->|Signed inputs and state| B
    D["Guest browser"] <-->|Signed inputs and state| B
    B -->|Commit and undelegate| E["Solana Devnet<br/>Score, winner and points"]
~~~

| Layer | Technical features |
| --- | --- |
| [3D renderer](src/scene.tsx) | React Three Fiber and Three.js render the court, articulated athletes, lighting, ball flight and camera locally. |
| [Browser client](src/main.tsx) | React, TypeScript and Vite share one desktop and touch interface across practice and multiplayer. |
| [Real-time multiplayer](src/online.ts) | Local movement prediction keeps controls responsive. The client sends movement at roughly 9 Hz while moving, listens for account updates and polls as a fallback. |
| [Transaction layer](src/chain.ts) | Solana Wallet Standard authorizes room-specific signers. Increasing action sequence numbers help reject replays. Players avoid a wallet prompt on every move. |
| [Game authority](programs/courtside/src/lib.rs) | One Anchor room account per match, derived from `court` and the room code. The program checks session identity, movement limits, possession, charge duration, defensive timing and the clock. |
| [Settlement](src/online.ts#L72-L81) | The program records the winner and points, then commits and undelegates the room. Both clients can verify the same Devnet account. |

**What happens on a shot?** The shooter signs charge and release actions. The program measures the elapsed rollup slots. A release held for 52–84 slots scores unless a nearby defender has an active block. The browser renders the resulting arc. This keeps the two screens in agreement even when they render at different frame rates. The meter estimates timing, so network jitter can affect a release.

The frontend is hosted on Vercel. No separate game server or database is required.

## Devnet evidence

Cross-device play has been demonstrated on the live game. The records below come from automated Devnet runs with separate signers. They provide reproducible examples of the room lifecycle.

The [program deployment](https://explorer.solana.com/tx/61bkk6hE5ztoVnBr2GAWZQRmeRiWq8dG29tnigszUUWbBamm6TGwCJCN9jca6EQbARN6kAfinmfDqjT98jLf4jnt?cluster=devnet) used the v1.54 build. Room [BBDBMLUU](https://explorer.solana.com/address/CM8edcG48WDWi2haQe3rDidJ6r8VHhGEKq2JQJxQw6wR?cluster=devnet) finished 6–0. The first wallet received 200 demo points and the second received zero.

Follow [creation](https://explorer.solana.com/tx/5qE2q7qNtsnTdH9FbXJA9ovsS9K2y6JQcfWmHC65re3WkKYYUxiTGCWJTRZT5yAC5bP6y4k4mBTxMSqkJad3AgDH?cluster=devnet), [join](https://explorer.solana.com/tx/2YPxBJBWwwbRS2fhHwTq38actDRZ5KqTYjYuo32G3WMb8YhEaNxFBSGKLHbN5gmxH7FownCuP7ki2RgrzqV2cK5P?cluster=devnet), [delegation](https://explorer.solana.com/tx/gezSFR35oPmDv3i2b7tNjvUAfRQURcvZQqW4sDpnTbqwUW3bB3j6Xckzn9avYTJmG7kkBDzihYKZFeo47j5ux8H?cluster=devnet) and [return to Solana](https://explorer.solana.com/tx/2EaVooiNX9N2RNiSg4YxaJiKfcQK1TEmopxKG6r7C9oyxAKdtsfyv7tbwkyRbgmPKrFvbUZSHAJMA46en8hdJ4Zn?cluster=devnet). The ER release signature for the winning shot was `2nKHci9nxWjRRpASYvqUMWGpTY6aAviqkSiXXeQVoM9x7yjcFY4GP3SEQ8PPF83uVPqFPFxSDHjZSKLeswmYx5kr`.

The second test ran two Online instances with separate signing keys and automatic controls in one Node process. Both confirmed [room AW2NT8G6](https://explorer.solana.com/address/8VxFmhRkP2nQj8b4wskUxy2Ww3hKGa1xrvgmvbY8sbya?cluster=devnet) at 6–0.

A repeat run in [room 33YFH8SJ](https://explorer.solana.com/address/HkiCsPmkSnwag1Cwz9FtyQBieWk3dJ4uSLsq7j52khWc?cluster=devnet) recovered from a DNS failure and settled 6–0 with 200–0 demo points. One input was rejected during play. The client reconciles from confirmed room updates.

## Run locally

The automated suite includes 12 frontend tests and 4 Rust tests. Frontend coverage includes shot timing, blocks, CPU play, signed action layout and agreement between two views of the same room.

Use Node 22.19+, npm and WebGL 2. Run from the project root.

~~~sh
npm ci
npm test
npm run build
npm run dev
~~~

If Windows npm omits the Rollup binary for this lockfile, run `npm install --no-save @rollup/rollup-win32-x64-msvc@4.71.1`. Serve the compiled files with `npm run preview`. The Vercel project serves dist as a static deployment. Keep the project association outside dist because Vite clears that folder.

### Network configuration

The network constants live in src/chain.ts. The EU validator identity is pinned in Rust. Use only public RPC URLs. No frontend secrets or environment file are required.

- Solana endpoint https://api.devnet.solana.com
- Rollup endpoint https://devnet-eu.magicblock.app
- [Program account](https://explorer.solana.com/address/EZZXe5oUJrwBjRUsg3aWUG4ewPehwwfcbj92cafrEEJG?cluster=devnet)
- [MagicBlock example](https://github.com/magicblock-labs/magicblock-engine-examples/tree/main/counter/anchor) and [SDK](https://github.com/magicblock-labs/ephemeral-rollups-sdk)

### Program tests and build

The program uses Anchor 1.2.2 with ephemeral-rollups-sdk 0.16.2 and Solana platform tools v1.54. Devnet requires the v3 target for new programs under SIMD-0500. Use Cargo directly in Ubuntu or WSL on a Linux filesystem. Anchor CLI 0.32 is unsuitable for this program. Keep program keypairs outside source control. A new deployment under a different key needs matching IDs in Rust, Anchor.toml and src/chain.ts.

~~~sh
cargo test --locked --lib -j 2
cargo build-sbf --arch v3 --tools-version v1.54 --manifest-path programs/courtside/Cargo.toml --jobs 2
~~~

Pin v1.54 and pass --arch v3 explicitly. The v1.52 linker emits a legacy ELF layout even when v3 compilation succeeds. The devnet loader requires the newer format. Run readelf -lh on target/deploy/courtside.so and check for Linux BPF, flags 3, read-only data first and executable code second.

### Reproduce a Devnet match

For a live test with the deployed program and a funded devnet CLI key at ~/.config/solana/id.json, bundle the script and run it in Linux. It checks the devnet genesis hash, creates an independent guest, funds that guest with 0.001 devnet SOL for fees, and uses two temporary match signers. It spends devnet rent and fees on each run. Only a final read matching the result counts as settlement proof.

~~~sh
npx esbuild scripts/devnet.ts --platform=node --bundle --packages=external --outfile=target/devnet.cjs
node target/devnet.cjs
~~~

To test both game controllers with automatic input, use the same CLI wallet as above. This creates another room and temporary guest. It checks both perspectives and waits for the same confirmed devnet account on each side.

~~~sh
npx esbuild scripts/controllers.ts --platform=node --bundle --packages=external --outfile=target/controllers.cjs
node target/controllers.cjs
~~~

## Limitations

To reconnect, use **Join** with the original code and wallet in the same tab. The match clock continues during a disconnect.

The short-lived signers are application-specific. The MagicBlock Session Keys program is not used. A session seed in sessionStorage is accessible to same-origin scripts. It has no wallet authority and expires for gameplay 30 minutes after creation. Closing the tab loses the key. Abandoned rooms have no rent reclamation or automatic forfeit. Online timing assumes roughly 100 EU rollup slots per second. Network jitter affects shot timing. This prototype has not been audited.
