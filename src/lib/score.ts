// Compares the AI's groups with the correct ones.
// The AI picks its own group names, so first pair each correct group with at most one AI group,
// in whichever way gives the most matches. A review is right if it landed in the paired group.
export function scoreGroups(expected: Map<number, string>, actual: Map<number, string>) {
  const names = [...new Set(expected.values())];
  const aiNames = [...new Set(actual.values())];
  const overlap = (name: string, aiName: string) =>
    [...expected].filter(([n, group]) => group === name && actual.get(n) === aiName).length;

  let best = { matches: -1, pairs: new Map<string, string>() };
  const tryPairs = (i: number, matches: number, pairs: Map<string, string>) => {
    if (i === names.length) {
      if (matches > best.matches) best = { matches, pairs };
      return;
    }
    tryPairs(i + 1, matches, pairs); // leave this group unpaired
    for (const aiName of aiNames) {
      const shared = overlap(names[i], aiName);
      if (shared > 0 && ![...pairs.values()].includes(aiName)) {
        tryPairs(i + 1, matches + shared, new Map(pairs).set(names[i], aiName));
      }
    }
  };
  tryPairs(0, 0, new Map());

  const wrong = [...expected].filter(([n, group]) => !actual.has(n) || best.pairs.get(group) !== actual.get(n)).map(([n]) => n);
  return { matches: best.matches, total: expected.size, pairs: best.pairs, wrong };
}
