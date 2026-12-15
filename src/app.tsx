import { Routes, Route } from 'react-router-dom'
import { NavBar, Footer, AdminProvider } from './shell'
import { Home, Clans, ClanDetailPage, Apply, Admin } from './pages'

export default function App() {
  return (
    <AdminProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <NavBar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/clans" element={<Clans />} />
            <Route path="/clans/:clanId" element={<ClanDetailPage />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AdminProvider>
  )
}
