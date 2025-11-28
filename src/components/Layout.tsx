import { Link, NavLink, Outlet, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/auth"
import { api } from "@/lib/api"
import { User, Building, ChevronDown, LogIn, UserPlus, Menu, X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState } from "react"

export default function Layout() {
  const { session } = useAuthStore()

  // Déterminer le fond selon le rôle de l'utilisateur
  const backgroundClass = session?.role === "developer"
    ? "bg-gradient-to-br from-blue-50 via-white to-blue-50"
    : session?.role === "company"
      ? "bg-gradient-to-br from-pink-50 via-white to-pink-50"
      : "bg-gradient-to-br from-blue-50 via-white to-pink-50" // Dégradé bleu à rose par défaut

  return (
    <div className={`min-h-screen ${backgroundClass} text-foreground`}>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <motion.main
          className="mx-auto w-full max-w-6xl px-4 py-8 flex-1"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Outlet />
        </motion.main>
        <Footer />
      </div>
    </div>
  )
}

function Navbar() {
  const { session, clearSession } = useAuthStore()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  async function logout() {
    try {
      await api.post("/api/logout")
    } catch {
      // Ignore
    } finally {
      clearSession()
      navigate("/")
      setMobileMenuOpen(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
              Geneva Skills
            </span>
          </Link>

          {/* Navigation centrale - Desktop */}
          <nav className="hidden md:flex items-center space-x-1">
            {!session && (
              <NavItem to="/" userRole={null}>
                Accueil
              </NavItem>
            )}

            {session?.role !== "company" && (
              <NavItem to="/companies" userRole={session?.role}>
                Entreprises
              </NavItem>
            )}

            {session?.role !== "developer" && (
              <NavItem to="/developers" userRole={session?.role}>
                Développeurs
              </NavItem>
            )}

            {(!session || session.role === "developer") && (
              <NavItem to="/projects" userRole={session?.role}>
                Projets
              </NavItem>
            )}

            {session && (
              <NavItem
                to={session.role === "developer" ? "/profile/developer" : "/profile/company"}
                userRole={session.role}
              >
                Mon Profil
              </NavItem>
            )}
          </nav>

          {/* Actions Desktop */}
          <div className="hidden md:flex items-center gap-2">
            {!session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="default" size="sm" className="bg-gradient-to-r from-blue-600 to-pink-600 text-white hover:opacity-90 gap-1">
                    Connexion
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/login?mode=signin" className="cursor-pointer">
                      <LogIn className="h-4 w-4" />
                      Se connecter
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/login?mode=signup" className="cursor-pointer">
                      <UserPlus className="h-4 w-4" />
                      S'inscrire
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className={cn(
                  "gap-2",
                  session.role === "developer"
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-pink-600 text-white hover:bg-pink-700"
                )}
              >
                {session.role === "developer" ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Building className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Déconnexion</span>
              </Button>
            )}
          </div>

          {/* Menu Hamburger Mobile */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>
      </div>

      {/* Menu Mobile */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-white shadow-lg"
          >
            <nav className="mx-auto max-w-7xl px-4 py-4 space-y-1">
              {!session && (
                <MobileNavItem to="/" onClick={() => setMobileMenuOpen(false)}>
                  Accueil
                </MobileNavItem>
              )}

              {session?.role !== "company" && (
                <MobileNavItem to="/companies" onClick={() => setMobileMenuOpen(false)}>
                  Entreprises
                </MobileNavItem>
              )}

              {session?.role !== "developer" && (
                <MobileNavItem to="/developers" onClick={() => setMobileMenuOpen(false)}>
                  Développeurs
                </MobileNavItem>
              )}

              {(!session || session.role === "developer") && (
                <MobileNavItem to="/projects" onClick={() => setMobileMenuOpen(false)}>
                  Projets
                </MobileNavItem>
              )}

              {session && (
                <MobileNavItem
                  to={session.role === "developer" ? "/profile/developer" : "/profile/company"}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Mon Profil
                </MobileNavItem>
              )}

              {/* Actions mobiles */}
              <div className="pt-4 space-y-2">
                {!session ? (
                  <>
                    <Link to="/login?mode=signin" className="block" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="outline" className="w-full justify-start gap-2">
                        <LogIn className="h-4 w-4" />
                        Se connecter
                      </Button>
                    </Link>
                    <Link to="/login?mode=signup" className="block" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full justify-start gap-2 bg-gradient-to-r from-blue-600 to-pink-600 text-white">
                        <UserPlus className="h-4 w-4" />
                        S'inscrire
                      </Button>
                    </Link>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    onClick={logout}
                    className={cn(
                      "w-full justify-start gap-2",
                      session.role === "developer"
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-pink-600 text-white hover:bg-pink-700"
                    )}
                  >
                    {session.role === "developer" ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Building className="h-4 w-4" />
                    )}
                    Déconnexion
                  </Button>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

function NavItem({ to, children, userRole }: { to: string; children: React.ReactNode; userRole?: "developer" | "company" | null }) {
  return (
    <NavLink to={to}>
      {({ isActive }) => (
        <div className="relative px-3 py-2 group">
          <span
            className={cn(
              "text-sm font-medium transition-colors",
              isActive && userRole === "developer" && "text-blue-600 dark:text-blue-400",
              isActive && userRole === "company" && "text-pink-600 dark:text-pink-400",
              isActive && !userRole && "text-foreground",
              !isActive && "text-muted-foreground hover:text-foreground"
            )}
          >
            {children}
          </span>

          {/* Barre de surlignement */}
          {isActive && (
            <motion.div
              layoutId="navbar-indicator"
              className={cn(
                "absolute bottom-0 left-0 right-0 h-0.5",
                userRole === "developer" && "bg-blue-600 dark:bg-blue-400",
                userRole === "company" && "bg-pink-600 dark:bg-pink-400",
                !userRole && "bg-primary"
              )}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 30
              }}
            />
          )}
        </div>
      )}
    </NavLink>
  )
}

function MobileNavItem({ to, children, onClick }: { to: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <NavLink to={to} onClick={onClick}>
      {({ isActive }) => (
        <div
          className={cn(
            "px-4 py-3 rounded-lg text-sm font-medium transition-colors",
            isActive
              ? "bg-blue-500/10 text-blue-600"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {children}
        </div>
      )}
    </NavLink>
  )
}

function Footer() {
  return (
    <footer className="bg-white mt-16">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">
          {/* Colonne 1 - À propos */}
          <div>
            <h3 className="font-semibold mb-3 bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
              Geneva Skills
            </h3>
            <p className="text-sm text-muted-foreground">
              Plateforme de mise en relation entre développeurs et entreprises pour des projets innovants.
            </p>
          </div>

          {/* Colonne 2 - Liens rapides */}
          <div>
            <h3 className="font-semibold mb-3">Liens rapides</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/companies" className="hover:text-foreground transition-colors">
                  Entreprises
                </Link>
              </li>
              <li>
                <Link to="/developers" className="hover:text-foreground transition-colors">
                  Développeurs
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-foreground transition-colors">
                  Projets
                </Link>
              </li>
            </ul>
          </div>

          {/* Colonne 3 - Technologies */}
          <div>
            <h3 className="font-semibold mb-3">Technologies</h3>
            <p className="text-sm text-muted-foreground">
              React, TypeScript, Tailwind CSS et PHP.
            </p>
          </div>
        </div>

        {/* Ligne de copyright */}
        <div className="pt-6 text-center text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} Giovanni Salcuni. Tous droits réservés.</span>
        </div>
      </div>
    </footer>
  )
}


