import { useState } from "react"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/auth"
import { useToast } from "@/components/ui/toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Send } from "lucide-react"

interface ApplyModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    project: {
        id: number
        title: string
        company_id: number
        company_name?: string
    } | null
    onSuccess?: () => void
}

export function ApplyModal({ open, onOpenChange, project, onSuccess }: ApplyModalProps) {
    const session = useAuthStore((s) => s.session)
    const { showToast } = useToast()
    const [message, setMessage] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit() {
        if (!session?.user.id || !project) return
        if (message.trim().length < 10) {
            showToast("Votre message doit contenir au moins 10 caractères", "error")
            return
        }

        setLoading(true)
        try {
            // 1. Créer la candidature
            const applicationResponse = await api.post<{ id: number }>('/api/applications', {
                project_id: project.id,
                developer_id: session.user.id,
                message: message
            })

            // 2. Envoyer un message à l'entreprise lié à cette candidature (SANS project_id pour conversation générale)
            await api.post('/api/messages', {
                sender_developer_id: session.user.id,
                receiver_company_id: project.company_id,
                application_id: applicationResponse.id,
                subject: `Candidature pour ${project.title}`,
                body: message
            })

            showToast("Candidature envoyée avec succès !", "success")
            onOpenChange(false)
            setMessage("")
            onSuccess?.()
        } catch (error: any) {
            showToast(error?.error || "Erreur lors de l'envoi de la candidature", "error")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl bg-white dark:bg-white text-black dark:text-black">
                <DialogHeader>
                    <DialogTitle className="text-black dark:text-black">
                        Postuler au projet
                    </DialogTitle>
                </DialogHeader>
                {project && (
                    <div className="space-y-4">
                        <div>
                            <h3 className="font-semibold text-lg">{project.title}</h3>
                            {project.company_name && (
                                <p className="text-sm text-muted-foreground">{project.company_name}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Message de motivation *</Label>
                            <Textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Expliquez pourquoi vous êtes le candidat idéal pour ce projet..."
                                className="min-h-[150px] resize-none"
                                rows={6}
                            />
                            <p className="text-xs text-muted-foreground">
                                Minimum 10 caractères ({message.length}/10)
                            </p>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button
                                onClick={handleSubmit}
                                disabled={loading || message.trim().length < 10}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white"
                            >
                                <Send className="h-4 w-4 mr-2" />
                                {loading ? "Envoi en cours..." : "Envoyer ma candidature"}
                            </Button>
                            <Button
                                onClick={() => onOpenChange(false)}
                                variant="outline"
                            >
                                Annuler
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}

