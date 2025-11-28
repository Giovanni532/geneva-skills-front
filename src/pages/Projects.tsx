import { useEffect, useState, useMemo } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/toast"
import type { Project, Category } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Link, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { Briefcase, Search, Building2, FolderOpen, Tag } from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { ApplyModal } from "@/components/ApplyModal"
import { SkillBadge } from "@/components/SkillBadge"
import { CategoryBadge } from "@/components/CategoryBadge"

type ListResponse<T> = { items: T[] }

// Page d'affichage des projets avec recherche/filtrage
export default function Projects() {
  const { showToast } = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedSkills, setSelectedSkills] = useState<number[]>([])
  const [allSkills, setAllSkills] = useState<{ id: number; name: string }[]>([])
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  // État modal de candidature
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [selectedProject, setSelectedProject] = useState<any>(null)

  // État candidatures du développeur
  const [myApplications, setMyApplications] = useState<any[]>([])
  const [_loadingApplications, setLoadingApplications] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [p, cat, skills] = await Promise.all([
        api.get<ListResponse<Project>>('/api/projects'),
        api.get<ListResponse<Category>>('/api/categories'),
        api.get<ListResponse<{ id: number; name: string }>>('/api/skills')
      ])
      setProjects(p.items)
      setCategories(cat.items)
      setAllSkills(skills.items)
    } catch (error) {
      console.error("Erreur lors du chargement des projets", error)
    } finally {
      setLoading(false)
    }
  }

  // Toggle sélection de compétence
  const toggleSkill = (skillId: number) => {
    setSelectedSkills(prev =>
      prev.includes(skillId)
        ? prev.filter(id => id !== skillId)
        : [...prev, skillId]
    )
  }

  async function loadMyApplications() {
    if (!session?.user.id || session.role !== "developer") return
    setLoadingApplications(true)
    try {
      const res = await api.get<{ items: any[] }>(`/api/applications/by-developer/${session.user.id}`)
      setMyApplications(res.items)
    } catch (error) {
      console.error("Erreur lors du chargement des candidatures", error)
    } finally {
      setLoadingApplications(false)
    }
  }

  useEffect(() => {
    // Rediriger les entreprises vers leur profil
    if (session && session.role === "company") {
      navigate("/profile/company")
      return
    }

    load()
    loadMyApplications()
  }, [session, navigate])

  // Filtrage des projets
  const filteredProjects = useMemo(() => {
    let filtered = projects

    // Filtre par recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(project =>
        project.title.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        project.company_name?.toLowerCase().includes(query) ||
        project.category_name?.toLowerCase().includes(query) ||
        project.skills?.some(skill => skill.name.toLowerCase().includes(query)) ||
        project.keywords?.some(kw => kw.label.toLowerCase().includes(query))
      )
    }

    // Filtre par catégorie
    if (categoryFilter !== "all") {
      filtered = filtered.filter(project => project.category_id === parseInt(categoryFilter))
    }

    // Filtre par statut
    if (statusFilter === "open") {
      filtered = filtered.filter(project => project.is_open === 1)
    } else if (statusFilter === "closed") {
      filtered = filtered.filter(project => project.is_open === 0)
    }

    // Filtre par compétences sélectionnées (doit avoir TOUTES les compétences sélectionnées)
    if (selectedSkills.length > 0) {
      filtered = filtered.filter(project =>
        selectedSkills.every(skillId =>
          project.skills?.some(projSkill => projSkill.id === skillId)
        )
      )
    }

    return filtered
  }, [projects, searchQuery, categoryFilter, statusFilter, selectedSkills])

  function handleApply(project: Project) {
    if (!session) {
      navigate("/login")
    } else if (session.role === "developer") {
      // Vérifier si déjà postulé
      const alreadyApplied = myApplications.some(app => app.project_id === project.id)
      if (alreadyApplied) {
        showToast("Vous avez déjà postulé à ce projet !", "info")
        return
      }
      setSelectedProject(project)
      setShowApplyModal(true)
    } else {
      showToast("Seuls les développeurs peuvent postuler aux projets", "error")
    }
  }

  async function onApplicationSuccess() {
    // Recharger les candidatures après envoi
    await loadMyApplications()
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10">
              <Briefcase className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Projets</h1>
              <p className="text-muted-foreground">
                Découvrez les opportunités pour développer vos compétences
              </p>
            </div>
          </div>

          {session?.role === "company" && (
            <Button
              onClick={() => navigate("/projects/new")}
              className="bg-pink-600 hover:bg-pink-700 text-white"
            >
              + Créer un projet
            </Button>
          )}
        </div>

        {/* Barre de recherche et filtres */}
        <Card className="bg-white border-0">
          <CardContent className="pt-6 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Rechercher par titre, description, entreprise, compétences..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 apple-input-focus"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">Catégorie :</span>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-10 apple-input-focus bg-white dark:bg-white text-black dark:text-black w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                    <SelectItem value="all">Toutes</SelectItem>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">Statut :</span>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 apple-input-focus bg-white dark:bg-white text-black dark:text-black w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                    <SelectItem value="all">Tous</SelectItem>
                    <SelectItem value="open">Ouverts</SelectItem>
                    <SelectItem value="closed">Fermés</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Filtre par compétences */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Filtrer par compétences requises {selectedSkills.length > 0 && `(${selectedSkills.length})`}
                </span>
                {selectedSkills.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedSkills([])}
                    className="h-7 text-xs"
                  >
                    Réinitialiser
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-2 border rounded-md bg-gray-50">
                {allSkills.map(skill => (
                  <label
                    key={skill.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer hover:bg-white transition-colors bg-white"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSkills.includes(skill.id)}
                      onChange={() => toggleSkill(skill.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm">{skill.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {(searchQuery || categoryFilter !== "all" || statusFilter !== "all" || selectedSkills.length > 0) && (
              <p className="text-sm text-muted-foreground">
                {filteredProjects.length} projet{filteredProjects.length > 1 ? 's' : ''} trouvé{filteredProjects.length > 1 ? 's' : ''}
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Liste des projets */}
      {loading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4 md:grid-cols-2"
        >
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-white border-0 animate-pulse">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-3/4 mb-2" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-muted rounded w-full mb-2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </motion.div>
      ) : filteredProjects.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Card className="bg-white border-0">
            <CardContent className="py-12 text-center">
              <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">
                {searchQuery || categoryFilter !== "all" || statusFilter !== "all"
                  ? "Aucun projet ne correspond à vos critères"
                  : "Aucun projet disponible pour le moment"}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4 md:grid-cols-2"
        >
          {filteredProjects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card className="bg-white border-0 h-full hover:shadow-lg transition-shadow duration-300">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <Badge variant={project.is_open === 1 ? "default" : "secondary"}>
                      {project.is_open === 1 ? "Ouvert" : "Fermé"}
                    </Badge>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 flex-shrink-0">
                      <FolderOpen className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                  <CardTitle className="text-xl font-semibold mb-2">
                    {project.title}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-1.5 text-sm">
                    <Building2 className="h-3.5 w-3.5" />
                    {project.company_name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {project.description}
                  </p>

                  {project.category_name && (
                    <CategoryBadge name={project.category_name} />
                  )}

                  {project.skills && project.skills.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Tag className="h-3.5 w-3.5" />
                        <span>Compétences requises</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {project.skills.slice(0, 4).map(skill => (
                          <SkillBadge
                            key={skill.id}
                            name={skill.name}
                          />
                        ))}
                        {project.skills.length > 4 && (
                          <Badge variant="secondary" className="text-xs font-normal bg-gray-100 text-gray-600">
                            +{project.skills.length - 4}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 flex gap-2">
                    <Button
                      asChild
                      variant="outline"
                      className="flex-1"
                      size="sm"
                    >
                      <Link to={`/projects/${project.id}`}>
                        Voir détails
                      </Link>
                    </Button>

                    {session?.role === "developer" && project.is_open === 1 && (
                      <Button
                        onClick={() => handleApply(project)}
                        disabled={myApplications.some(app => app.project_id === project.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white dark:bg-green-600 dark:hover:bg-green-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        size="sm"
                      >
                        {myApplications.some(app => app.project_id === project.id) ? 'Déjà postulé' : 'Postuler'}
                      </Button>
                    )}
                  </div>

                  {!session && project.is_open === 1 && (
                    <p className="text-xs text-center text-muted-foreground pt-2">
                      Connectez-vous pour postuler
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Modal de candidature */}
      <ApplyModal
        open={showApplyModal}
        onOpenChange={setShowApplyModal}
        project={selectedProject}
        onSuccess={onApplicationSuccess}
      />
    </div>
  )
}


