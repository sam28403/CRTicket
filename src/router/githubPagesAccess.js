const staticRoutes = new Set(['/', '/ticket', '/price', '/price/list', '/article'])

export function isGithubPagesRoute(path) {
  return staticRoutes.has(path)
}
