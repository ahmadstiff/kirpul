/** Shell dari sebuah halaman: `handle.shell` pada route yang cocok, default 'app'. */
export function shellOf(matches: { handle?: unknown }[]): 'app' | 'flow' {
  return matches.some((m) => (m.handle as { shell?: unknown } | undefined)?.shell === 'flow') ? 'flow' : 'app'
}
