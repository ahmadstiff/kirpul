/** The page shell: `handle.shell` of a matched route, 'app' by default. */
export function shellOf(matches: { handle?: unknown }[]): 'app' | 'flow' {
  return matches.some((m) => (m.handle as { shell?: unknown } | undefined)?.shell === 'flow') ? 'flow' : 'app'
}
