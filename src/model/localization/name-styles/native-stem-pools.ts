interface NativeStemPoolOptions {
  prefixes?: readonly string[];
  endings?: readonly string[];
  includeSeeds?: boolean;
  maxLength?: number;
}

const HAN_ONLY = /^\p{Script=Han}+$/u;
const CARDINAL_DIRECTIONS = new Set(["东", "西", "南", "北"]);

function isValidDirectionalPair(prefix: string, core: string): boolean {
  if (!CARDINAL_DIRECTIONS.has(prefix) || !CARDINAL_DIRECTIONS.has(core)) return true;
  return (prefix === "东" || prefix === "西") && (core === "南" || core === "北");
}

/** Build combinatorial toponym stems from a small audited seed set. */
export function composeNativeStems(
  seeds: readonly string[],
  { prefixes = [], endings = [], includeSeeds = true, maxLength = 3 }: NativeStemPoolOptions = {}
): readonly string[] {
  const stems = new Set<string>();
  const add = (value: string) => {
    if (!value || !HAN_ONLY.test(value) || [...value].length > maxLength) return;
    stems.add(value);
  };

  for (const seed of seeds) {
    if (includeSeeds) add(seed);
    for (const prefix of prefixes) {
      if (!seed.startsWith(prefix) && isValidDirectionalPair(prefix, seed)) add(`${prefix}${seed}`);
    }
    for (const ending of endings) {
      if (!seed.endsWith(ending)) add(`${seed}${ending}`);
    }
  }

  return [...stems];
}
