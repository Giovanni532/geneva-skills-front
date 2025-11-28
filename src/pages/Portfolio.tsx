import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import {
    User2,
    Mail,
    Code,
    Briefcase,
    CheckCircle2,
    XCircle,
    Clock,
    ExternalLink,
    Github,
    Linkedin,
    Globe
} from "lucide-react"
import { SkillBadge } from "@/components/SkillBadge"

type Developer = {
    id: number
    first_name: string
    last_name: string
    email: string
    bio?: string
    github_url?: string
    linkedin_url?: string
    portfolio_url?: string
    skills?: { id: number; name: string }[]
}

type Application = {
    id: number
    project_id: number
    project_title: string
    project_description: string
    company_name: string
    status: string
    created_at: string
}

export default function Portfolio() {
    const { developerId: slug } = useParams<{ developerId: string }>()
    const [developer, setDeveloper] = useState<Developer | null>(null)
    const [applications, setApplications] = useState<Application[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        loadPortfolio()
    }, [slug])

    async function loadPortfolio() {
        if (!slug) {
            setError("ID développeur invalide")
            setLoading(false)
            return
        }

        // Extraire l'ID du slug (format: prenom-nom-123)
        const parts = slug.split('-')
        const developerId = parts[parts.length - 1]

        if (!developerId || isNaN(Number(developerId))) {
            setError("Format de lien invalide")
            setLoading(false)
            return
        }

        try {
            // Charger les infos du développeur
            const devRes = await api.get<Developer>(`/api/developers/${developerId}`)
            setDeveloper(devRes)

            // Charger les candidatures (seulement acceptées pour portfolio public)
            const appsRes = await api.get<{ items: Application[] }>(`/api/applications/by-developer/${developerId}`)
            const acceptedApps = appsRes.items.filter(app => app.status === 'accepted')
            setApplications(acceptedApps)
        } catch (err: any) {
            setError(err?.error || "Erreur lors du chargement du portfolio")
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
                    <p className="text-muted-foreground">Chargement du portfolio...</p>
                </div>
            </div>
        )
    }

    if (error || !developer) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Card className="max-w-md">
                    <CardContent className="pt-6 text-center">
                        <XCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
                        <h2 className="text-xl font-semibold mb-2">Portfolio introuvable</h2>
                        <p className="text-muted-foreground mb-4">{error || "Ce portfolio n'existe pas"}</p>
                        <Button asChild>
                            <Link to="/">Retour à l'accueil</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    }

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
            <div className="max-w-5xl mx-auto px-4 py-12">
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="space-y-8"
                >
                    {/* Header avec infos développeur */}
                    <motion.div variants={itemVariants}>
                        <Card className="bg-white border-2 border-blue-500/20">
                            <CardContent className="pt-6">
                                <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white text-3xl font-bold flex-shrink-0">
                                        {developer.first_name[0]}{developer.last_name[0]}
                                    </div>
                                    <div className="flex-1">
                                        <h1 className="text-3xl font-bold mb-2">
                                            {developer.first_name} {developer.last_name}
                                        </h1>
                                        {developer.bio && (
                                            <p className="text-muted-foreground mb-4">{developer.bio}</p>
                                        )}
                                        <div className="flex flex-wrap gap-3">
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Mail className="h-4 w-4" />
                                                {developer.email}
                                            </div>
                                            {developer.github_url && (
                                                <a
                                                    href={developer.github_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                                                >
                                                    <Github className="h-4 w-4" />
                                                    GitHub
                                                </a>
                                            )}
                                            {developer.linkedin_url && (
                                                <a
                                                    href={developer.linkedin_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                                                >
                                                    <Linkedin className="h-4 w-4" />
                                                    LinkedIn
                                                </a>
                                            )}
                                            {developer.portfolio_url && (
                                                <a
                                                    href={developer.portfolio_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                                                >
                                                    <Globe className="h-4 w-4" />
                                                    Site web
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Compétences */}
                    {developer.skills && developer.skills.length > 0 && (
                        <motion.div variants={itemVariants}>
                            <Card className="bg-white">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-blue-600">
                                        <Code className="h-5 w-5" />
                                        Compétences
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-wrap gap-2">
                                        {developer.skills.map((skill) => (
                                            <SkillBadge key={skill.id} name={skill.name} />
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}

                    {/* Projets acceptés */}
                    <motion.div variants={itemVariants}>
                        <Card className="bg-white">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-blue-600">
                                    <Briefcase className="h-5 w-5" />
                                    Projets réalisés ({applications.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {applications.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                                        <p className="text-muted-foreground">Aucun projet accepté pour le moment</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {applications.map((app) => (
                                            <motion.div
                                                key={app.id}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                className="p-4 rounded-lg border-2 border-green-500/20 bg-green-500/5 hover:bg-green-500/10 transition-colors"
                                            >
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                                                            <h3 className="font-semibold text-lg">{app.project_title}</h3>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground mb-2">
                                                            {app.project_description}
                                                        </p>
                                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                            <span className="flex items-center gap-1">
                                                                <User2 className="h-3 w-3" />
                                                                {app.company_name}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <Clock className="h-3 w-3" />
                                                                {new Date(app.created_at).toLocaleDateString('fr-FR')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Footer CTA */}
                    <motion.div variants={itemVariants} className="text-center">
                        <Card className="bg-white border-2 border-blue-500/20">
                            <CardContent className="pt-6">
                                <h3 className="text-xl font-semibold mb-2">Intéressé par ce profil ?</h3>
                                <p className="text-muted-foreground mb-4">
                                    Connectez-vous sur Geneva Skills pour entrer en contact
                                </p>
                                <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                                    <Link to="/login">
                                        <ExternalLink className="h-4 w-4 mr-2" />
                                        Accéder à la plateforme
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </motion.div>
            </div>
        </div>
    )
}

