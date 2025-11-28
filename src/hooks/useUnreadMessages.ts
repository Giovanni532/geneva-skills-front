import { useEffect, useState } from "react"
import { api } from "@/lib/api"

export function useUnreadMessages(userId: number | null, userRole: "developer" | "company" | null) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!userId || !userRole) {
      setUnreadCount(0)
      return
    }

    async function loadUnread() {
      try {
        const params = userRole === "developer" 
          ? `developer_id=${userId}` 
          : `company_id=${userId}`
        
        const res = await api.get<{ items: any[] }>(`/api/messages/conversations?${params}`)
        const total = res.items.reduce((sum, conv) => sum + (conv.unread_count || 0), 0)
        setUnreadCount(total)
      } catch (error) {
        console.error("Erreur lors du chargement des messages non lus", error)
      }
    }

    loadUnread()
    
    // Recharger toutes les 3 secondes (synchronisé avec le polling)
    const interval = setInterval(loadUnread, 3000)
    
    return () => clearInterval(interval)
  }, [userId, userRole])

  return unreadCount
}

