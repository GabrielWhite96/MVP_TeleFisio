import { ROUTES } from '@/shared/config/routes'

export function shouldHidePhysioTabBar(pathname: string): boolean {
  if (pathname.startsWith('/physio/appointments/') && pathname !== ROUTES.physio.appointmentNew) {
    return true
  }
  if (pathname.startsWith('/physio/ferramentas/') && pathname !== ROUTES.physio.tools) {
    return true
  }
  if (/^\/physio\/patients\/[^/]+\/relatorio\/?$/.test(pathname)) {
    return true
  }
  return false
}
