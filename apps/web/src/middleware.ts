export { auth as middleware } from '@/auth'

/** The desk and workspaces require a session; everything else is public. */
export const config = {
  matcher: ['/desk/:path*'],
}
