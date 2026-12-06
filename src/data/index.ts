import type { CausalEdge, CausalNode } from '../types/graph';
import { crossLinks } from './crossLinks';
import { agriculturePack } from './packs/agriculture';
import { chokepointsPack } from './packs/chokepoints';
import { energyPack } from './packs/energy';
import { indicesPack } from './packs/indices';
import { macroFxPack } from './packs/macroFx';
import { metalsPack } from './packs/metals';
import { techIndustrialPack } from './packs/techIndustrial';

export { SCENARIO_PRESETS } from './presets';

const ALL_PACKS = [
  chokepointsPack,
  energyPack,
  agriculturePack,
  metalsPack,
  techIndustrialPack,
  macroFxPack,
  indicesPack,
];

export const SEED_NODES: CausalNode[] = ALL_PACKS.flatMap((pack) => pack.nodes);

export const SEED_EDGES: CausalEdge[] = [
  ...ALL_PACKS.flatMap((pack) => pack.edges),
  ...crossLinks,
];
