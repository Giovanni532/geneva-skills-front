import { useEffect, useState, useRef, useCallback, useMemo } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/toast"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { motion, AnimatePresence } from "framer-motion"
import { Send, User2, Building2, MessageCircle, Search, Wifi, WifiOff, FileText, CheckCircle, XCircle, Briefcase, ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { usePolling } from "@/hooks/usePolling"

type WebSocketMessage = {
  type: string
  message?: any
  [key: string]: any
}

type Conversation = {
  type: "developer" | "company"
  peer_id: number
  peer_name: string
  peer_email: string
  last_message: string | null
  last_message_at: string | null
  unread_count: number
  project_id?: number | null
  project_title?: string | null
}

type Message = {
  id: number
  sender_developer_id: number | null
  sender_company_id: number | null
  receiver_developer_id: number | null
  receiver_company_id: number | null
  project_id: number | null
  application_id?: number | null
  subject: string
  body: string
  sent_at: string
  is_read: number
}

type MessagingInterfaceProps = {
  userId: number
  userRole: "developer" | "company"
}

export function MessagingInterface({ userId, userRole }: MessagingInterfaceProps) {
  const { showToast } = useToast()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [showMobileConversation, setShowMobileConversation] = useState(false) // Pour la navigation mobile
  const [applications, setApplications] = useState<Map<number, any>>(new Map()) // application_id -> application data
  const [processingApplications, setProcessingApplications] = useState<Set<number>>(new Set()) // IDs en cours de traitement
  const [showProjectProposalModal, setShowProjectProposalModal] = useState(false)
  const [companyProjects, setCompanyProjects] = useState<any[]>([])
  const [loadingProjects, setLoadingProjects] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const loadConversationsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const messageIdCache = useRef<Set<number>>(new Set())
  const loadConversationsRef = useRef<(() => Promise<void>) | null>(null)

  // Charger les données des candidatures
  const loadApplicationsData = useCallback(async (applicationIds: number[]) => {
    try {
      const uniqueIds = [...new Set(applicationIds)]
      const appData = new Map()

      for (const id of uniqueIds) {
        const app = await api.get<any>(`/api/applications/${id}`)
        appData.set(id, app)
      }

      setApplications(appData)
    } catch (error) {
      console.error("Erreur lors du chargement des candidatures", error)
    }
  }, [])

  // Accepter/Refuser une candidature ou proposition
  const handleApplicationAction = useCallback(async (applicationId: number, status: 'accepted' | 'rejected') => {
    setProcessingApplications(prev => new Set(prev).add(applicationId))

    try {
      // Entreprise accepte/refuse une candidature
      if (userRole === "company") {
        await api.patch(`/api/applications/${applicationId}/status`, { status })
      }
      // Développeur accepte/refuse une proposition
      else if (userRole === "developer") {
        const appData = applications.get(applicationId)
        if (appData?.project_id) {
          await api.post('/api/applications/respond-to-proposal', {
            project_id: appData.project_id,
            developer_id: userId,
            response: status
          })
        }
      }

      // Recharger les données de la candidature
      const updatedApp = await api.get<any>(`/api/applications/${applicationId}`)
      setApplications(prev => new Map(prev).set(applicationId, updatedApp))

      // Recharger les messages
      if (selectedConversation) {
        setTimeout(() => loadMessages(selectedConversation), 500)
      }

      showToast(
        status === 'accepted'
          ? userRole === "company" ? "Candidature acceptée ! 🎉" : "Proposition acceptée ! 🎉"
          : userRole === "company" ? "Candidature refusée" : "Proposition refusée",
        "success"
      )
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de la mise à jour", "error")
    } finally {
      setProcessingApplications(prev => {
        const next = new Set(prev)
        next.delete(applicationId)
        return next
      })
    }
  }, [selectedConversation, userRole, userId, applications])

  // Charger les projets de l'entreprise
  const loadCompanyProjects = useCallback(async () => {
    if (userRole !== "company" || !selectedConversation || selectedConversation.type !== "developer") return

    setLoadingProjects(true)
    try {
      // Charger les projets de l'entreprise
      const projectsRes = await api.get<{ items: any[] }>(`/api/projects?company_id=${userId}`)

      // Charger toutes les candidatures de l'entreprise
      const applicationsRes = await api.get<{ items: any[] }>(`/api/applications/by-company/${userId}`)

      // Filtrer les projets:
      // 1. Doit être ouvert (is_open = 1)
      // 2. Ne doit pas avoir de candidature existante avec ce développeur (peu importe le statut)
      const developerApplications = applicationsRes.items.filter(
        app => app.developer_id === selectedConversation.peer_id
      )
      const appliedProjectIds = new Set(developerApplications.map(app => app.project_id))

      const availableProjects = projectsRes.items.filter(
        p => p.is_open === 1 && !appliedProjectIds.has(p.id)
      )

      setCompanyProjects(availableProjects)
    } catch (error) {
      showToast("Erreur lors du chargement des projets", "error")
    } finally {
      setLoadingProjects(false)
    }
  }, [userId, userRole, showToast, selectedConversation])

  // Proposer un projet au développeur
  const proposeProject = useCallback(async (projectId: number, projectTitle: string) => {
    if (!selectedConversation) return

    try {
      // Vérifier si une application existe déjà
      let applicationId: number | undefined

      try {
        const existingApps = await api.get<{ items: any[] }>(`/api/applications/by-company/${userId}`)
        const existing = existingApps.items.find(
          app => app.project_id === projectId && app.developer_id === selectedConversation.peer_id
        )

        if (existing) {
          applicationId = existing.id
        }
      } catch (e) {
        // Pas d'applications existantes
      }

      // Créer une candidature avec status "proposed" (proposée par l'entreprise) si elle n'existe pas
      if (!applicationId) {
        const appResponse = await api.post<{ id: number }>('/api/applications', {
          project_id: projectId,
          developer_id: selectedConversation.peer_id,
          message: `Proposition de l'entreprise pour le projet "${projectTitle}"`,
          status: 'pending'
        })
        applicationId = appResponse.id
      }

      // Envoyer un message AVEC project_id pour créer une conversation liée au projet
      await api.post('/api/messages', {
        sender_company_id: userId,
        receiver_developer_id: selectedConversation.peer_id,
        project_id: projectId,  // Inclure le project_id pour grouper la conversation par projet
        application_id: applicationId,
        subject: `Proposition de projet: ${projectTitle}`,
        body: `Nous vous proposons de travailler sur le projet "${projectTitle}". Veuillez répondre ci-dessous.`
      })

      setShowProjectProposalModal(false)
      showToast("Proposition envoyée !", "success")

      // Recharger les messages
      setTimeout(() => loadMessages(selectedConversation), 500)
    } catch (error: any) {
      showToast(error?.error || "Erreur lors de l'envoi", "error")
    }
  }, [userId, selectedConversation, showToast])

  // Charger les projets quand la modal s'ouvre
  useEffect(() => {
    if (showProjectProposalModal) {
      loadCompanyProjects()
    }
  }, [showProjectProposalModal, loadCompanyProjects])

  // Handle incoming WebSocket messages (memoized)
  const handleWebSocketMessage = useCallback((wsMessage: WebSocketMessage) => {
    if (wsMessage.type === "new_message" && wsMessage.message) {
      const msg = wsMessage.message as Message

      // Check duplicate with cache
      if (messageIdCache.current.has(msg.id)) {
        return
      }

      messageIdCache.current.add(msg.id)

      // Clean cache if too large (keep last 100)
      if (messageIdCache.current.size > 100) {
        const arr = Array.from(messageIdCache.current)
        messageIdCache.current = new Set(arr.slice(-100))
      }

      // TOUJOURS recharger les conversations pour mettre à jour la liste, le badge et le dernier message
      if (loadConversationsRef.current) {
        loadConversationsRef.current()
      }

      // Si on est dans une conversation, vérifier si le message est pertinent pour l'afficher
      if (selectedConversation) {
        const isRelevant =
          (userRole === "developer" && selectedConversation.type === "company" &&
            ((msg.sender_company_id === selectedConversation.peer_id && msg.receiver_developer_id === userId) ||
              (msg.sender_developer_id === userId && msg.receiver_company_id === selectedConversation.peer_id))) ||
          (userRole === "developer" && selectedConversation.type === "developer" &&
            ((msg.sender_developer_id === selectedConversation.peer_id && msg.receiver_developer_id === userId) ||
              (msg.sender_developer_id === userId && msg.receiver_developer_id === selectedConversation.peer_id))) ||
          (userRole === "company" && selectedConversation.type === "developer" &&
            ((msg.sender_developer_id === selectedConversation.peer_id && msg.receiver_company_id === userId) ||
              (msg.sender_company_id === userId && msg.receiver_developer_id === selectedConversation.peer_id)))

        // IMPORTANT : Vérifier aussi que le project_id correspond !
        const projectMatches =
          (selectedConversation.project_id === null && msg.project_id === null) ||
          (selectedConversation.project_id !== null && msg.project_id === selectedConversation.project_id)

        if (isRelevant && projectMatches) {
          setMessages(prev => [...prev, msg])
        }
      }
    }
  }, [selectedConversation, userId, userRole])

  // Polling connection (alternative to WebSocket)
  const { isConnected } = usePolling({
    userId,
    userRole,
    onMessage: handleWebSocketMessage,
    interval: 3000, // Vérifier tous les 3 secondes
  })

  // Auto-scroll to bottom when new messages arrive (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" })
    }, 100)

    return () => clearTimeout(timer)
  }, [messages])

  // Charger les conversations (memoized)
  const loadConversations = useCallback(async () => {
    if (!userId || userId === 0) {
      setLoading(false)
      return
    }
    try {
      const params = userRole === "developer"
        ? `developer_id=${userId}`
        : `company_id=${userId}`
      const res = await api.get<{ items: Conversation[] }>(`/api/messages/conversations?${params}`)
      setConversations(res.items)
    } catch (error) {
      console.error("Erreur lors du chargement des conversations", error)
    } finally {
      setLoading(false)
    }
  }, [userId, userRole])

  // Stocker la référence pour éviter les dépendances circulaires
  useEffect(() => {
    loadConversationsRef.current = loadConversations
  }, [loadConversations])

  // Charger les messages d'une conversation (memoized)
  const loadMessages = useCallback(async (conversation: Conversation) => {
    setLoadingMessages(true)
    try {
      const myParam = userRole === "developer"
        ? `my_developer_id=${userId}`
        : `my_company_id=${userId}`

      const peerParam = conversation.type === "developer"
        ? `peer_developer_id=${conversation.peer_id}`
        : `peer_company_id=${conversation.peer_id}`

      const projectParam = conversation.project_id ? `&project_id=${conversation.project_id}` : ''

      const res = await api.get<{ items: Message[] }>(`/api/messages/conversation?${myParam}&${peerParam}${projectParam}`)

      setMessages(res.items)

      // Clear message cache for this conversation
      messageIdCache.current.clear()
      res.items.forEach(msg => messageIdCache.current.add(msg.id))

      // Charger les infos des candidatures liées aux messages
      const applicationIds = res.items
        .filter(msg => msg.application_id)
        .map(msg => msg.application_id!)

      if (applicationIds.length > 0) {
        await loadApplicationsData(applicationIds)
      }

      // Reload conversations (debounced)
      if (loadConversationsTimeoutRef.current) {
        clearTimeout(loadConversationsTimeoutRef.current)
      }
      loadConversationsTimeoutRef.current = setTimeout(() => {
        loadConversations()
      }, 300)
    } catch (error) {
      console.error("Erreur lors du chargement des messages", error)
    } finally {
      setLoadingMessages(false)
    }
  }, [userId, userRole, loadConversations])

  // Envoyer un message (memoized)
  const sendMessage = useCallback(async () => {
    if (!selectedConversation || !newMessage.trim()) return

    setSending(true)
    try {
      const payload: any = {
        subject: "Message",
        body: newMessage.trim(),
      }

      // Ajouter le project_id si la conversation est liée à un projet
      if (selectedConversation.project_id) {
        payload.project_id = selectedConversation.project_id
      }

      if (userRole === "developer") {
        payload.sender_developer_id = userId
        if (selectedConversation.type === "company") {
          payload.receiver_company_id = selectedConversation.peer_id
        } else {
          payload.receiver_developer_id = selectedConversation.peer_id
        }
      } else {
        payload.sender_company_id = userId
        if (selectedConversation.type === "developer") {
          payload.receiver_developer_id = selectedConversation.peer_id
        } else {
          payload.receiver_company_id = selectedConversation.peer_id
        }
      }

      // Enregistrer le message dans la DB
      const response = await api.post("/api/messages", payload)

      // Créer l'objet message complet pour WebSocket
      const fullMessage: Message = {
        id: (response as { id: number }).id || Date.now() as number,
        sender_developer_id: payload.sender_developer_id || null,
        sender_company_id: payload.sender_company_id || null,
        receiver_developer_id: payload.receiver_developer_id || null,
        receiver_company_id: payload.receiver_company_id || null,
        project_id: null,
        subject: payload.subject,
        body: payload.body,
        sent_at: new Date().toISOString(),
        is_read: 0,
      }

      setNewMessage("")

      // Ajouter le message localement immédiatement (optimistic update)
      setMessages(prev => [...prev, fullMessage])
      messageIdCache.current.add(fullMessage.id)

      // Recharger les conversations immédiatement
      loadConversations()

      // Pas besoin de WebSocket avec le polling, les messages seront récupérés automatiquement
    } catch (error) {
      console.error("Erreur lors de l'envoi du message", error)
      showToast("Erreur lors de l'envoi du message", "error")
    } finally {
      setSending(false)
    }
  }, [selectedConversation, newMessage, userId, userRole, loadConversations])

  // Load conversations on mount
  useEffect(() => {
    setLoading(true)
    loadConversations()
  }, [loadConversations])

  // Load messages when conversation changes
  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation)
    }
  }, [selectedConversation, loadMessages])

  // Filter conversations (memoized)
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations

    const query = searchQuery.toLowerCase()
    return conversations.filter(conv =>
      conv.peer_name.toLowerCase().includes(query) ||
      conv.peer_email.toLowerCase().includes(query)
    )
  }, [conversations, searchQuery])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (loadConversationsTimeoutRef.current) {
        clearTimeout(loadConversationsTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div className="grid grid-cols-1 md:grid-cols-[350px_1fr] gap-4 h-[calc(100vh-150px)] md:h-[600px] w-full mb-8">
      {/* Liste des conversations - Cachée sur mobile si conversation sélectionnée */}
      <Card className={`bg-white border-0 flex flex-col h-full overflow-hidden w-full md:max-w-[350px] ${showMobileConversation ? 'hidden md:flex' : 'flex'}`}>
        <CardContent className="p-3 flex-1 flex flex-col overflow-hidden gap-3">
          <div className="space-y-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-muted-foreground" />
              <h3 className="font-semibold">Conversations</h3>
              {/* Indicateur de connexion WebSocket */}
              <div className="ml-auto" title={isConnected ? "Connecté" : "Déconnecté"}>
                {isConnected ? (
                  <Wifi className="h-4 w-4 text-green-600" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-600" />
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 apple-input-focus"
              />
            </div>
          </div>

          <ScrollArea className="flex-1 -mx-3 px-3 min-h-0">
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="p-3 rounded-lg bg-muted/50 animate-pulse">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? "Aucune conversation trouvée" : "Aucune conversation pour le moment"}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <AnimatePresence>
                  {filteredConversations.map((conv, index) => (
                    <motion.div
                      key={`${conv.type}-${conv.peer_id}-${conv.project_id || 'general'}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                    >
                      <button
                        onClick={() => {
                          setSelectedConversation(conv)
                          setShowMobileConversation(true) // Afficher la conversation sur mobile
                        }}
                        className={cn(
                          "w-full p-2 rounded-lg text-left transition-all duration-200 cursor-pointer overflow-hidden w-82",
                          // Couleur de fond selon le type de conversation au hover
                          conv.type === "developer"
                            ? "hover:bg-blue-500/10"
                            : "hover:bg-pink-500/10",
                          // Couleur de fond si sélectionné
                          selectedConversation?.peer_id === conv.peer_id &&
                            selectedConversation?.type === conv.type &&
                            selectedConversation?.project_id === conv.project_id
                            ? conv.type === "developer"
                              ? "bg-blue-500/20 border-l-2 border-blue-600"
                              : "bg-pink-500/20 border-l-2 border-pink-600"
                            : ""
                        )}
                      >
                        <div className="flex items-center gap-2 w-full max-w-full">
                          <div className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-full flex-shrink-0",
                            conv.type === "developer" ? "bg-blue-500/10" : "bg-pink-500/10"
                          )}>
                            {conv.type === "developer" ? (
                              <User2 className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Building2 className="h-4 w-4 text-pink-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 overflow-hidden max-w-full">
                            <div className="flex items-center gap-1 mb-0.5">
                              <p className="font-medium text-sm flex-1 min-w-0 truncate">{conv.peer_name}</p>
                              {conv.unread_count > 0 && (
                                <Badge
                                  variant="destructive"
                                  className="h-4 min-w-[16px] px-1 text-[9px] font-bold flex-shrink-0 animate-pulse"
                                >
                                  {conv.unread_count}
                                </Badge>
                              )}
                            </div>
                            {conv.project_title && (
                              <p className="text-[10px] text-green-600 font-medium truncate mb-0.5">
                                📄 {conv.project_title}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground truncate">
                              {conv.last_message || "Aucun message"}
                            </p>
                          </div>
                        </div>
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Zone de conversation - Cachée sur mobile si aucune conversation sélectionnée */}
      <Card className={`bg-white border-0 flex flex-col h-full overflow-hidden ${!showMobileConversation ? 'hidden md:flex' : 'flex'}`}>
        {!selectedConversation ? (
          <CardContent className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-30" />
              <p className="text-muted-foreground">
                Sélectionnez une conversation pour commencer
              </p>
            </div>
          </CardContent>
        ) : (
          <>
            {/* Header de conversation - fixe */}
            <div className="p-4 border-b flex items-center gap-3 flex-shrink-0">
              {/* Bouton retour (mobile uniquement) */}
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden p-2 h-auto"
                onClick={() => {
                  setShowMobileConversation(false)
                  setSelectedConversation(null)
                }}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>

              <div className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full",
                selectedConversation.type === "developer" ? "bg-blue-500/10" : "bg-pink-500/10"
              )}>
                {selectedConversation.type === "developer" ? (
                  <User2 className="h-5 w-5 text-blue-600" />
                ) : (
                  <Building2 className="h-5 w-5 text-pink-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{selectedConversation.peer_name}</p>
                {selectedConversation.project_title && (
                  <div className="flex items-center gap-1 mb-1">
                    <FileText className="h-3 w-3 text-green-600" />
                    <p className="text-xs text-green-600 font-medium truncate">
                      {selectedConversation.project_title}
                    </p>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">{selectedConversation.peer_email}</p>
              </div>
            </div>

            {/* Messages - zone scrollable */}
            <ScrollArea className="flex-1 p-4 overflow-y-auto">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Chargement...</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pb-4">
                  <AnimatePresence>
                    {messages.map((msg, index) => {
                      const isSentByMe = userRole === "developer"
                        ? msg.sender_developer_id === userId
                        : msg.sender_company_id === userId

                      // Déterminer qui a envoyé le message
                      const sentByDeveloper = msg.sender_developer_id !== null
                      const sentByCompany = msg.sender_company_id !== null

                      // Couleur de la bulle selon le rôle de l'émetteur
                      let bubbleColor = "bg-muted" // Par défaut
                      let textColor = "text-foreground"
                      let timeColor = "text-muted-foreground"

                      if (isSentByMe) {
                        // Mes messages
                        if (userRole === "developer") {
                          bubbleColor = "bg-blue-600"
                          textColor = "text-white"
                          timeColor = "text-blue-100"
                        } else {
                          bubbleColor = "bg-pink-600"
                          textColor = "text-white"
                          timeColor = "text-pink-100"
                        }
                      } else {
                        // Messages reçus
                        if (sentByDeveloper) {
                          bubbleColor = "bg-blue-600"
                          textColor = "text-white"
                          timeColor = "text-blue-100"
                        } else if (sentByCompany) {
                          bubbleColor = "bg-pink-600"
                          textColor = "text-white"
                          timeColor = "text-pink-100"
                        }
                      }

                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: index * 0.05 }}
                          className={cn(
                            "flex",
                            isSentByMe ? "justify-end" : "justify-start"
                          )}
                        >
                          <div className={cn("max-w-[70%] space-y-2")}>
                            {/* Badge candidature/proposition si applicable */}
                            {msg.application_id && (() => {
                              // Déterminer si c'est une candidature (dev->company) ou proposition (company->dev)
                              const isProposal = msg.sender_company_id !== null
                              const isApplication = msg.sender_developer_id !== null
                              const appData = applications.get(msg.application_id)
                              const appStatus = appData?.status || 'pending'

                              return (
                                <div className={cn(
                                  "rounded-lg p-3 border-2",
                                  isProposal
                                    ? "bg-blue-50 border-blue-200"
                                    : "bg-green-50 border-green-200"
                                )}>
                                  <div className="flex items-center gap-2 mb-2">
                                    <FileText className={cn(
                                      "h-4 w-4",
                                      isProposal ? "text-blue-600" : "text-green-600"
                                    )} />
                                    <span className={cn(
                                      "text-sm font-semibold",
                                      isProposal ? "text-blue-700" : "text-green-700"
                                    )}>
                                      {isProposal ? "Proposition de projet" : "Candidature"}
                                    </span>
                                    {appData?.project_title ? (
                                      <span className="text-xs text-muted-foreground">
                                        pour "{appData.project_title}"
                                      </span>
                                    ) : (
                                      <span className="text-xs text-gray-400 italic">
                                        (chargement...)
                                      </span>
                                    )}
                                  </div>

                                  {/* Boutons Accepter/Refuser */}
                                  {/* Pour entreprise qui reçoit une candidature */}
                                  {userRole === "company" && isApplication && msg.receiver_company_id === userId &&
                                    appStatus === 'pending' && (
                                      <div className="flex gap-2 mt-3">
                                        <Button
                                          size="sm"
                                          onClick={() => handleApplicationAction(msg.application_id!, 'accepted')}
                                          disabled={processingApplications.has(msg.application_id!)}
                                          className="bg-green-600 hover:bg-green-700 text-white text-xs"
                                        >
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Accepter la candidature
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleApplicationAction(msg.application_id!, 'rejected')}
                                          disabled={processingApplications.has(msg.application_id!)}
                                          className="text-xs"
                                        >
                                          <XCircle className="h-3 w-3 mr-1" />
                                          Refuser
                                        </Button>
                                      </div>
                                    )}

                                  {/* Pour développeur qui reçoit une proposition */}
                                  {userRole === "developer" && isProposal && msg.receiver_developer_id === userId &&
                                    appStatus === 'pending' && (
                                      <div className="flex gap-2 mt-3">
                                        <Button
                                          size="sm"
                                          onClick={() => handleApplicationAction(msg.application_id!, 'accepted')}
                                          disabled={processingApplications.has(msg.application_id!)}
                                          className="bg-green-600 hover:bg-green-700 text-white text-xs"
                                        >
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                          Accepter la proposition
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleApplicationAction(msg.application_id!, 'rejected')}
                                          disabled={processingApplications.has(msg.application_id!)}
                                          className="text-xs"
                                        >
                                          <XCircle className="h-3 w-3 mr-1" />
                                          Refuser
                                        </Button>
                                      </div>
                                    )}

                                  {/* Status si déjà traité */}
                                  {appStatus !== 'pending' && (
                                    <div className={cn(
                                      "text-xs font-medium mt-2 flex items-center gap-1",
                                      appStatus === 'accepted'
                                        ? "text-green-700"
                                        : "text-red-700"
                                    )}>
                                      {appStatus === 'accepted' ? (
                                        <><CheckCircle className="h-3 w-3" /> {isProposal ? "Proposition acceptée" : "Candidature acceptée"}</>
                                      ) : (
                                        <><XCircle className="h-3 w-3" /> {isProposal ? "Proposition refusée" : "Candidature refusée"}</>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })()}

                            {/* Message */}
                            <div
                              className={cn(
                                "rounded-lg p-3",
                                bubbleColor,
                                textColor
                              )}
                            >
                              <p className="text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                              <p className={cn("text-xs mt-1", timeColor)}>
                                {new Date(msg.sent_at).toLocaleString('fr-FR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                  {/* Élément invisible pour le scroll automatique */}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </ScrollArea>

            {/* Input d'envoi - fixe en bas */}
            <div className="p-4 border-t flex-shrink-0">
              {/* Bouton Proposer un projet (seulement pour les entreprises dans une conversation générale) */}
              {userRole === "company" &&
                selectedConversation?.type === "developer" &&
                !selectedConversation?.project_id && ( // Masquer si déjà dans une conversation de projet
                  <div className="mb-3">
                    <Button
                      type="button"
                      onClick={() => setShowProjectProposalModal(true)}
                      variant="outline"
                      size="sm"
                      className="w-full border-pink-600 text-pink-600 hover:bg-pink-50"
                    >
                      <Briefcase className="h-4 w-4 mr-2" />
                      Proposer un projet
                    </Button>
                  </div>
                )}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  sendMessage()
                }}
                className="flex gap-2"
              >
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Écrivez votre message..."
                  className="flex-1 apple-input-focus"
                  disabled={sending}
                />
                <Button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className={cn(
                    "text-white",
                    userRole === "developer"
                      ? "bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700"
                      : "bg-pink-600 hover:bg-pink-700 dark:bg-pink-600 dark:hover:bg-pink-700"
                  )}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </>
        )}
      </Card>

      {/* Modal de proposition de projet */}
      <Dialog open={showProjectProposalModal} onOpenChange={setShowProjectProposalModal}>
        <DialogContent className="bg-white dark:bg-white text-black dark:text-black max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-black dark:text-black">Proposer un projet</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {loadingProjects ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto" />
                <p className="text-sm text-muted-foreground mt-2">Chargement...</p>
              </div>
            ) : companyProjects.length === 0 ? (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground font-medium">Aucun projet disponible</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Tous vos projets ouverts ont déjà été proposés à ce développeur
                </p>
              </div>
            ) : (
              <div className="grid gap-3 max-h-[400px] overflow-y-auto">
                {companyProjects.map((project) => (
                  <Card
                    key={project.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => proposeProject(project.id, project.title)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-black">{project.title}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                            {project.description}
                          </p>
                          {project.skills && project.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {project.skills.slice(0, 3).map((skill: any) => (
                                <Badge key={skill.id} variant="secondary" className="text-xs">
                                  {skill.name}
                                </Badge>
                              ))}
                              {project.skills.length > 3 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{project.skills.length - 3}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                        <Button
                          size="sm"
                          className="ml-3 bg-pink-600 hover:bg-pink-700 text-white"
                          onClick={(e) => {
                            e.stopPropagation()
                            proposeProject(project.id, project.title)
                          }}
                        >
                          Proposer
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

