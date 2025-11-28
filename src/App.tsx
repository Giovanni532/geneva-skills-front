import { Routes, Route } from "react-router-dom"
import Layout from "@/components/Layout"
import Home from "@/pages/Home"
import Companies from "@/pages/Companies"
import Developers from "@/pages/Developers"
import Categories from "@/pages/Categories"
import Projects from "@/pages/Projects"
import ProjectDetail from "@/pages/ProjectDetail"
import Search from "@/pages/Search"
import Messages from "@/pages/Messages"
import Skills from "@/pages/Skills"
import Keywords from "@/pages/Keywords"
import Register from "@/pages/Register"
import Login from "@/pages/Login"
import Profile from "@/pages/Profile"
import ProfileCompany from "@/pages/ProfileCompany"
import ProfileDeveloper from "@/pages/ProfileDeveloper"
import Portfolio from "@/pages/Portfolio"
import { ToastProvider } from "@/components/ui/toast"
import { Outlet } from "react-router-dom"

// Layout vide pour les pages sans navbar/footer
function EmptyLayout() {
  return <Outlet />
}

// App routes with a shared layout
export default function App() {
  return (
    <ToastProvider>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="companies" element={<Companies />} />
        <Route path="developers" element={<Developers />} />
        <Route path="categories" element={<Categories />} />
        <Route path="skills" element={<Skills />} />
        <Route path="keywords" element={<Keywords />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="search" element={<Search />} />
        <Route path="messages" element={<Messages />} />
        <Route path="register" element={<Register />} />
        <Route path="login" element={<Login />} />
        <Route path="profile" element={<Profile />} />
        <Route path="profile/company" element={<ProfileCompany />} />
        <Route path="profile/developer" element={<ProfileDeveloper />} />
      </Route>
      {/* Route Portfolio sans Layout (pas de navbar/footer) */}
      <Route element={<EmptyLayout />}>
        <Route path="portfolio/:developerId" element={<Portfolio />} />
      </Route>
    </Routes>
    </ToastProvider>
  )
}
