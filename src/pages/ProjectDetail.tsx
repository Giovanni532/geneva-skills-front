import { useEffect, useState, useMemo } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/toast"
import type { Project, Developer } from "@/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { ArrowLeft, Building2, Briefcase, Tag, User2, MessageCircle, TrendingUp } from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { ApplyModal } from "@/components/ApplyModal"
import { ContactDeveloperModal } from "@/components/ContactDeveloperModal"
import { SkillBadge } from "@/components/SkillBadge"
import { KeywordBadge } from "@/components/KeywordBadge"
import { CategoryBadge } from "@/components/CategoryBadge"

// Calcul du score de matching


// Project detail avec matching des développeurs
export default function ProjectDetail() {
  const { id } = useParams()
  const { showToast } = useToast()
  const [project, setProject] = useState<Project | null>(null)
  const [developers, setDevelopers] = useState<Developer[]>([])
  const [loading, setLoading] = useState(true)
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  // État modal de candidature
  const [showApplyModal, setShowApplyModal] = useState(false)

  // État candidatures du développeur
  const [alreadyApplied, setAlreadyApplied] = useState(false)

  // État modal de contact
  const [showContactModal, setShowContactModal] = useState(false)
  const [selectedDeveloper, setSelectedDeveloper] = useState<Developer | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const projectData = await api.get<Project>(`/api/projects/${id}`)
        setProject(projectData)

        // Charger les développeurs matchés avec le backend
        const matchingData = await api.get<{ items: any[] }>(`/api/matching/developers-for-project/${id}`)
        setDevelopers(matchingData.items.map((item: any) => ({
          ...item.developer,
          matchScore: item.matchScore,
          matchedSkills: item.matchedSkills,
        })))

        // Charger les candidatures du développeur si connecté
        if (session?.role === "developer" && session.user.id) {
          const applicationsData = await api.get<{ items: any[] }>(`/api/applications/by-developer/${session.user.id}`)
          // Vérifier si déjà postulé à ce projet
          setAlreadyApplied(applicationsData.items.some((app: any) => app.project_id === parseInt(id!)))
        }
      } catch (error) {
        console.error("Erreur lors du chargement", error)
      } finally {
        setLoading(false)
      }
    }
    if (id) load()
  }, [id, session])

  // Développeurs matchés (déjà triés par le backend)
  const matchedDevelopers = useMemo(() => {
    return developers
  }, [developers])

  function handleApply() {
    if (!session) {
      navigate("/login")
    } else if (session.role === "developer" && project) {
      if (alreadyApplied) {
        showToast("Vous avez déjà postulé à ce projet !", "info")
        return
      }
      setShowApplyModal(true)
    }
  }

  async function onApplicationSuccess() {
    // Mettre à jour l'état après candidature
    setAlreadyApplied(true)
  }

  function handleContact(developerId: number) {
    if (!session) {
      navigate("/login")
      return
    }

    if (session.role !== "company") {
      showToast("Seules les entreprises peuvent contacter des développeurs depuis cette page", "error")
      return
    }

    // Trouver le développeur et ouvrir le modal
    const developer = developers.find(d => d.id === developerId)
    if (developer) {
      setSelectedDeveloper(developer)
      setShowContactModal(true)
    }
  }

  async function sendMessageToDeveloper(subject: string, body: string) {
    if (!selectedDeveloper || !session || !project) return

    try {
      // Vérifier si une application existe déjà pour ce projet/développeur
      let applicationId: number | undefined

      try {
        const existingApps = await api.get<{ items: any[] }>(`/api/applications/by-company/${session.user.id}`)
        const existing = existingApps.items.find(
          app => app.project_id === project.id && app.developer_id === selectedDeveloper.id
        )

        if (existing) {
          applicationId = existing.id
        }
      } catch (e) {
        console.log("Pas d'applications existantes")
      }

      // Créer une application (proposition) si elle n'existe pas
      if (!applicationId) {
        const appResponse = await api.post<{ id: number }>('/api/applications', {
          project_id: project.id,
          developer_id: selectedDeveloper.id,
          message: `Proposition de l'entreprise pour le projet "${project.title}"`,
          status: 'pending'
        })
        applicationId = appResponse.id
      }

      // Envoyer le message avec application_id pour créer la bulle de proposition
      await api.post("/api/messages", {
        sender_company_id: session.user.id,
        receiver_developer_id: selectedDeveloper.id,
        project_id: project.id,
        application_id: applicationId,  // Inclure application_id
        subject,
        body
      })

      showToast("Message envoyé avec succès", "success")
      // Rediriger vers l'onglet messages du profil
      navigate("/profile/company?tab=messages")
    } catch (error) {
      console.error("Erreur lors de l'envoi du message", error)
      showToast("Erreur lors de l'envoi du message", "error")
      throw error
    }
  }


  if (loading) {
    return (
      <div className="space-y-4">
        <Card className="bg-white border-0 animate-pulse">
          <CardHeader>
            <div className="h-8 bg-muted rounded w-3/4 mb-2" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </CardHeader>
          <CardContent>
            <div className="h-4 bg-muted rounded w-full mb-2" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!project) {
    const backDestination = session?.role === "company"
      ? "/profile/company?tab=projects"
      : "/projects"

    return (
      <Card className="bg-white border-0">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Projet introuvable</p>
          <Button asChild variant="outline" className="mt-4">
            <Link to={backDestination}>
              {session?.role === "company" ? "Retour à mes projets" : "Retour aux projets"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Déterminer la destination du bouton retour selon le rôle
  const backDestination = session?.role === "company"
    ? "/profile/company?tab=projects"
    : "/projects"

  const backLabel = session?.role === "company"
    ? "Retour à mes projets"
    : "Retour aux projets"

  return (
    <div className="space-y-6">
      {/* Bouton retour contextuel */}
      <Button
        onClick={() => navigate(backDestination)}
        variant="ghost"
        size="sm"
        className="gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Button>

      {/* Détails du projet */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="bg-white border-0">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant={project.is_open === 1 ? "default" : "secondary"}>
                    {project.is_open === 1 ? "Ouvert" : "Fermé"}
                  </Badge>
                  {project.category_name && (
                    <CategoryBadge name={project.category_name} />
                  )}
                </div>
                <CardTitle className="text-3xl font-semibold tracking-tight">
                  {project.title}
                </CardTitle>
                <CardDescription className="flex items-center gap-2 text-base">
                  <Building2 className="h-4 w-4" />
                  {project.company_name}
                </CardDescription>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-green-500/10 flex-shrink-0">
                <Briefcase className="h-7 w-7 text-green-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">{project.description}</p>
            </div>

            {project.skills && project.skills.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Compétences requises ({project.skills.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {project.skills.map(skill => (
                    <SkillBadge key={skill.id} name={skill.name} />
                  ))}
                </div>
              </div>
            )}

            {project.keywords && project.keywords.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Mots-clés</h3>
                <div className="flex flex-wrap gap-2">
                  {project.keywords.map(keyword => (
                    <KeywordBadge key={keyword.id} label={keyword.label} />
                  ))}
                </div>
              </div>
            )}

            {session?.role === "developer" && project.is_open === 1 && (
              <div className="pt-4 border-t">
                <Button
                  onClick={handleApply}
                  disabled={alreadyApplied}
                  className="w-full bg-green-600 hover:bg-green-700 text-white dark:bg-green-600 dark:hover:bg-green-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  size="lg"
                >
                  {alreadyApplied ? 'Vous avez déjà postulé' : 'Postuler à ce projet'}
                </Button>
              </div>
            )}

            {!session && project.is_open === 1 && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground text-center mb-3">
                  Connectez-vous pour postuler à ce projet
                </p>
                <Button
                  onClick={() => navigate("/login")}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  Se connecter
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Section Matching - Développeurs recommandés */}
      {session?.role === "company" && matchedDevelopers.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Développeurs recommandés
              </h2>
              <p className="text-sm text-muted-foreground">
                {matchedDevelopers.length} développeur{matchedDevelopers.length > 1 ? 's' : ''} correspond{matchedDevelopers.length > 1 ? 'ent' : ''} aux compétences requises
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {matchedDevelopers.map((dev, index) => (
              <motion.div
                key={dev.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.15 + index * 0.05 }}
              >
                <Card className="bg-white border-0 h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <CardTitle className="text-lg font-semibold mb-1">
                          {dev.first_name} {dev.last_name}
                        </CardTitle>
                        <CardDescription className="text-sm">
                          {dev.email}
                        </CardDescription>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 flex-shrink-0">
                        <User2 className="h-5 w-5 text-blue-600" />
                      </div>
                    </div>

                    {/* Score de matching */}
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Compatibilité</span>
                        <span className="font-semibold text-green-600">{dev.matchScore}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${dev.matchScore}%` }}
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Badge
                      variant={dev.experience_level === 'junior' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {dev.experience_level === 'junior' ? 'Junior' : 'Apprenti'}
                    </Badge>

                    {dev.bio && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {dev.bio}
                      </p>
                    )}

                    {dev.skills && dev.skills.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Compétences</p>
                        <div className="flex flex-wrap gap-1.5">
                          {dev.skills.map(skill => {
                            const isMatched = project.skills?.some(ps => ps.id === skill.id)
                            return (
                              <SkillBadge
                                key={skill.id}
                                name={skill.name}
                                matched={isMatched}
                              />
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={() => handleContact(dev.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white"
                      size="sm"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Contacter
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Modal de candidature */}
      <ApplyModal
        open={showApplyModal}
        onOpenChange={setShowApplyModal}
        project={project}
        onSuccess={onApplicationSuccess}
      />

      {/* Modal de contact */}
      {selectedDeveloper && (
        <ContactDeveloperModal
          open={showContactModal}
          onOpenChange={setShowContactModal}
          developer={selectedDeveloper}
          project={project ? { id: project.id, title: project.title } : undefined}
          onSend={sendMessageToDeveloper}
        />
      )}
    </div>
  )
}


