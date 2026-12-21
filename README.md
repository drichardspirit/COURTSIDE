# COURTSIDE

Play a 60-second 3D half-court game against the CPU. Pick **Play practice**. You wear orange. A wallet is optional. The wallet button connects the first compatible Solana Wallet Standard provider and displays its address. It does not sign in to a server or transfer assets.

## Run

Use Node 22.19 or newer with npm and WebGL 2.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

On Windows, if npm omits the Rollup native binary, run `npm install --no-save @rollup/rollup-win32-x64-msvc@4.71.1` for this lockfile. Deploy the generated dist folder as static files with `npx vercel deploy ./dist --prod`.

## Play

Move with WASD, arrow keys or the left stick. Dribbling is automatic. Hold Space or Shoot and release in the green band. Create space first to avoid a block. Use E or Guard within reach to steal or time a jump as the opponent releases. Chase missed shots for possession.

Each basket adds two. First to five or more wins, so three baskets end a game. The leader at 60 seconds wins. A tied clock shows OT and the next basket wins. Each side contributes a nominal 100 demo COURT POINTS. The result displays 200 for the winner and zero for the loser. Practice has no persistent balance or monetary value.

## Code

- src/game.ts runs the CPU, movement, ball trajectory, scoring and possession with simulation steps no longer than 1/120 second.
- src/scene.tsx draws the court, hoop and articulated players in React Three Fiber. All meshes and textures are generated in the app. REF screenshots stay local.
- src/main.tsx handles the scoreboard, wallet discovery, menu, keyboard and pointer controls.
- programs/courtside contains the experimental Anchor program. It uses the [official counter pattern](https://github.com/magicblock-labs/magicblock-engine-examples/tree/main/counter/anchor) with Anchor 1.0.2 and ephemeral-rollups-sdk 0.16.2. Practice never calls it.

## Remaining online work

There is no live multiplayer UI yet. Build from Ubuntu with `cargo build-sbf --manifest-path programs/courtside/Cargo.toml --jobs 2`. Use Anchor CLI 1.0.2 for IDL generation. Keep the deployment key in ignored target/deploy. A fresh checkout needs its own program key and matching declare_id and Anchor.toml.

Before enabling online play, restrict actions to the delegated environment, verify the ER slot duration against the charge and movement limits, and test the two session signers. The current match-specific signer keys are a prototype without MagicBlock Session Keys expiry or renewal. The simplified program resolves shots at release and still needs parity with practice rebounds and defense.

For a devnet test deploy with `solana program deploy --url devnet --program-id target/deploy/courtside-keypair.json target/deploy/courtside.so`. Create a room derived from court plus eight room bytes, join with a second wallet, and delegate to the selected validator. Wire the client to send sequenced movement, charge, release and guard instructions on the ER. Subscribe to Room, reconcile predictions and reload it on reconnect. Call finish once the winner field is set. Verify original program ownership and the same winner on devnet before displaying a confirmed result. Record the signatures and room address for judges. Never submit practice scores.

See [architecture](ARCHITECTURE.md), [tasks](TASKS.md) and [acceptance checks](MILESTONES.md).
