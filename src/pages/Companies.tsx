import { useEffect, useState, useMemo } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/toast"
import type { Company } from "@/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { Building2, Search, Globe, Mail, MessageCircle } from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { useNavigate } from "react-router-dom"

type ListResponse<T> = { items: T[] }

// Page d'affichage des entreprises avec recherche/filtrage
export default function Companies() {
  const { showToast } = useToast()
  const [items, setItems] = useState<Company[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const session = useAuthStore((s) => s.session)
  const navigate = useNavigate()

  async function load() {
    setLoading(true)
    try {
      const res = await api.get<ListResponse<Company>>('/api/companies')
      setItems(res.items)
    } catch (error) {
      console.error("Erreur lors du chargement des entreprises", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Filtrage des entreprises selon la recherche
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items

    const query = searchQuery.toLowerCase()
    return items.filter(company =>
      company.name.toLowerCase().includes(query) ||
      company.email.toLowerCase().includes(query) ||
      company.description?.toLowerCase().includes(query) ||
      company.website?.toLowerCase().includes(query)
    )
  }, [items, searchQuery])

  async function handleContact(companyId: number) {
    if (!session) {
      navigate("/login")
      return
    }

    if (session.role === "company") {
      showToast("Les entreprises ne peuvent pas contacter d'autres entreprises", "error")
      return
    }

    // Envoyer un message initial pour créer la conversation
    try {
      await api.post("/api/messages", {
        sender_developer_id: session.user.id,
        receiver_company_id: companyId,
        subject: "Nouveau message",
        body: "Bonjour, je suis intéressé(e) par votre entreprise."
      })

      showToast("Message envoyé avec succès", "success")
      // Rediriger vers l'onglet messages du profil
      navigate("/profile/developer?tab=messages")
    } catch (error) {
      console.error("Erreur lors de l'envoi du message", error)
      showToast("Erreur lors de l'envoi du message", "error")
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
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/10">
            <Building2 className="h-6 w-6 text-pink-600" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Entreprises</h1>
            <p className="text-muted-foreground">
              Découvrez les entreprises qui recrutent des talents juniors
            </p>
          </div>
        </div>

        {/* Barre de recherche */}
        <Card className="bg-white border-0">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Rechercher par nom, email, description ou site web..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 apple-input-focus"
              />
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-3">
                {filteredItems.length} résultat{filteredItems.length > 1 ? 's' : ''} trouvé{filteredItems.length > 1 ? 's' : ''}
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Liste des entreprises */}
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
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">
                {searchQuery
                  ? "Aucune entreprise ne correspond à votre recherche"
                  : "Aucune entreprise inscrite pour le moment"}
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
          {filteredItems.map((company, index) => (
            <motion.div
              key={company.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card className="bg-white border-0 h-full hover:shadow-lg transition-shadow duration-300">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <CardTitle className="text-xl font-semibold mb-2">
                        {company.name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1.5 text-sm">
                        <Mail className="h-3.5 w-3.5" />
                        {company.email}
                      </CardDescription>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10 flex-shrink-0">
                      <Building2 className="h-5 w-5 text-pink-600" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {company.website && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Globe className="h-4 w-4" />
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors hover:underline truncate"
                      >
                        {company.website.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}

                  {company.description && (
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {company.description}
                    </p>
                  )}

                  <div className="pt-3 space-y-2">
                    <Button
                      onClick={() => handleContact(company.id)}
                      className="w-full bg-pink-600 hover:bg-pink-700 text-white dark:bg-pink-600 dark:hover:bg-pink-700 dark:text-white"
                      size="sm"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Contacter
                    </Button>
                    {!session && (
                      <p className="text-xs text-center text-muted-foreground">
                        Connectez-vous pour contacter cette entreprise
                      </p>
                    )}
                  </div>

                  {company.created_at && (
                    <div className="pt-2 border-t">
                      <Badge variant="secondary" className="text-xs">
                        Inscrite le {new Date(company.created_at).toLocaleDateString('fr-FR')}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}


