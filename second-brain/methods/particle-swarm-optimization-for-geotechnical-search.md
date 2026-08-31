---
title: Particle swarm optimization for geotechnical search
type: method
tags: [optimization, pso, swarm-intelligence, geotechnical, reliability]
aliases: [Geotechnical PSO, PSO for geotechnical optimization]
status: seed
updated: 2026-08-31
---

# Particle swarm optimization for geotechnical search

Use swarm optimization as a search layer around a traceable geotechnical model,
not as a substitute for the model, evidence, code checks, or engineering review.
No algorithm is universally best: suitability depends on the variables,
constraints, objective landscape, evaluation cost, and required confidence.

## Problem fit

PSO is a practical candidate for continuous or mixed continuous-discrete,
nonlinear, multimodal, constrained searches, including:

- locating a critical slip surface by minimizing factor of safety;
- optimizing shallow or deep foundations, combined footings, piles, retaining
  walls, sheet piles, anchors, and deep excavations;
- back-analysing soil or rock parameters from observations;
- optimizing ground improvement or tunnel support; and
- reliability-based or multi-objective searches involving safety, deformation,
  cost, carbon, or constructability.

These are candidate applications, not evidence that PSO will outperform every
alternative on each problem. Connect the search to the relevant calculation and
review workflows, such as [[run-a-probabilistic-slope-stability-analysis-in-slide2|probabilistic slope stability]],
[[back-analyse-material-strength-from-a-known-slope-failure-in-slide2|parameter back-analysis]],
[[size-a-shallow-foundation-in-soil-for-bearing-capacity-and-settlement|shallow-foundation sizing]],
and [[design-pile-foundations-in-soil-capacity-installation-effects-groups-a|pile-foundation design]].

## Literature-backed statements

- Cheng et al. (2007) demonstrate PSO applied to locating a critical
  non-circular failure surface in two-dimensional slope-stability analysis.
- Kahatadeniya et al. (2009) demonstrate ant colony optimization (ACO) applied
  to determining a critical failure surface for slope-stability analysis.
- The 2020 *Structures* paper demonstrates swarm-intelligence optimization of a
  pile-wall retaining system for deep excavation.
- Clerc and Kennedy (2002) analyse particle-swarm stability and convergence in a
  multidimensional search space and provide the theoretical basis commonly
  associated with constriction-factor PSO.

These papers establish relevant methods and applications. They do **not** prove
universal superiority, guarantee convergence to the global optimum, or validate
an implementation for a new site or design case.

## Provisional selection guide

Treat the following as working recommendations to benchmark, not published
rules:

- Start with adaptive-inertia or constriction-factor PSO for a predominantly
  continuous geotechnical search. Retain basic PSO as a transparent baseline.
- Consider ACO when the decision is naturally a path, sequence, graph, or
  discretized non-circular surface search.
- Include Artificial Bee Colony (ABC) as an alternative continuous optimizer,
  particularly when comparing retaining-system or excavation designs.
- Use Grey Wolf Optimizer (GWO) or Whale Optimization Algorithm (WOA) mainly as
  comparators or for machine-learning hyperparameter studies until
  problem-specific evidence justifies a stronger preference.
- Consider multi-swarm, hybrid global-plus-local search, surrogate-assisted
  search, or multi-objective PSO when a single swarm stalls, model evaluations
  are expensive, or competing objectives must remain visible.

## Safe workflow

1. Define variables, units, bounds, discrete choices, objectives, constraints,
   load cases, and acceptance criteria before running the optimizer.
2. Preserve mandatory constraints explicitly where possible. Otherwise use
   documented penalties, feasibility ranking, repair operators, or constrained
   dominance; test that infeasible low-cost designs cannot be reported as valid.
3. Fix and record random seeds, swarm size, iteration limit, stopping rule,
   coefficients, initialization method, software version, model hash, and
   hardware. Store every evaluated candidate or an auditable equivalent.
4. Run multiple independent seeds and compare convergence, feasibility,
   objective spread, sensitivity, and repeatability against at least one simple
   baseline or alternative optimizer.
5. Recalculate shortlisted solutions independently, perform sensitivity and
   reasonableness checks, and verify governing code, constructability, and
   serviceability requirements. Follow [[graph-engineering|Graph engineering]]
   and [[second-brain-supercortex-swarm|Second Brain supercortex swarm]] when
   parallel agents or models are used.
6. Require a competent geotechnical engineer to approve parameters, model
   assumptions, constraints, failure mechanisms, design conclusions, and issued
   outputs. Optimization results are candidates, not proof of safety.

Use the [interactive PSO view](/brain/pso/) to explain particle movement,
personal-best and global-best updates, convergence, and constraint handling.
Label simulated runs as simulations unless every displayed value is linked to a
reproducible model execution.

## Primary evidence

- Cheng et al. (2007), “Particle swarm optimization
  algorithm for the location of the critical non-circular failure surface in
  two-dimensional slope stability analysis,” *Computers and Geotechnics*,
  34(2). [DOI 10.1016/j.compgeo.2006.10.012](https://doi.org/10.1016/j.compgeo.2006.10.012)
  ([publisher page](https://www.sciencedirect.com/science/article/pii/S0266352X06001091)).
- Kahatadeniya et al. (2009),
  “Determination of the critical failure surface for slope stability analysis
  using ant colony optimization,” *Engineering Geology*, 108.
  [DOI 10.1016/j.enggeo.2009.06.010](https://doi.org/10.1016/j.enggeo.2009.06.010)
  ([publisher page](https://www.sciencedirect.com/science/article/abs/pii/S0013795209001604)).
- “Optimal design of pile wall retaining system during deep excavation using
  swarm intelligence technique” (2020), *Structures*, 28.
  [DOI 10.1016/j.istruc.2020.10.044](https://doi.org/10.1016/j.istruc.2020.10.044)
  ([publisher page](https://www.sciencedirect.com/science/article/pii/S235201242030597X)).
- Clerc, M., and Kennedy, J. (2002), “The particle swarm—explosion, stability,
  and convergence in a multidimensional complex space,” *IEEE Transactions on
  Evolutionary Computation*. [IEEE record](https://ieeexplore.ieee.org/document/985692/).

## Evidence to add

- Primary comparative studies for PSO versus ABC, GWO, WOA, and deterministic
  baselines on foundation, parameter-identification, ground-improvement,
  tunnelling, and reliability problems.
- Primary studies reporting reproducible constraint handling, repeated-seed
  statistics, computational cost, and independent validation on real projects.
