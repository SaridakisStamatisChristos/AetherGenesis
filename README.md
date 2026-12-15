# AetherGenesis

A reproducible laboratory for recursive binary universes and cross-universe information inheritance. The original HTML is preserved in archive/ (Git blob 0d28ca9aa408960ed6ad702d6f841153d3ae49f6; SHA-256 cac6b04986b00eff28b5236185b6cdda0eb9f600abba97dd5df9401cb676b508).

## Run (Node.js 22+, no dependencies)

    npm test
    node src/cli.mjs > experiment.json
    node src/cli.mjs '{"size":32,"steps":100,"cycles":10,"seed":42}' > experiment.json

The model is an even square toroidal binary lattice with alternating 2x2 Margolus partitions and a seeded population-preserving bijection on 16 block states. Each step is reversible when phase is known. The laws are specified by the researcher; this is not physical quantum mechanics, spontaneous law discovery, life or consciousness. Across cycles, the spatial arm inherits a fraction of terminal bits, the shuffled arm inherits from a permuted terminal grid, and the reset arm receives fresh randomness. All use the same per-cycle exogenous seed. Partial masks do not exactly preserve density across arms; record density and use stronger matched controls in D. No monotone complexity objective is built in.

## Status

Campaign A qualified in GitHub Actions run 49423887319. Campaign B implements exhaustive law census, two boundary conditions, single-particle transport, correlation and null tests; CI qualified in runs 49424145116 and 49424138195. Campaign C implements structural measurement, conservative candidate-event detection and paired controls; CI qualified in runs 49424882376 and 49424873915. Campaign D adds exact-density, bounded-memory lineages and checksummed resumable checkpoints; CI qualified in runs 49443771017 and 49443764922. Campaign E evolves conservative law genomes against neutral drift and random search under equal budgets, records ancestry and evaluates train-selected champions on held-out worlds; CI qualified in runs 49444203331 and 49444197880. Campaign F adds paired causal perturbations, finite-window readouts, external learned local predictors and held-out environment tests. All six campaigns implemented and qualified at research checkpoint 64436a4ea68a5a03e1cca1ad2a0dd31d670b7044 (push run 49481446857 and PR run 49481452734). The versioned release is gated by fresh CI on the release commit and merged main. See docs/ROADMAP.md and evidence/foundation.json.

## Physics experiments

    npm run physics

Outputs exact census and exploratory transport/correlation records. Closed boundaries leave unmatched edge cells unchanged; periodic boundaries wrap. Neither is a calibrated model of real physics. See docs/PHYSICS.md.

## Organization experiments

    npm run organization

Measures translation-invariant motifs, exact adjacent-frame links, run-length encoding cost and block variance, and flags apparent-copy events against shuffled controls. See docs/ORGANIZATION.md; no claim of self-replication.

## Inheritance experiments

    npm run inheritance
    node src/inheritance-cli.mjs start checkpoint.json '{}'
    node src/inheritance-cli.mjs advance checkpoint.json
    node src/inheritance-cli.mjs finish checkpoint.json

See docs/INHERITANCE.md for channel assumptions, controls, bootstrap limitations and checkpoint semantics.

## Evolution experiments

    npm run evolution

See docs/EVOLUTION.md for the explicit optimization objective, mutation graph, equal budgets and metric-gaming counterexample. These are designed selection experiments, not spontaneous cosmological reproduction.

## Information experiments

    npm run information
    npm run verify

The readouts and predictors are external research instruments, not autonomous agents inside the lattice. See docs/INFORMATION.md and docs/RELEASE.md. Version 1.0.0 is a research software milestone, not an intelligence or physical-cosmology claim.

## License

MIT. See [LICENSE](LICENSE). The package is private for npm publication; the GitHub source release is open source.
