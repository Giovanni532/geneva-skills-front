import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { FolderOpen } from "lucide-react"

interface CategoryBadgeProps {
  name: string
  className?: string
}

// Fonction pour générer une couleur cohérente basée sur le nom de la catégorie
function stringToColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  // Palette de couleurs pour les catégories (tons roses, violets, indigos)
  const colors = [
    { bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-200' },
    { bg: 'bg-rose-100', text: 'text-rose-700', border: 'border-rose-200' },
    { bg: 'bg-fuchsia-100', text: 'text-fuchsia-700', border: 'border-fuchsia-200' },
    { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
    { bg: 'bg-violet-100', text: 'text-violet-700', border: 'border-violet-200' },
    { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-200' },
  ]
  
  const index = Math.abs(hash) % colors.length
  return JSON.stringify(colors[index])
}

export function CategoryBadge({ name, className }: CategoryBadgeProps) {
  const colorData = JSON.parse(stringToColor(name))
  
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
      <FolderOpen className="h-3 w-3" />
      {name}
    </Badge>
  )
}

