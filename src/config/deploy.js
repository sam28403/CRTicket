export const DEPLOY_TARGET = (import.meta.env.VITE_DEPLOY_TARGET || 'local').toLowerCase()

export const isDesktop = import.meta.env.MODE === 'desktop'

export const isGithubPagesBuild =
  !isDesktop && ['github', 'gh-pages', 'ghpages'].includes(DEPLOY_TARGET)
