# COURTSIDE tasks

## Essential work in order

- [ ] Verify the [MagicBlock examples](https://github.com/magicblock-labs/magicblock-engine-examples) against the [SDK](https://github.com/magicblock-labs/ephemeral-rollups-sdk) and [session keys](https://github.com/magicblock-labs/session-keys). Pin compatible dependencies. Check WSL for Rust, Solana and Anchor. These tools were absent from the Windows command path.
- [ ] Initialize Git and ignore secrets, keys, build output and reference images. Scaffold Vite in the existing folder. Node 22.19 and npm 10.9 are available.
- [ ] Build src/game/rules.ts, ball.ts and cpu.ts. Test charge timing, descending rim crossings, misses, rebounds, steals, blocks, timeout and one-time awards.
- [ ] Check Mixamo, Kenney and Poly Pizza licenses before importing. Fall back to original articulated players. Build src/scene/Court.tsx and Player.tsx with distinct uniforms, shadows and animated joints.
- [ ] Wire src/App.tsx, HUD and controls. Support WASD, arrows, Space, defensive key, joystick and simultaneous touch actions.
- [ ] Build programs/courtside/src/lib.rs and src/network/match.ts. Prove one delegated update and commit before expanding to two wallets. Test stale input, unauthorized signers, duplicate awards and reconnects.
- [ ] Write README.md and .env.example with public configuration only. Deploy and verify from a clean browser.

## Planned commands

Run after creating the package scripts and lockfile.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

From a configured Anchor workspace with a funded devnet deployer, then from the authenticated frontend project for hosting, run the applicable commands.

```sh
anchor build
anchor deploy --provider.cluster devnet
npx vercel --prod
```

## Postpone

Rankings, cosmetics, extra courts and public matchmaking can wait until room play passes. Use session keys only after verifying expiry and signer checks.
