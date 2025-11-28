import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Tag } from "lucide-react"

interface KeywordBadgeProps {
  label: string
  className?: string
}

// Fonction pour générer une couleur cohérente basée sur le label du mot-clé
function stringToColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  // Palette de couleurs pour les mots-clés (tons oranges, jaunes, ambrés)
  const colors = [
    { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
    { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
    { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
    { bg: 'bg-lime-100', text: 'text-lime-700', border: 'border-lime-200' },
    { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' },
    { bg: 'bg-teal-100', text: 'text-teal-700', border: 'border-teal-200' },
    { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-200' },
    { bg: 'bg-sky-100', text: 'text-sky-700', border: 'border-sky-200' },
  ]
  
  const index = Math.abs(hash) % colors.length
  return JSON.stringify(colors[index])
}

export function KeywordBadge({ label, className }: KeywordBadgeProps) {
  const colorData = JSON.parse(stringToColor(label))
  
  return (
    <Badge 
      variant="outline"
      className={cn(
        "text-xs font-medium border",
        colorData.bg,
        colorData.text,
        colorData.border,
        "flex items-center gap-1",
        className
      )}
    >
      <Tag className="h-3 w-3" />
      {label}
    </Badge>
  )
}

