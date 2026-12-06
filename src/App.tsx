import { AppProvider, isAdminRoute, useApp } from './store'
import { LanguageProvider } from './lib/i18n'
import { Shell } from './components/Shell'
import { TrackingScripts } from './components/TrackingScripts'
import { Landing } from './screens/Landing'
import { Login } from './screens/Login'
import { Privacy } from './screens/Privacy'
import { Admin } from './screens/Admin'
import { Dashboard } from './screens/Dashboard'
import { Products } from './screens/Products'
import { Orders } from './screens/Orders'
import { Expenses } from './screens/Expenses'

function Router() {
  const { route, user } = useApp()

  if (route === 'landing') return <Landing />
  if (route === 'login') return <Login />
  if (route === 'privacy') return <Privacy />
  if (isAdminRoute(route)) {
    return user?.isAdmin ? <Admin /> : <Landing />
  }

  return (
    <Shell>
      {route === 'overview' && <Dashboard />}
      {route === 'products' && <Products />}
      {route === 'orders' && <Orders />}
      {route === 'expenses' && <Expenses />}
    </Shell>
  )
}

export default function App() {
  return (
    <AppProvider>
      <LanguageProvider>
        <TrackingScripts />
        <Router />
      </LanguageProvider>
    </AppProvider>
  )
}
