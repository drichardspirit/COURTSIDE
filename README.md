# COURTSIDE

[Open the public demo](https://courtside-halfcourt.vercel.app/). Practice works without a wallet. For the verified devnet build run the local checks below. If the public site only shows practice, it still serves the earlier release.

## Play

Choose **Play practice** for the CPU. You wear orange on your screen. Move with WASD, arrows or the left stick. Hold Space or Shoot and release in the green band. Use E or Guard near the opponent to steal or jump to contest a release. Practice includes loose balls and rebounds.

Every basket adds two. First to at least five wins, so the winning basket normally takes you to six. At 60 seconds the leader wins. A tie starts sudden death. Each side enters with 100 demo COURT POINTS and the winner gets 200. There is no token, stored balance, real SOL stake or redemption.

## Two players on devnet

1. Use two distinct Solana Wallet Standard wallets with devnet enabled and enough devnet tokens for network fees and account rent. The host creates the account and pays for delegation. Use a single wallet extension per browser profile.
2. The host selects **Create match** and signs the devnet transaction. Share the eight-character room code.
3. The guest enters the code and selects **Join**. Both wallets authorize signing keys scoped to that room. After the guest signs, the host approves delegation.
4. Keep both tabs open. Play starts after both sessions register readiness on MagicBlock EU. Each player sees their own avatar in orange and their opponent in blue.
5. Online play changes possession after every shot or a ten-second possession timeout. The rollup scores the release and checks proximity and block timing. The ball arc is a visual replay. There are no contested rebounds online.
6. Check **View match on Solana** after the result. Only the confirmed message means the room returned to its program on devnet with an award. If disconnected, use Join with the original code and wallet in the same tab. The clock keeps running.

## Local checks

Use Node 22.19+, npm and WebGL 2. Run from the project root.

~~~sh
npm ci
npm test
npm run build
npm run dev
~~~

If Windows npm omits the Rollup binary for this lockfile, run `npm install --no-save @rollup/rollup-win32-x64-msvc@4.71.1`. Serve the compiled files with `npm run preview`. The Vercel project serves dist as a static deployment. Keep the project association outside dist because Vite clears that folder.

## Execution and verification

The original Game class runs practice. Online extends it for the same renderer and controls, without invoking the CPU or local scoring. The client predicts movement, sends bounded intent at about 9 Hz while moving, subscribes to account changes and polls as a fallback. Each action carries an increasing sequence number. Neither client submits a score or winner.

The Anchor program stores Room at the PDA derived from the bytes of court and the room code. The wallets register room keys at creation and join. The host delegates through MagicBlock. Both clients send ready, movement, charge, release, guard and clock updates to the same validator. The program stores addresses, positions, possession, shot data, scores, expiry and the award for each side. Winner 1 or 2 identifies the winning wallet by seat. Commit and undelegate returns the final account to devnet.

The network constants live in src/chain.ts. The EU validator identity is pinned in Rust. Use only public RPC URLs. No frontend secrets or environment file are required.

- Solana endpoint https://api.devnet.solana.com
- Rollup endpoint https://devnet-eu.magicblock.app
- [Program account](https://explorer.solana.com/address/EZZXe5oUJrwBjRUsg3aWUG4ewPehwwfcbj92cafrEEJG?cluster=devnet)
- [MagicBlock example](https://github.com/magicblock-labs/magicblock-engine-examples/tree/main/counter/anchor) and [SDK](https://github.com/magicblock-labs/ephemeral-rollups-sdk)

The program uses Anchor 1.2.2 with ephemeral-rollups-sdk 0.16.2 and Solana platform tools v1.54. Devnet requires the v3 target for new programs under SIMD-0500. Use Cargo directly in Ubuntu or WSL on a Linux filesystem. Anchor CLI 0.32 is unsuitable for this program. Keep program keypairs outside source control. A new deployment under a different key needs matching IDs in Rust, Anchor.toml and src/chain.ts.

~~~sh
cargo test --locked --lib -j 2
cargo build-sbf --arch v3 --tools-version v1.54 --manifest-path programs/courtside/Cargo.toml --jobs 2
~~~

Pin v1.54 and pass --arch v3 explicitly. The v1.52 linker emits a legacy ELF layout even when v3 compilation succeeds. The devnet loader requires the newer format. Run readelf -lh on target/deploy/courtside.so and check for Linux BPF, flags 3, read-only data first and executable code second.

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

## Live verification

The [program deployment](https://explorer.solana.com/tx/61bkk6hE5ztoVnBr2GAWZQRmeRiWq8dG29tnigszUUWbBamm6TGwCJCN9jca6EQbARN6kAfinmfDqjT98jLf4jnt?cluster=devnet) used the v1.54 build. Room [BBDBMLUU](https://explorer.solana.com/address/CM8edcG48WDWi2haQe3rDidJ6r8VHhGEKq2JQJxQw6wR?cluster=devnet) finished 6–0. The first wallet received 200 demo points and the second received zero.

Follow [creation](https://explorer.solana.com/tx/5qE2q7qNtsnTdH9FbXJA9ovsS9K2y6JQcfWmHC65re3WkKYYUxiTGCWJTRZT5yAC5bP6y4k4mBTxMSqkJad3AgDH?cluster=devnet), [join](https://explorer.solana.com/tx/2YPxBJBWwwbRS2fhHwTq38actDRZ5KqTYjYuo32G3WMb8YhEaNxFBSGKLHbN5gmxH7FownCuP7ki2RgrzqV2cK5P?cluster=devnet), [delegation](https://explorer.solana.com/tx/gezSFR35oPmDv3i2b7tNjvUAfRQURcvZQqW4sDpnTbqwUW3bB3j6Xckzn9avYTJmG7kkBDzihYKZFeo47j5ux8H?cluster=devnet) and [return to Solana](https://explorer.solana.com/tx/2EaVooiNX9N2RNiSg4YxaJiKfcQK1TEmopxKG6r7C9oyxAKdtsfyv7tbwkyRbgmPKrFvbUZSHAJMA46en8hdJ4Zn?cluster=devnet). The ER release signature for the winning shot was `2nKHci9nxWjRRpASYvqUMWGpTY6aAviqkSiXXeQVoM9x7yjcFY4GP3SEQ8PPF83uVPqFPFxSDHjZSKLeswmYx5kr`.

The second test ran two Online instances with separate signing keys and automatic controls in one Node process. Both confirmed [room AW2NT8G6](https://explorer.solana.com/address/8VxFmhRkP2nQj8b4wskUxy2Ww3hKGa1xrvgmvbY8sbya?cluster=devnet) at 6–0. Real browser wallet approval and physical mobile controls remain unverified.

A repeat run in [room 33YFH8SJ](https://explorer.solana.com/address/HkiCsPmkSnwag1Cwz9FtyQBieWk3dJ4uSLsq7j52khWc?cluster=devnet) recovered from a DNS failure and settled 6–0 with 200–0 demo points. One input was rejected during play. The client reconciles from confirmed room updates.

## Limitations

The short-lived signers are application-specific. The MagicBlock Session Keys program is not used. A session seed in sessionStorage is accessible to same-origin scripts. It has no wallet authority and expires for gameplay 30 minutes after creation. Closing the tab loses the key. Abandoned rooms have no rent reclamation or automatic forfeit. Online timing assumes roughly 100 EU rollup slots per second. Network jitter affects shot timing. This prototype has not been audited.
