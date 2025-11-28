import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface SkillBadgeProps {
  name: string
  matched?: boolean
  className?: string
}

// Fonction pour générer une couleur cohérente basée sur le nom de la compétence
function stringToColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  // Palette de couleurs prédéfinies (couleurs pastel pour une meilleure lisibilité)
  const colors = [
    { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
    { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
    { bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-200' },
    { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-200' },
    { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-200' },
    { bg: 'bg-teal-100', text: 'text-teal-700', border: 'border-teal-200' },
    { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' },
    { bg: 'bg-lime-100', text: 'text-lime-700', border: 'border-lime-200' },
    { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
    { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
    { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
    { bg: 'bg-rose-100', text: 'text-rose-700', border: 'border-rose-200' },
  ]
  
  const index = Math.abs(hash) % colors.length
  return JSON.stringify(colors[index])
}

export function SkillBadge({ name, matched = false, className }: SkillBadgeProps) {
  // Si c'est une compétence matchée, utiliser le style vert
  if (matched) {
    return (
      <Badge 
        className={cn(
          "text-xs font-medium bg-green-600 text-white border-green-600",
          className
        )}
      >
        {name}
      </Badge>
    )
  }
  
  // Sinon, utiliser une couleur basée sur le nom
  const colorData = JSON.parse(stringToColor(name))
  
  return (
    <Badge 
      variant="outline"
      className={cn(
        "text-xs font-medium border",
        colorData.bg,
        colorData.text,
        colorData.border,
        className
      )}
    >
      {name}
    </Badge>
  )
}

