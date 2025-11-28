import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { MessageCircle, Send } from "lucide-react"

interface ContactDeveloperModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  developer: {
    id: number
    first_name: string
    last_name: string
  }
  project?: {
    id: number
    title: string
  }
  onSend: (subject: string, message: string) => Promise<void>
}

export function ContactDeveloperModal({
  open,
  onOpenChange,
  developer,
  project,
  onSend
}: ContactDeveloperModalProps) {
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)

  // Réinitialiser le formulaire quand le modal s'ouvre ou quand le développeur change
  useEffect(() => {
    if (open) {
      const newSubject = project ? `À propos du projet "${project.title}"` : "Nouveau message"
      const newMessage = project 
        ? `Bonjour ${developer.first_name},\n\nNous sommes intéressés par votre profil pour le projet "${project.title}".\n\n` 
        : `Bonjour ${developer.first_name},\n\nNous sommes intéressés par votre profil.\n\n`
      
      setSubject(newSubject)
      setMessage(newMessage)
    }
  }, [open, developer.id, developer.first_name, project])

  async function handleSend() {
    if (!message.trim() || !subject.trim()) return

    setSending(true)
    try {
      await onSend(subject.trim(), message.trim())
      onOpenChange(false)
      // Le formulaire sera automatiquement réinitialisé par le useEffect à la prochaine ouverture
    } catch (error) {
      console.error("Erreur lors de l'envoi", error)
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] !bg-white text-gray-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-gray-900">
            <MessageCircle className="h-5 w-5 text-primary" />
            Contacter {developer.first_name} {developer.last_name}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Personnalisez votre message avant de l'envoyer au développeur.
            {project && (
              <span className="block mt-1 text-primary font-medium">
                Projet : {project.title}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-gray-700">Sujet</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Sujet du message"
              disabled={sending}
              className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-gray-700">Message</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Écrivez votre message ici..."
              rows={8}
              disabled={sending}
              className="resize-none bg-white border-gray-300 text-gray-900 placeholder:text-gray-400"
            />
            <p className="text-xs text-gray-500">
              {message.length} caractères
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={sending}
            className="border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          >
            Annuler
          </Button>
          <Button
            onClick={handleSend}
            disabled={sending || !message.trim() || !subject.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {sending ? (
              <>Envoi en cours...</>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Envoyer
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

