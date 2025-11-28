import { useEffect, useState, useMemo } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/auth"
import { useToast } from "@/components/ui/toast"
import type { Project } from "@/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { motion, AnimatePresence } from "framer-motion"
import { User2, TrendingUp, Briefcase, CheckCircle2, Tag, ClipboardList, Filter, Mail, Calendar, Building2, Search, MessageSquare, Share2 } from "lucide-react"
import { ApplyModal } from "@/components/ApplyModal"
import { MessagingInterface } from "@/components/MessagingInterface"
import { useUnreadMessages } from "@/hooks/useUnreadMessages"
import { CategoryBadge } from "@/components/CategoryBadge"

type ListResponse<T> = { items: T[] }

export default function ProfileDeveloper() {
    const session = useAuthStore((s) => s.session)
    const { showToast } = useToast()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    // Obtenir le tab depuis l'URL (ex: ?tab=messages)
    const initialTab = searchParams.get("tab") || "profile"

    // Hook pour les messages non lus
    const unreadCount = useUnreadMessages(session?.user.id || null, "developer")

    // État profil développeur
    const [profileForm, setProfileForm] = useState({
        first_name: "",
        last_name: "",
        email: "",
        bio: "",
        experience_level: "junior",
        skill_ids: [] as number[],
    })
    const [profileLoading, setProfileLoading] = useState(false)
    const [profileSuccess, setProfileSuccess] = useState(false)

    // État projets et compétences
    const [projects, setProjects] = useState<Project[]>([])
    const [skills, setSkills] = useState<{ id: number; name: string }[]>([])
    const [loading, setLoading] = useState(true)

    // État modal de candidature
    const [showApplyModal, setShowApplyModal] = useState(false)
    const [selectedProject, setSelectedProject] = useState<any>(null)

    // État mes candidatures
    const [myApplications, setMyApplications] = useState<any[]>([])
    const [loadingApplications, setLoadingApplications] = useState(true)

    // Filtres
    const [applicationStatusFilter, setApplicationStatusFilter] = useState<string>("all")
    const [projectSearchFilter, setProjectSearchFilter] = useState("")

    useEffect(() => {
        if (!session || session.role !== "developer") {
            navigate("/login")
            return
        }

        // Charger le profil du développeur
        if (session.user) {
            const user = session.user as any
            setProfileForm({
                first_name: user.first_name || "",
                last_name: user.last_name || "",
                email: user.email || "",
                bio: user.bio || "",
                experience_level: user.experience_level || "junior",
                skill_ids: user.skills?.map((s: any) => s.id) || [],
            })
        }

        loadData()
        loadMyApplications()
    }, [session, navigate])

    async function loadData() {
        setLoading(true)
        try {
            const skillsRes = await api.get<ListResponse<{ id: number; name: string }>>('/api/skills')
            setSkills(skillsRes.items)

            // Charger les projets recommandés avec le matching backend
            if (session?.user.id) {
                await loadRecommendedProjects()
            }
        } catch (error) {
            console.error("Erreur lors du chargement des données", error)
        } finally {
            setLoading(false)
        }
    }

    async function loadRecommendedProjects() {
        if (!session?.user.id) return
        try {
            const res = await api.get<{ items: any[] }>(`/api/matching/projects-for-developer/${session.user.id}`)
            // Les projets sont déjà enrichis avec matchScore et matchedSkills par le backend
            setProjects(res.items.map((item: any) => ({
                ...item.project,
                matchScore: item.matchScore,
                matchedSkills: item.matchedSkills,
            })))
        } catch (error) {
            console.error("Erreur lors du chargement des projets recommandés", error)
        }
    }

    // Projets recommandés filtrés
    const recommendedProjects = useMemo(() => {
        if (!projectSearchFilter.trim()) return projects

        const query = projectSearchFilter.toLowerCase()
        return projects.filter(proj =>
            proj.title.toLowerCase().includes(query) ||
            proj.company_name?.toLowerCase().includes(query) ||
            proj.category_name?.toLowerCase().includes(query) ||
            proj.description?.toLowerCase().includes(query) ||
            proj.skills?.some(skill => skill.name.toLowerCase().includes(query))
        )
    }, [projects, projectSearchFilter])

    // Candidatures filtrées
    const filteredApplications = useMemo(() => {
        if (applicationStatusFilter === "all") return myApplications
        return myApplications.filter(app => app.status === applicationStatusFilter)
    }, [myApplications, applicationStatusFilter])

    async function updateProfile() {
        if (!session?.user.id) return
        setProfileLoading(true)
        setProfileSuccess(false)
        try {
            console.log("📤 Envoi des données:", profileForm)
            console.log("🔧 Compétences sélectionnées:", profileForm.skill_ids)

            // Envoyer les données au backend
            const response = await api.patch(`/api/developers/${session.user.id}`, profileForm)
            console.log("✅ Réponse serveur:", response)

            // Mettre à jour le store Zustand avec les nouvelles infos
            const updatedSkills = skills.filter(s => profileForm.skill_ids.includes(s.id))
            const updatedUser = {
                ...session.user,
                ...profileForm,
                skills: updatedSkills
            }
            useAuthStore.setState({ session: { ...session, user: updatedUser } })

            // Recharger les projets recommandés avec les nouvelles compétences
            await loadRecommendedProjects()

            setProfileSuccess(true)
            setTimeout(() => setProfileSuccess(false), 3000)
        } catch (error: any) {
            console.error("❌ Erreur lors de la mise à jour:", error)
            showToast(error?.error || "Erreur lors de la mise à jour", "error")
        } finally {
            setProfileLoading(false)
        }
    }

    async function loadMyApplications() {
        if (!session?.user.id) return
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

    function toggleSkill(id: number) {
        setProfileForm(f => {
            const set = new Set(f.skill_ids)
            if (set.has(id)) set.delete(id); else set.add(id)
            return { ...f, skill_ids: Array.from(set) }
        })
    }

    function handleApply(project: any) {
        // Vérifier si déjà postulé
        const alreadyApplied = myApplications.some(app => app.project_id === project.id)
        if (alreadyApplied) {
            showToast("Vous avez déjà postulé à ce projet !", "info")
            return
        }
        setSelectedProject(project)
        setShowApplyModal(true)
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
            >
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
                        <User2 className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-semibold tracking-tight">Mon Profil Développeur</h1>
                        <p className="text-muted-foreground">
                            Gérez votre profil et découvrez les projets qui vous correspondent
                        </p>
                    </div>
                </div>
            </motion.div>

            {/* Tabs Navigation */}
            <Tabs defaultValue={initialTab} className="space-y-6">
                <div className="bg-white rounded-lg p-1 shadow-sm overflow-x-auto">
                  <TabsList className="inline-flex w-full sm:grid sm:grid-cols-4 gap-1 bg-transparent min-w-max sm:min-w-0">
                    <TabsTrigger value="profile" className="flex items-center gap-2">
                        <User2 className="h-4 w-4" />
                        Profil
                    </TabsTrigger>
                    <TabsTrigger value="applications" className="flex items-center gap-2">
                        <ClipboardList className="h-4 w-4" />
                        Candidatures
                    </TabsTrigger>
                    <TabsTrigger value="projects" className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        Recommandés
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
                        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <CardTitle className="text-xl">Informations générales</CardTitle>
                                <CardDescription>Modifiez vos informations personnelles</CardDescription>
                            </div>
                            <Button
                                variant="outline"
                                className="border-blue-600 text-blue-600 hover:bg-blue-50 w-full sm:w-auto"
                                onClick={() => {
                                    const firstName = (session?.user as any)?.first_name || ''
                                    const lastName = (session?.user as any)?.last_name || ''
                                    const slug = `${firstName}-${lastName}-${session?.user.id}`.toLowerCase().replace(/\s+/g, '-')
                                    const portfolioUrl = `${window.location.origin}/portfolio/${slug}`
                                    navigator.clipboard.writeText(portfolioUrl)
                                    showToast("Lien du portfolio copié !", "success")
                                }}
                            >
                                <Share2 className="h-4 w-4 mr-2" />
                                Partager mon portfolio
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Prénom</Label>
                                    <Input
                                        value={profileForm.first_name}
                                        onChange={(e) => setProfileForm(f => ({ ...f, first_name: e.target.value }))}
                                        className="h-11 apple-input-focus"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Nom</Label>
                                    <Input
                                        value={profileForm.last_name}
                                        onChange={(e) => setProfileForm(f => ({ ...f, last_name: e.target.value }))}
                                        className="h-11 apple-input-focus"
                                    />
                                </div>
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

                            <div className="space-y-2">
                                <Label>Niveau d'expérience</Label>
                                <Select
                                    value={profileForm.experience_level}
                                    onValueChange={(v) => setProfileForm(f => ({ ...f, experience_level: v }))}
                                >
                                    <SelectTrigger className="h-11 apple-input-focus bg-white dark:bg-white text-black dark:text-black">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                                        <SelectItem value="junior">Junior</SelectItem>
                                        <SelectItem value="apprentice">Apprenti</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Présentation</Label>
                                <Textarea
                                    value={profileForm.bio}
                                    onChange={(e) => setProfileForm(f => ({ ...f, bio: e.target.value }))}
                                    className="min-h-[100px] apple-input-focus resize-none"
                                    placeholder="Parlez-nous de vous..."
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Compétences</Label>
                                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-2 border rounded-md">
                                    {skills.map(skill => (
                                        <label
                                            key={skill.id}
                                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={profileForm.skill_ids.includes(skill.id)}
                                                onChange={() => toggleSkill(skill.id)}
                                                className="rounded"
                                            />
                                            <span className="text-sm">{skill.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Button
                                    onClick={updateProfile}
                                    disabled={profileLoading}
                                    className="bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white"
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

                {/* Tab: Candidatures */}
                <TabsContent value="applications">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-4"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-semibold tracking-tight">Mes candidatures</h2>
                                <p className="text-sm text-muted-foreground">
                                    Suivez l'état de vos candidatures
                                </p>
                            </div>
                            <Badge variant="secondary" className="text-lg">
                                {myApplications.length} total
                            </Badge>
                        </div>

                        {/* Filtres candidatures */}
                        <Card className="bg-white border-0">
                            <CardContent className="pt-6">
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        <Filter className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-sm font-medium">Filtrer:</span>
                                    </div>

                                    <Select value={applicationStatusFilter} onValueChange={setApplicationStatusFilter}>
                                        <SelectTrigger className="h-9 w-[140px] bg-white dark:bg-white text-black dark:text-black">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                                            <SelectItem value="all">Tous les statuts</SelectItem>
                                            <SelectItem value="pending">⏳ En attente</SelectItem>
                                            <SelectItem value="accepted">✓ Acceptées</SelectItem>
                                            <SelectItem value="rejected">✗ Rejetées</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    {applicationStatusFilter !== "all" && (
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
                                    <ClipboardList className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                    <p className="text-muted-foreground">
                                        {myApplications.length === 0
                                            ? "Vous n'avez postulé à aucun projet pour le moment"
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
                                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 flex-shrink-0">
                                                                <Briefcase className="h-6 w-6 text-green-600" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <CardTitle className="text-lg mb-1">
                                                                    <Link to={`/projects/${app.project_id}`} className="hover:underline underline-offset-2">
                                                                        {app.project_title}
                                                                    </Link>
                                                                </CardTitle>
                                                                <CardDescription className="text-sm flex items-center gap-1">
                                                                    <Building2 className="h-3.5 w-3.5" />
                                                                    {app.company_name}
                                                                </CardDescription>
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
                                                    {/* Message */}
                                                    <div className="p-3 bg-muted/30 rounded-lg border">
                                                        <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                                                            <Mail className="h-3.5 w-3.5" />
                                                            Votre message
                                                        </p>
                                                        <p className="text-sm leading-relaxed">{app.message}</p>
                                                    </div>

                                                    {/* Date */}
                                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-2 border-t">
                                                        <Calendar className="h-3.5 w-3.5" />
                                                        Postulé le {new Date(app.created_at).toLocaleDateString('fr-FR')} à {new Date(app.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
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

                {/* Tab: Projets recommandés */}
                <TabsContent value="projects">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-4"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                                <TrendingUp className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-semibold tracking-tight">Projets Recommandés</h2>
                                <p className="text-sm text-muted-foreground">
                                    Basé sur vos compétences ({profileForm.skill_ids.length} compétence{profileForm.skill_ids.length > 1 ? 's' : ''})
                                </p>
                            </div>
                        </div>

                        {/* Filtre recherche projets */}
                        <Card className="bg-white border-0">
                            <CardContent className="pt-6">
                                <div className="space-y-3">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            placeholder="Rechercher par titre, entreprise, catégorie, compétences..."
                                            value={projectSearchFilter}
                                            onChange={(e) => setProjectSearchFilter(e.target.value)}
                                            className="pl-10 h-11 apple-input-focus"
                                        />
                                    </div>
                                    {projectSearchFilter && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Filter className="h-4 w-4" />
                                            <span>
                                                {recommendedProjects.length} projet{recommendedProjects.length > 1 ? 's' : ''} trouvé{recommendedProjects.length > 1 ? 's' : ''}
                                            </span>
                                        </div>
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
                        ) : profileForm.skill_ids.length === 0 ? (
                            <Card className="bg-white border-0">
                                <CardContent className="py-12 text-center">
                                    <p className="text-muted-foreground mb-2">
                                        Ajoutez des compétences à votre profil pour voir les projets recommandés
                                    </p>
                                </CardContent>
                            </Card>
                        ) : recommendedProjects.length === 0 ? (
                            <Card className="bg-white border-0">
                                <CardContent className="py-12 text-center">
                                    <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                    <p className="text-muted-foreground">
                                        Aucun projet ne correspond à vos compétences pour le moment
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                                <AnimatePresence mode="popLayout">
                                    {recommendedProjects.map((project, index) => (
                                        <motion.div
                                            key={project.id}
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            transition={{ duration: 0.2, delay: index * 0.05 }}
                                        >
                                            <Card className="bg-white border-0 h-full">
                                                <CardHeader>
                                                    <div className="flex items-start justify-between gap-3 mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="default">Ouvert</Badge>
                                                            {project.category_name && (
                                                                <CategoryBadge name={project.category_name} />
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Score de matching */}
                                                    <div className="mb-3 space-y-2">
                                                        <div className="flex items-center justify-between text-sm">
                                                            <span className="text-muted-foreground">Compatibilité</span>
                                                            <span className="font-semibold text-green-600">{(project as any).matchScore}%</span>
                                                        </div>
                                                        <div className="w-full bg-muted rounded-full h-2">
                                                            <div
                                                                className="bg-green-600 h-2 rounded-full transition-all duration-500"
                                                                style={{ width: `${(project as any).matchScore}%` }}
                                                            />
                                                        </div>
                                                    </div>

                                                    <CardTitle className="text-lg mb-2">{project.title}</CardTitle>
                                                    <CardDescription className="text-sm">
                                                        {project.company_name}
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-3">
                                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                                        {project.description}
                                                    </p>

                                                    {project.skills && project.skills.length > 0 && (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                <Tag className="h-3.5 w-3.5" />
                                                                <span>Compétences matchées</span>
                                                            </div>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {project.skills
                                                                    .filter(skill => profileForm.skill_ids.includes(skill.id))
                                                                    .slice(0, 3)
                                                                    .map(skill => (
                                                                        <Badge
                                                                            key={skill.id}
                                                                            variant="secondary"
                                                                            className="text-xs font-normal"
                                                                        >
                                                                            {skill.name}
                                                                        </Badge>
                                                                    ))}
                                                            </div>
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
                                                                Voir détails
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            onClick={() => handleApply(project)}
                                                            size="sm"
                                                            disabled={myApplications.some(app => app.project_id === project.id)}
                                                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            {myApplications.some(app => app.project_id === project.id) ? 'Déjà postulé' : 'Postuler'}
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

                {/* Tab: Messages */}
                <TabsContent value="messages" className="mb-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <MessagingInterface userId={session?.user.id || 0} userRole="developer" />
                    </motion.div>
                </TabsContent>
            </Tabs>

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

