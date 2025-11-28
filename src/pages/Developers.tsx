import { useEffect, useState, useMemo } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/toast"
import type { Developer } from "@/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { motion } from "framer-motion"
import { User2, Search, Mail, Code, MessageCircle } from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { useNavigate } from "react-router-dom"
import { ContactDeveloperModal } from "@/components/ContactDeveloperModal"
import { SkillBadge } from "@/components/SkillBadge"

type ListResponse<T> = { items: T[] }

// Page d'affichage des développeurs avec recherche/filtrage
export default function Developers() {
  const { showToast } = useToast()
  const [items, setItems] = useState<Developer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [experienceFilter, setExperienceFilter] = useState<string>("all")
  const [selectedSkills, setSelectedSkills] = useState<number[]>([])
  const [allSkills, setAllSkills] = useState<{ id: number; name: string }[]>([])
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  // État modal de contact
  const [showContactModal, setShowContactModal] = useState(false)
  const [selectedDeveloper, setSelectedDeveloper] = useState<Developer | null>(null)

  async function load() {
    setLoading(true)
    try {
      const [devsRes, skillsRes] = await Promise.all([
        api.get<ListResponse<Developer>>('/api/developers'),
        api.get<ListResponse<{ id: number; name: string }>>('/api/skills')
      ])
      setItems(devsRes.items)
      setAllSkills(skillsRes.items)
    } catch (error) {
      console.error("Erreur lors du chargement des développeurs", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Toggle sélection de compétence
  const toggleSkill = (skillId: number) => {
    setSelectedSkills(prev =>
      prev.includes(skillId)
        ? prev.filter(id => id !== skillId)
        : [...prev, skillId]
    )
  }

  // Filtrage des développeurs
  const filteredItems = useMemo(() => {
    let filtered = items

    // Filtre par recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(dev =>
        dev.first_name.toLowerCase().includes(query) ||
        dev.last_name.toLowerCase().includes(query) ||
        dev.email.toLowerCase().includes(query) ||
        dev.bio?.toLowerCase().includes(query) ||
        dev.skills?.some(skill => skill.name.toLowerCase().includes(query))
      )
    }

    // Filtre par niveau d'expérience
    if (experienceFilter !== "all") {
      filtered = filtered.filter(dev => dev.experience_level === experienceFilter)
    }

    // Filtre par compétences sélectionnées (doit avoir TOUTES les compétences sélectionnées)
    if (selectedSkills.length > 0) {
      filtered = filtered.filter(dev =>
        selectedSkills.every(skillId =>
          dev.skills?.some(devSkill => devSkill.id === skillId)
        )
      )
    }

    return filtered
  }, [items, searchQuery, experienceFilter, selectedSkills])

  function handleContact(developerId: number) {
    if (!session) {
      navigate("/login")
      return
    }

    if (session.role === "developer") {
      showToast("Les développeurs ne peuvent pas contacter d'autres développeurs via cette page", "error")
      return
    }

    // Trouver le développeur et ouvrir le modal
    const developer = items.find(d => d.id === developerId)
    if (developer) {
      setSelectedDeveloper(developer)
      setShowContactModal(true)
    }
  }

  async function sendMessageToDeveloper(subject: string, body: string) {
    if (!selectedDeveloper || !session) return

    try {
      await api.post("/api/messages", {
        sender_company_id: session.user.id,
        receiver_developer_id: selectedDeveloper.id,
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
            <User2 className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Développeurs</h1>
            <p className="text-muted-foreground">
              Découvrez les talents juniors prêts à rejoindre vos projets
            </p>
          </div>
        </div>

        {/* Barre de recherche et filtres */}
        <Card className="bg-white border-0">
          <CardContent className="pt-6 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Rechercher par nom, email, bio ou compétences..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 apple-input-focus"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground whitespace-nowrap">Niveau :</span>
              <Select value={experienceFilter} onValueChange={setExperienceFilter}>
                <SelectTrigger className="h-10 apple-input-focus bg-white dark:bg-white text-black dark:text-black w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-white text-black dark:text-black">
                  <SelectItem value="all">Tous les niveaux</SelectItem>
                  <SelectItem value="junior">Junior</SelectItem>
                  <SelectItem value="apprentice">Apprenti</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Filtre par compétences */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  Filtrer par compétences {selectedSkills.length > 0 && `(${selectedSkills.length})`}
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

            {(searchQuery || experienceFilter !== "all" || selectedSkills.length > 0) && (
              <p className="text-sm text-muted-foreground">
                {filteredItems.length} résultat{filteredItems.length > 1 ? 's' : ''} trouvé{filteredItems.length > 1 ? 's' : ''}
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Liste des développeurs */}
      {loading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {[...Array(6)].map((_, i) => (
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
      ) : filteredItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Card className="bg-white border-0">
            <CardContent className="py-12 text-center">
              <User2 className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">
                {searchQuery || experienceFilter !== "all"
                  ? "Aucun développeur ne correspond à vos critères"
                  : "Aucun développeur inscrit pour le moment"}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredItems.map((developer, index) => (
            <motion.div
              key={developer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card className="bg-white border-0 h-full hover:shadow-lg transition-shadow duration-300">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <CardTitle className="text-xl font-semibold mb-2">
                        {developer.first_name} {developer.last_name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1.5 text-sm mb-2">
                        <Mail className="h-3.5 w-3.5" />
                        {developer.email}
                      </CardDescription>
                      <Badge
                        variant={developer.experience_level === 'junior' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {developer.experience_level === 'junior' ? 'Junior' : 'Apprenti'}
                      </Badge>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 flex-shrink-0">
                      <User2 className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {developer.bio && (
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {developer.bio}
                    </p>
                  )}

                  {developer.skills && developer.skills.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Code className="h-3.5 w-3.5" />
                        <span>Compétences</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {developer.skills.slice(0, 5).map(skill => (
                          <SkillBadge
                            key={skill.id}
                            name={skill.name}
                          />
                        ))}
                        {developer.skills.length > 5 && (
                          <Badge variant="outline" className="text-xs font-normal bg-gray-100 text-gray-600">
                            +{developer.skills.length - 5}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 space-y-2">
                    <Button
                      onClick={() => handleContact(developer.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white"
                      size="sm"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Contacter
                    </Button>
                    {!session && (
                      <p className="text-xs text-center text-muted-foreground">
                        Connectez-vous pour contacter ce développeur
                      </p>
                    )}
                  </div>

                  {developer.created_at && (
                    <div className="pt-2 border-t">
                      <Badge variant="secondary" className="text-xs">
                        Inscrit le {new Date(developer.created_at).toLocaleDateString('fr-FR')}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Modal de contact */}
      {selectedDeveloper && (
        <ContactDeveloperModal
          open={showContactModal}
          onOpenChange={setShowContactModal}
          developer={selectedDeveloper}
          onSend={sendMessageToDeveloper}
        />
      )}
    </div>
  )
}


