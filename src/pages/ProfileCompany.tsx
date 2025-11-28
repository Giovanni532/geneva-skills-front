import { useEffect, useState, useMemo } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/auth"
import { useToast } from "@/components/ui/toast"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import type { Project, Category } from "@/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { motion, AnimatePresence } from "framer-motion"
import { Building2, Plus, Edit, Trash2, Eye, CheckCircle2, Briefcase, Users, Filter, Mail, Calendar, Search, MessageSquare, FolderOpen } from "lucide-react"
import { MessagingInterface } from "@/components/MessagingInterface"
import { useUnreadMessages } from "@/hooks/useUnreadMessages"
import { SkillBadge } from "@/components/SkillBadge"
import { CategoryBadge } from "@/components/CategoryBadge"

type ListResponse<T> = { items: T[] }

export default function ProfileCompany() {
  const session = useAuthStore((s) => s.session)
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Obtenir le tab depuis l'URL (ex: ?tab=projects)
  const initialTab = searchParams.get("tab") || "profile"

  // Hook pour les messages non lus
  const unreadCount = useUnreadMessages(session?.user.id || null, "company")

  // État profil entreprise
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    website: "",
    description: "",
  })
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState(false)

  // État projets
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [skills, setSkills] = useState<{ id: number; name: string }[]>([])
  const [keywords, setKeywords] = useState<{ id: number; label: string }[]>([])
  const [loading, setLoading] = useState(true)

  // État pour la modal de confirmation de suppression
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<number | null>(null)

  // État candidatures
  const [applications, setApplications] = useState<any[]>([])
  const [loadingApplications, setLoadingApplications] = useState(true)

  // Filtres
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>("all")
  const [projectCategoryFilter, setProjectCategoryFilter] = useState<string>("all")
  const [projectSearchQuery, setProjectSearchQuery] = useState("")
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<string>("all")
  const [applicationProjectFilter, setApplicationProjectFilter] = useState<string>("all")

  // Modal création/édition catégorie
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryForm, setCategoryForm] = useState({ name: "" })
  const [categoryLoading, setCategoryLoading] = useState(false)
  const [deleteCategoryConfirmOpen, setDeleteCategoryConfirmOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<number | null>(null)

  // Modal création/édition projet
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [projectForm, setProjectForm] = useState<{
    title: string
    description: string
    category_id: number
    is_open: number
    skill_ids: number[]
    keyword_ids: number[]
  }>({
    title: "",
    description: "",
    category_id: 0,
    is_open: 1,
    skill_ids: [],
    keyword_ids: [],
  })

  useEffect(() => {
    if (!session || session.role !== "company") {
      navigate("/login")
      return
    }

    // Charger le profil de l'entreprise
    if (session.user) {
      setProfileForm({
        name: (session.user as any).name || "",
        email: session.user.email || "",
        website: (session.user as any).website || "",
        description: (session.user as any).description || "",
      })
    }

    loadProjects()
    loadOptions()
    loadApplications()
  }, [session, navigate])

  async function loadProjects() {
    setLoading(true)
    try {
      const res = await api.get<ListResponse<Project>>('/api/projects')
      // Filtrer les projets de cette entreprise
      const myProjects = res.items.filter(p => p.company_id === session?.user.id)
      setProjects(myProjects)
    } catch (error) {
      console.error("Erreur lors du chargement des projets", error)
    } finally {
      setLoading(false)
    }
  }

  async function loadOptions() {
    try {
      const [cat, sk, kw] = await Promise.all([
        api.get<ListResponse<Category>>('/api/categories'),
        api.get<ListResponse<{ id: number; name: string }>>('/api/skills'),
        api.get<ListResponse<{ id: number; label: string }>>('/api/keywords'),
      ])
      setCategories(cat.items)
      setSkills(sk.items)
      setKeywords(kw.items)
    } catch (error) {
      console.error("Erreur lors du chargement des options", error)
    }
  }

  async function loadApplications() {
    if (!session?.user.id) return
    setLoadingApplications(true)
    try {
      const res = await api.get<{ items: any[] }>(`/api/applications/by-company/${session.user.id}`)
      setApplications(res.items)
    } catch (error) {
      console.error("Erreur lors du chargement des candidatures", error)
    } finally {
      setLoadingApplications(false)
    }
  }

  // Gestion des catégories
  async function saveCategory() {
    if (!categoryForm.name.trim()) {
      showToast("Le nom de la catégorie est requis", "error")
      return
    }

    setCategoryLoading(true)
    try {
      if (editingCategory) {
        // Modification
        await api.patch(`/api/categories/${editingCategory.id}`, { name: categoryForm.name })
        showToast("Catégorie mise à jour avec succès", "success")
      } else {
        // Création
        await api.post('/api/categories', { name: categoryForm.name })
        showToast("Catégorie créée avec succès", "success")
      }

      setShowCategoryModal(false)
      setCategoryForm({ name: "" })
      setEditingCategory(null)
      await loadOptions() // Recharger les catégories
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de l'enregistrement", "error")
    } finally {
      setCategoryLoading(false)
    }
  }

  function openEditCategory(category: Category) {
    setEditingCategory(category)
    setCategoryForm({ name: category.name })
    setShowCategoryModal(true)
  }

  function openNewCategory() {
    setEditingCategory(null)
    setCategoryForm({ name: "" })
    setShowCategoryModal(true)
  }

  async function confirmDeleteCategory() {
    if (!categoryToDelete) return

    try {
      await api.delete(`/api/categories/${categoryToDelete}`)
      showToast("Catégorie supprimée avec succès", "success")
      await loadOptions()
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la suppression", "error")
    } finally {
      setDeleteCategoryConfirmOpen(false)
      setCategoryToDelete(null)
    }
  }

  async function updateApplicationStatus(applicationId: number, status: string) {
    try {
      await api.patch(`/api/applications/${applicationId}/status`, { status })
      showToast(`Candidature ${status === 'accepted' ? 'acceptée' : 'rejetée'}`, "success")
      // Recharger les candidatures
      await loadApplications()
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la mise à jour", "error")
    }
  }

  async function updateProfile() {
    if (!session?.user.id) return
    setProfileLoading(true)
    setProfileSuccess(false)
    try {
      await api.patch(`/api/companies/${session.user.id}`, profileForm)
      // Mettre à jour le store Zustand avec les nouvelles infos
      const updatedUser = { ...session.user, ...profileForm }
      useAuthStore.setState({ session: { ...session, user: updatedUser } })
      setProfileSuccess(true)
      setTimeout(() => setProfileSuccess(false), 3000)
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la mise à jour", "error")
    } finally {
      setProfileLoading(false)
    }
  }

  function openCreateProject() {
    setEditingProject(null)
    setProjectForm({
      title: "",
      description: "",
      category_id: 0,
      is_open: 1,
      skill_ids: [],
      keyword_ids: [],
    })
    setShowProjectModal(true)
  }

  function openEditProject(project: Project) {
    setEditingProject(project)
    setProjectForm({
      title: project.title,
      description: project.description,
      category_id: project.category_id,
      is_open: project.is_open,
      skill_ids: project.skills?.map(s => s.id) || [],
      keyword_ids: project.keywords?.map(k => k.id) || [],
    })
    setShowProjectModal(true)
  }

  async function saveProject() {
    if (!session?.user.id) return

    const payload = {
      ...projectForm,
      company_id: session.user.id,
    }

    try {
      if (editingProject) {
        await api.put(`/api/projects/${editingProject.id}`, payload)
      } else {
        await api.post('/api/projects', payload)
      }
      setShowProjectModal(false)
      await loadProjects()
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la sauvegarde", "error")
    }
  }

  function handleDeleteClick(id: number) {
    setProjectToDelete(id)
    setDeleteConfirmOpen(true)
  }

  async function confirmDeleteProject() {
    if (!projectToDelete) return
    try {
      await api.delete(`/api/projects/${projectToDelete}`)
      await loadProjects()
      showToast("Projet supprimé avec succès", "success")
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la suppression", "error")
    } finally {
      setProjectToDelete(null)
    }
  }

  function toggleSkill(id: number) {
    setProjectForm(f => {
      const set = new Set(f.skill_ids)
      if (set.has(id)) set.delete(id); else set.add(id)
      return { ...f, skill_ids: Array.from(set) }
    })
  }

  function toggleKeyword(id: number) {
    setProjectForm(f => {
      const set = new Set(f.keyword_ids)
      if (set.has(id)) set.delete(id); else set.add(id)
      return { ...f, keyword_ids: Array.from(set) }
    })
  }

  // Projets filtrés
  const filteredProjects = useMemo(() => {
    let filtered = projects

    // Recherche textuelle
    if (projectSearchQuery.trim()) {
      const query = projectSearchQuery.toLowerCase()
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category_name?.toLowerCase().includes(query) ||
        p.skills?.some(s => s.name.toLowerCase().includes(query))
      )
    }

    // Filtre par statut
    if (projectStatusFilter !== "all") {
      const isOpen = projectStatusFilter === "open" ? 1 : 0
      filtered = filtered.filter(p => p.is_open === isOpen)
    }

    // Filtre par catégorie
    if (projectCategoryFilter !== "all") {
      filtered = filtered.filter(p => p.category_id === parseInt(projectCategoryFilter))
    }

    return filtered
  }, [projects, projectStatusFilter, projectCategoryFilter, projectSearchQuery])

  // Candidatures filtrées
  const filteredApplications = useMemo(() => {
    let filtered = applications

    if (applicationStatusFilter !== "all") {
      filtered = filtered.filter(app => app.status === applicationStatusFilter)
    }

    if (applicationProjectFilter !== "all") {
      filtered = filtered.filter(app => app.project_id === parseInt(applicationProjectFilter))
    }

    return filtered
  }, [applications, applicationStatusFilter, applicationProjectFilter])

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10">
            <Building2 className="h-6 w-6 text-pink-600" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Mon Profil Entreprise</h1>
            <p className="text-muted-foreground">
              Gérez votre profil, projets et candidatures
            </p>
          </div>
        </div>
      </motion.div>

      {/* Tabs Navigation */}
      <Tabs defaultValue={initialTab} className="space-y-6">
        <div className="bg-white rounded-lg p-1 shadow-sm overflow-x-auto">
          <TabsList className="inline-flex w-full sm:grid sm:grid-cols-5 gap-1 bg-transparent min-w-max sm:min-w-0">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Profil
            </TabsTrigger>
            <TabsTrigger value="projects" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Projets
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              Catégories
            </TabsTrigger>
            <TabsTrigger value="applications" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Candidatures
            </TabsTrigger>
            <TabsTrigger value="messages" className="flex items-center gap-2 relative">
              <MessageSquare className="h-4 w-4" />
              Messages
              {unreadCount > 0 && (
                <Badge variant="destructive" className="h-5 min-w-[20px] px-1.5 text-xs animate-pulse">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab: Profil */}
        <TabsContent value="profile">
          <Card className="bg-white border-0">
            <CardHeader>
              <CardTitle className="text-xl">Informations générales</CardTitle>
              <CardDescription>Modifiez les informations de votre entreprise</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nom de l'entreprise</Label>
                  <Input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm(f => ({ ...f, name: e.target.value }))}
                    className="h-11 apple-input-focus"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm(f => ({ ...f, email: e.target.value }))}
                    className="h-11 apple-input-focus"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Site web</Label>
                <Input
                  type="url"
                  value={profileForm.website}
                  onChange={(e) => setProfileForm(f => ({ ...f, website: e.target.value }))}
                  className="h-11 apple-input-focus"
                  placeholder="https://votresite.com"
                />
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={profileForm.description}
                  onChange={(e) => setProfileForm(f => ({ ...f, description: e.target.value }))}
                  className="min-h-[100px] apple-input-focus resize-none"
                  placeholder="Présentez votre entreprise..."
                />
              </div>

              <div className="flex items-center gap-3">
                <Button
                  onClick={updateProfile}
                  disabled={profileLoading}
                  className="bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
                >
                  {profileLoading ? "Enregistrement..." : "Enregistrer les modifications"}
                </Button>
                {profileSuccess && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-2 text-green-600"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="text-sm font-medium">Enregistré !</span>
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Projets */}
        <TabsContent value="projects">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Mes Projets</h2>
              <Button
                onClick={openCreateProject}
                className="gap-2 bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
              >
                <Plus className="h-4 w-4" />
                Créer un projet
              </Button>
            </div>

            {/* Filtres projets */}
            <Card className="bg-white border-0">
              <CardContent className="pt-6 space-y-4">
                {/* Barre de recherche */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Rechercher par titre, description, compétences..."
                    value={projectSearchQuery}
                    onChange={(e) => setProjectSearchQuery(e.target.value)}
                    className="pl-10 h-11 apple-input-focus"
                  />
                </div>

                {/* Filtres */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Filtres:</span>
                  </div>

                  <Select value={projectStatusFilter} onValueChange={setProjectStatusFilter}>
                    <SelectTrigger className="h-9 w-[140px] bg-white dark:bg-white text-black dark:text-black">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                      <SelectItem value="all">Tous les statuts</SelectItem>
                      <SelectItem value="open">Ouverts</SelectItem>
                      <SelectItem value="closed">Fermés</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={projectCategoryFilter} onValueChange={setProjectCategoryFilter}>
                    <SelectTrigger className="h-9 w-[160px] bg-white dark:bg-white text-black dark:text-black">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                      <SelectItem value="all">Toutes catégories</SelectItem>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {(projectStatusFilter !== "all" || projectCategoryFilter !== "all" || projectSearchQuery) && (
                    <Badge variant="secondary">
                      {filteredProjects.length} projet{filteredProjects.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            {loading ? (
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(2)].map((_, i) => (
                  <Card key={i} className="bg-white border-0 animate-pulse">
                    <CardHeader>
                      <div className="h-6 bg-muted rounded w-3/4" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : projects.length === 0 ? (
              <Card className="bg-white border-0">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground mb-4">Vous n'avez pas encore créé de projet</p>
                  <Button onClick={openCreateProject} variant="outline">
                    Créer votre premier projet
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredProjects.map((project, index) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                    >
                      <Card className="bg-white border-0 hover:shadow-lg transition-shadow">
                        <CardHeader>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <Badge variant={project.is_open === 1 ? "default" : "secondary"}>
                                  {project.is_open === 1 ? "Ouvert" : "Fermé"}
                                </Badge>
                                {project.category_name && (
                                  <CategoryBadge name={project.category_name} />
                                )}
                              </div>
                              <CardTitle className="text-lg">{project.title}</CardTitle>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {project.description}
                          </p>

                          {project.skills && project.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {project.skills.slice(0, 3).map(skill => (
                                <SkillBadge key={skill.id} name={skill.name} />
                              ))}
                              {project.skills.length > 3 && (
                                <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                                  +{project.skills.length - 3}
                                </Badge>
                              )}
                            </div>
                          )}

                          <div className="flex gap-2 pt-2">
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="flex-1"
                            >
                              <Link to={`/projects/${project.id}`}>
                                <Eye className="h-4 w-4 mr-2" />
                                Voir
                              </Link>
                            </Button>
                            <Button
                              onClick={() => openEditProject(project)}
                              variant="outline"
                              size="sm"
                              className="flex-1"
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Éditer
                            </Button>
                            <Button
                              onClick={() => handleDeleteClick(project.id)}
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:text-destructive bg-red-500 hover:bg-red-600 text-white dark:bg-red-500 dark:hover:bg-red-600 dark:text-white"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </TabsContent>

        {/* Tab: Catégories */}
        <TabsContent value="categories">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Catégories</h2>
                <p className="text-sm text-muted-foreground">
                  Gérez les catégories de projets disponibles sur la plateforme
                </p>
              </div>
              <Button
                onClick={openNewCategory}
                className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nouvelle catégorie
              </Button>
            </div>

            <Card className="bg-white border-0">
              <CardContent className="pt-6">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto" />
                    <p className="text-sm text-muted-foreground mt-2">Chargement...</p>
                  </div>
                ) : categories.length === 0 ? (
                  <div className="text-center py-12">
                    <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground">Aucune catégorie disponible</p>
                    <Button
                      onClick={openNewCategory}
                      variant="outline"
                      className="mt-4"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Créer la première catégorie
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <AnimatePresence>
                      {categories.map((category, index) => (
                        <motion.div
                          key={category.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.2, delay: index * 0.05 }}
                        >
                          <Card className="group hover:shadow-lg transition-all duration-200 border border-border/50 hover:border-green-500/30">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10 group-hover:bg-green-500/20 transition-colors">
                                    <FolderOpen className="h-5 w-5 text-green-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold truncate">{category.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {projects.filter(p => p.category_id === category.id).length} projet(s)
                                    </p>
                                  </div>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEditCategory(category)}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Edit className="h-4 w-4 text-blue-600" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setCategoryToDelete(category.id)
                                      setDeleteCategoryConfirmOpen(true)
                                    }}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Trash2 className="h-4 w-4 text-red-600" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Tab: Candidatures */}
        <TabsContent value="applications">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Candidatures reçues</h2>
                <p className="text-sm text-muted-foreground">
                  Gérez les candidatures pour vos projets
                </p>
              </div>
              <Badge variant="secondary" className="text-lg">
                {applications.length} total
              </Badge>
            </div>

            {/* Filtres candidatures */}
            <Card className="bg-white border-0">
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Filtres:</span>
                  </div>

                  <Select value={applicationStatusFilter} onValueChange={setApplicationStatusFilter}>
                    <SelectTrigger className="h-9 w-[140px] bg-white dark:bg-white text-black dark:text-black">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                      <SelectItem value="all">Tous les statuts</SelectItem>
                      <SelectItem value="pending">En attente</SelectItem>
                      <SelectItem value="accepted">Acceptées</SelectItem>
                      <SelectItem value="rejected">Rejetées</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={applicationProjectFilter} onValueChange={setApplicationProjectFilter}>
                    <SelectTrigger className="h-9 w-[180px] bg-white dark:bg-white text-black dark:text-black">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                      <SelectItem value="all">Tous les projets</SelectItem>
                      {projects.map(proj => (
                        <SelectItem key={proj.id} value={proj.id.toString()}>
                          {proj.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {(applicationStatusFilter !== "all" || applicationProjectFilter !== "all") && (
                    <Badge variant="secondary">
                      {filteredApplications.length} résultat{filteredApplications.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Liste des candidatures */}
            {loadingApplications ? (
              <p className="text-muted-foreground text-center py-8">Chargement...</p>
            ) : filteredApplications.length === 0 ? (
              <Card className="bg-white border-0">
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">
                    {applications.length === 0
                      ? "Aucune candidature pour le moment"
                      : "Aucune candidature ne correspond aux filtres"}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredApplications.map((app, index) => (
                    <motion.div
                      key={app.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                    >
                      <Card className="bg-white border-0 hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 flex-shrink-0">
                                <Users className="h-6 w-6 text-blue-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <CardTitle className="text-lg truncate">
                                    {app.first_name} {app.last_name}
                                  </CardTitle>
                                  <Badge variant="outline" className="text-xs flex-shrink-0">
                                    {app.experience_level === 'junior' ? 'Junior' : 'Apprenti'}
                                  </Badge>
                                </div>
                                <CardDescription className="text-sm flex items-center gap-1">
                                  <Mail className="h-3.5 w-3.5" />
                                  {app.email}
                                </CardDescription>
                                <div className="flex items-center gap-1 mt-1">
                                  <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                                  <Link
                                    to={`/projects/${app.project_id}`}
                                    className="text-sm font-medium text-pink-600 hover:underline underline-offset-2"
                                  >
                                    {app.project_title}
                                  </Link>
                                </div>
                              </div>
                            </div>
                            <Badge
                              variant={
                                app.status === 'pending' ? 'secondary' :
                                  app.status === 'accepted' ? 'default' : 'outline'
                              }
                              className={
                                app.status === 'rejected'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : app.status === 'accepted'
                                    ? 'bg-green-100 text-green-800 border-green-300'
                                    : ''
                              }
                            >
                              {app.status === 'pending' && '⏳ En attente'}
                              {app.status === 'accepted' && '✓ Acceptée'}
                              {app.status === 'rejected' && '✗ Rejetée'}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Message de motivation */}
                          <div className="p-3 bg-muted/30 rounded-lg border">
                            <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5" />
                              Message de motivation
                            </p>
                            <p className="text-sm leading-relaxed">{app.message}</p>
                          </div>

                          {/* Bio */}
                          {app.bio && (
                            <div className="text-sm text-muted-foreground">
                              <span className="font-medium">À propos :</span> {app.bio}
                            </div>
                          )}

                          {/* Compétences */}
                          {app.developer_skills && app.developer_skills.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-2">Compétences</p>
                              <div className="flex flex-wrap gap-1.5">
                                {app.developer_skills.map((skill: any) => (
                                  <SkillBadge key={skill.id} name={skill.name} />
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Date */}
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-3 border-t">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(app.created_at).toLocaleDateString('fr-FR')} à {new Date(app.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </div>

                          {/* Actions */}
                          {app.status === 'pending' && (
                            <div className="flex gap-2 pt-3">
                              <Button
                                onClick={() => updateApplicationStatus(app.id, 'accepted')}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white dark:bg-green-600 dark:hover:bg-green-700 dark:text-white"
                                size="sm"
                              >
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Accepter
                              </Button>
                              <Button
                                onClick={() => updateApplicationStatus(app.id, 'rejected')}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white dark:bg-red-600 dark:hover:bg-red-700 dark:text-white"
                                size="sm"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Rejeter
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </TabsContent>

        {/* Tab: Messages */}
        <TabsContent value="messages" className="mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <MessagingInterface userId={session?.user.id || 0} userRole="company" />
          </motion.div>
        </TabsContent>
      </Tabs>

      {/* Dialog création/édition catégorie */}
      <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
        <DialogContent className="max-w-md bg-white dark:bg-white text-black dark:text-black">
          <DialogHeader>
            <DialogTitle className="text-black dark:text-black">
              {editingCategory ? "Modifier la catégorie" : "Nouvelle catégorie"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="category-name">Nom de la catégorie *</Label>
              <Input
                id="category-name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ name: e.target.value })}
                placeholder="Ex: Application web, Application mobile..."
                className="mt-1"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                onClick={saveCategory}
                disabled={categoryLoading || !categoryForm.name.trim()}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              >
                {categoryLoading ? "Enregistrement..." : editingCategory ? "Modifier" : "Créer"}
              </Button>
              <Button
                onClick={() => setShowCategoryModal(false)}
                variant="outline"
              >
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de confirmation de suppression de catégorie */}
      <ConfirmDialog
        open={deleteCategoryConfirmOpen}
        onOpenChange={setDeleteCategoryConfirmOpen}
        onConfirm={confirmDeleteCategory}
        title="Supprimer la catégorie"
        description="Êtes-vous sûr de vouloir supprimer cette catégorie ? Cette action est irréversible. Les projets utilisant cette catégorie devront être mis à jour."
        confirmText="Supprimer"
        cancelText="Annuler"
        variant="danger"
      />

      {/* Dialog création/édition projet */}
      <Dialog open={showProjectModal} onOpenChange={setShowProjectModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-white text-black dark:text-black">
          <DialogHeader>
            <DialogTitle className="text-black dark:text-black">
              {editingProject ? "Éditer le projet" : "Créer un nouveau projet"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Titre du projet *</Label>
              <Input
                value={projectForm.title}
                onChange={(e) => setProjectForm(f => ({ ...f, title: e.target.value }))}
                className="h-11 apple-input-focus"
                placeholder="Ex: Application mobile de gestion"
              />
            </div>

            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea
                value={projectForm.description}
                onChange={(e) => setProjectForm(f => ({ ...f, description: e.target.value }))}
                className="min-h-[120px] apple-input-focus resize-none"
                placeholder="Décrivez le projet en détail..."
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Catégorie *</Label>
                <Select
                  value={projectForm.category_id.toString()}
                  onValueChange={(v) => setProjectForm(f => ({ ...f, category_id: parseInt(v) }))}
                >
                  <SelectTrigger className="h-11 apple-input-focus bg-white dark:bg-white text-black dark:text-black">
                    <SelectValue placeholder="Choisir..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Statut</Label>
                <Select
                  value={projectForm.is_open.toString()}
                  onValueChange={(v) => setProjectForm(f => ({ ...f, is_open: parseInt(v) }))}
                >
                  <SelectTrigger className="h-11 apple-input-focus bg-white dark:bg-white text-black dark:text-black">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                    <SelectItem value="1">Ouvert</SelectItem>
                    <SelectItem value="0">Fermé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Compétences requises</Label>
              <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-2 border rounded-md">
                {skills.map(skill => (
                  <label
                    key={skill.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={projectForm.skill_ids.includes(skill.id)}
                      onChange={() => toggleSkill(skill.id)}
                      className="rounded"
                    />
                    <span className="text-sm">{skill.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Mots-clés</Label>
              <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto p-2 border rounded-md">
                {keywords.map(keyword => (
                  <label
                    key={keyword.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={projectForm.keyword_ids.includes(keyword.id)}
                      onChange={() => toggleKeyword(keyword.id)}
                      className="rounded"
                    />
                    <span className="text-sm">{keyword.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={saveProject}
                className="flex-1 bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
                disabled={!projectForm.title || !projectForm.description || projectForm.category_id === 0}
              >
                {editingProject ? "Enregistrer les modifications" : "Créer le projet"}
              </Button>
              <Button
                onClick={() => setShowProjectModal(false)}
                variant="outline"
              >
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de confirmation de suppression */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        onConfirm={confirmDeleteProject}
        title="Supprimer le projet"
        description="Êtes-vous sûr de vouloir supprimer ce projet ? Cette action est irréversible."
        confirmText="Supprimer"
        cancelText="Annuler"
        variant="danger"
      />
    </div>
  )
}

