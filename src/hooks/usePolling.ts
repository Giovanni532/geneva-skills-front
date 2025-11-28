import { useEffect, useRef, useCallback } from 'react'

interface UsePollingOptions {
  onMessage: (data: any) => void
  userId: number | null
  userRole: 'developer' | 'company' | null
  interval?: number // Intervalle en ms (défaut: 3000 = 3 secondes)
}

/**
 * Hook pour le polling HTTP (alternative au WebSocket)
 * Vérifie régulièrement s'il y a de nouveaux messages
 */
export function usePolling({
  onMessage,
  userId,
  userRole,
  interval = 3000
}: UsePollingOptions) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastCheckRef = useRef<number>(Date.now())
  const isPollingRef = useRef<boolean>(false)
  const onMessageRef = useRef(onMessage)

  // Garder onMessage à jour sans recréer le polling
  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  const checkNewMessages = useCallback(async () => {
    if (!userId || !userRole || isPollingRef.current) return

    isPollingRef.current = true

    try {
      const params = userRole === 'developer'
        ? `developer_id=${userId}`
        : `company_id=${userId}`

      // Récupérer uniquement les messages depuis le dernier check
      const url = `${import.meta.env.VITE_API_BASE || 'https://2512.ict-expert.ch'}/api/messages?${params}&since=${lastCheckRef.current}`

      const response = await fetch(url, { credentials: 'include' })

      if (response.ok) {
        const data = await response.json()

        // Si on a de nouveaux messages
        if (data.items && data.items.length > 0) {
          // Envoyer chaque message comme s'il venait du WebSocket
          data.items.forEach((message: any) => {
            onMessageRef.current({
              type: 'new_message',
              message: message
            })
          })
        }

        lastCheckRef.current = Date.now()
      }
    } catch (error) {
      // Silencieux
    } finally {
      isPollingRef.current = false
    }
  }, [userId, userRole])

  useEffect(() => {
    if (!userId || !userRole) {
      return
    }

    // Premier check immédiat
    checkNewMessages()

    // Puis polling régulier
    intervalRef.current = setInterval(() => {
      checkNewMessages()
    }, interval)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [userId, userRole, interval, checkNewMessages])

  return {
    isConnected: true, // Toujours "connecté" en polling
  }
}

