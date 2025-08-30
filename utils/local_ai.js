// utils/local-ai.js
import {BASE_HOST} from '../constants/constants.js'

class LocalAIAPI {
    constructor() {
        // 🌐 替换为你的本地 AI WebSocket 地址
        this.socketUrl = 'ws://'+BASE_HOST+':5001/chat'

        this.socketTask = null
        this.isConnected = false
        this.isConnecting = false
        this.reconnectDelay = 1000
        this.maxReconnectDelay = 10000
        this.reconnectAttempts = 0
        this.shouldReconnect = true

        // 缓存未发送的消息（连接成功后发送）
        this.messageQueue = []

        // 回调函数
        this.onMessageReceived = null // 流式接收每个 token
        this.onComplete = null // 完整回复结束
        this.onError = null // 错误通知
        this.onConnecting = null // 正在连接
        this.onConnected = null // 连接成功
    }

    // 设置回调（供页面注册）
    setCallbacks({
        onMessage,
        onComplete,
        onError,
        onConnecting,
        onConnected
    } = {}) {
        this.onMessageReceived = onMessage
        this.onComplete = onComplete
        this.onError = onError
        this.onConnecting = onConnecting
        this.onConnected = onConnected
    }

    // 连接 WebSocket
    connect() {
        if (this.isConnecting || this.isConnected) return

        this.isConnecting = true
        this.shouldReconnect = true

        if (this.onConnecting) {
            this.onConnecting()
        }

        console.log(`[LocalAI] 正在连接: ${this.socketUrl} (第 ${this.reconnectAttempts + 1} 次)`)

        this.socketTask = wx.connectSocket({
            url: this.socketUrl,
            header: {
                'Content-Type': 'application/json'
            }
        })

        this._bindEvents()
    }

    _bindEvents() {
        this.socketTask.onOpen(() => {
            this.isConnected = true
            this.isConnecting = false
            this.reconnectAttempts = 0
            console.log('[LocalAI] 连接成功')

            if (this.onConnected) {
                this.onConnected()
            }

            // 发送队列中的消息
            if (this.messageQueue.length > 0) {
                const {
                    message,
                    context,
                    resolve,
                    reject
                } = this.messageQueue.shift()
                this._send(message, context, resolve, reject)
            }
        })

        this.socketTask.onMessage((res) => {
            try {
                const data = res.data // string 或 ArrayBuffer

                if (typeof data !== 'string') {
                    console.warn('[LocalAI] 非文本消息:', data)
                    return
                }

                // 假设后端发送的是 JSON: { type: 'token' | 'done', text: '...' }
                let parsed
                try {
                    parsed = JSON.parse(data)
                } catch (e) {
                    // 兼容纯文本流
                    this._handleToken(data)
                    return
                }

                if (parsed.type === 'token') {
                    this._handleToken(parsed.text)
                } else if (parsed.type === 'done') {
                    this._handleDone(parsed.text)
                } else if (parsed.type === 'error') {
                    this._handleError(new Error(parsed.message || 'AI 返回错误'))
                }
            } catch (err) {
                console.error('[LocalAI] 处理消息失败:', err)
                this._handleError(err)
            }
        })

        this.socketTask.onError((err) => {
            console.error('[LocalAI] 连接错误:', err)
            this._handleError(new Error(`连接失败: ${err.errMsg || '未知错误'}`))
        })

        this.socketTask.onClose((res) => {
            console.log('[LocalAI] 连接关闭:', res)
            this.isConnected = false
            this.isConnecting = false
            this.socketTask = null

            if (res.code !== 1000) { // 正常关闭是 1000
                this._maybeReconnect()
            }
        })
    }

    _handleToken(text) {
        if (this.onMessageReceived) {
            this.onMessageReceived(text)
        }
    }

    _handleDone(finalText) {
        if (this.onComplete) {
            this.onComplete(finalText)
        }
    }

    _handleError(err) {
        if (this.onError) {
            this.onError(err)
        }
        this.isConnected = false
        this.isConnecting = false
        this._maybeReconnect()
    }

    _maybeReconnect() {
        if (!this.shouldReconnect) return

        const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts), this.maxReconnectDelay)
        this.reconnectAttempts += 1

        console.log(`[LocalAI] ${delay}ms 后尝试重连...`)

        setTimeout(() => {
            this.connect()
        }, delay)
    }

    // 发送消息（主接口）
    sendMessage(message, context = []) {
        console.log('[LocalAI] sendMessage called with:', { message, context }) // ✅ 加日志

        return new Promise((resolve, reject) => {
            console.log(message)

            if (!this.isConnected && ! this.isConnecting) {
                console.log('[LocalAI] 未连接，加入队列')
                this.messageQueue.push({
                    message,
                    context,
                    resolve,
                    reject
                })
                this.connect()
                return
            }

            this._send(message, context, resolve, reject)
        })
    }

    _send(message, context, resolve, reject) {
        const payload = {
            methods:"chat",
            query: message,
            chat_history: context.map(msg => ({
                role: msg.type === 'user' ? 'user' : 'assistant',
                content: msg.content
            }))
        }

        this.socketTask.send({
            data: JSON.stringify(payload),
            success: () => {
                console.log('[LocalAI] 消息已发送:', message)
            },
            fail: (err) => {
                console.error('[LocalAI] 发送失败:', err)
                reject(new Error('消息发送失败'))
                this._handleError(new Error('发送失败'))
            }
        })

        // 默认 resolve 在 onComplete 中调用
        // 你也可以在这里 resolve({ sent: true })，看需求
    }

    // 检查连接状态
    getStatus() {
        return {
            isConnected: this.isConnected,
            isConnecting: this.isConnecting,
            hasSocket: !!this.socketTask,
            queueLength: this.messageQueue.length
        }
    }

    // 手动关闭
    close() {
        this.shouldReconnect = false
        if (this.socketTask) {
            this.socketTask.close({
                code: 1000,
                reason: '用户手动关闭'
            })
            this.socketTask = null
        }
        this.isConnected = false
        this.isConnecting = false
    }

    // 重新连接
    reconnect() {
        this.close()
        this.shouldReconnect = true
        this.connect()
    }
}

// 单例导出
const localAIAPI = new LocalAIAPI()
export default localAIAPI