import { useEffect, useRef, useState, useCallback } from "react"

export type WebSocketMessage = {
    type: string
    message?: any
    sender?: {
        userId: number
        userRole: string
    }
    timestamp?: number
    [key: string]: any
}

export type WebSocketOptions = {
    url: string
    userId: number
    userRole: "developer" | "company"
    onMessage?: (message: WebSocketMessage) => void
    onConnect?: () => void
    onDisconnect?: () => void
    onError?: (error: Event) => void
    autoReconnect?: boolean
    reconnectInterval?: number
    heartbeatInterval?: number
}

export function useWebSocket(options: WebSocketOptions) {
    const {
        url,
        userId,
        userRole,
        onMessage,
        onConnect,
        onDisconnect,
        onError,
        autoReconnect = true,
        reconnectInterval = 2000, // Reduced from 3000ms
        heartbeatInterval = 30000, // 30s heartbeat
    } = options

    const wsRef = useRef<WebSocket | null>(null)
    const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const heartbeatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const messageQueueRef = useRef<any[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("disconnected")

    // Memoize callbacks to avoid recreating on every render
    const stableOnMessage = useRef(onMessage)
    const stableOnConnect = useRef(onConnect)
    const stableOnDisconnect = useRef(onDisconnect)
    const stableOnError = useRef(onError)

    useEffect(() => {
        stableOnMessage.current = onMessage
        stableOnConnect.current = onConnect
        stableOnDisconnect.current = onDisconnect
        stableOnError.current = onError
    }, [onMessage, onConnect, onDisconnect, onError])

    // Start heartbeat to keep connection alive
    const startHeartbeat = useCallback(() => {
        if (heartbeatTimeoutRef.current) {
            clearInterval(heartbeatTimeoutRef.current)
        }

        heartbeatTimeoutRef.current = setInterval(() => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: "ping" }))
            }
        }, heartbeatInterval)
    }, [heartbeatInterval])

    // Process queued messages when connection is restored
    const processQueue = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN && messageQueueRef.current.length > 0) {
            console.log(`[WebSocket] Processing ${messageQueueRef.current.length} queued messages`)

            messageQueueRef.current.forEach(msg => {
                wsRef.current?.send(JSON.stringify(msg))
            })

            messageQueueRef.current = []
        }
    }, [])

    const connect = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            return
        }

        setConnectionStatus("connecting")

        try {
            const ws = new WebSocket(url)
            ws.binaryType = "arraybuffer" // Optimize binary data

            ws.onopen = () => {
                console.log("[WebSocket] ⚡ Connected")
                setIsConnected(true)
                setConnectionStatus("connected")

                // Authenticate immediately
                ws.send(JSON.stringify({
                    type: "auth",
                    userId,
                    userRole,
                    timestamp: Date.now()
                }))

                // Start heartbeat
                startHeartbeat()

                // Process queued messages
                processQueue()

                stableOnConnect.current?.()
            }

            ws.onmessage = (event) => {
                try {
                    const data: WebSocketMessage = JSON.parse(event.data)

                    // Skip heartbeat responses
                    if (data.type === "pong") return

                    stableOnMessage.current?.(data)
                } catch (error) {
                    console.error("[WebSocket] Parse error:", error)
                }
            }

            ws.onerror = (error) => {
                console.error("[WebSocket] ❌ Error")
                stableOnError.current?.(error)
            }

            ws.onclose = () => {
                console.log("[WebSocket] ⚠️  Disconnected")
                setIsConnected(false)
                setConnectionStatus("disconnected")
                wsRef.current = null

                // Clear heartbeat
                if (heartbeatTimeoutRef.current) {
                    clearInterval(heartbeatTimeoutRef.current)
                }

                stableOnDisconnect.current?.()

                // Auto reconnect
                if (autoReconnect) {
                    reconnectTimeoutRef.current = setTimeout(() => {
                        console.log("[WebSocket] 🔄 Reconnecting...")
                        connect()
                    }, reconnectInterval)
                }
            }

            wsRef.current = ws
        } catch (error) {
            console.error("[WebSocket] Connection failed:", error)
            setConnectionStatus("disconnected")
        }
    }, [url, userId, userRole, autoReconnect, reconnectInterval, startHeartbeat, processQueue])

    const disconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current)
            reconnectTimeoutRef.current = null
        }

        if (wsRef.current) {
            wsRef.current.close()
            wsRef.current = null
        }

        setIsConnected(false)
        setConnectionStatus("disconnected")
    }, [])

    const sendMessage = useCallback((message: any) => {
        const enrichedMessage = {
            ...message,
            timestamp: Date.now()
        }

        if (wsRef.current?.readyState === WebSocket.OPEN) {
            try {
                wsRef.current.send(JSON.stringify(enrichedMessage))
                return true
            } catch (error) {
                console.error("[WebSocket] Send failed:", error)
                // Queue message for retry
                messageQueueRef.current.push(enrichedMessage)
                return false
            }
        } else {
            console.warn("[WebSocket] Queueing message - not connected")
            // Queue message for when connection is restored
            messageQueueRef.current.push(enrichedMessage)
            return false
        }
    }, [])

    // Connect on mount
    useEffect(() => {
        connect()

        // Cleanup on unmount
        return () => {
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current)
                reconnectTimeoutRef.current = null
            }
            if (heartbeatTimeoutRef.current) {
                clearInterval(heartbeatTimeoutRef.current)
                heartbeatTimeoutRef.current = null
            }
            if (wsRef.current) {
                wsRef.current.close()
                wsRef.current = null
            }
            messageQueueRef.current = []
        }
    }, [connect])

    return {
        isConnected,
        connectionStatus,
        sendMessage,
        disconnect,
        reconnect: connect,
    }
}

