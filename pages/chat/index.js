// pages/chat/index.js
const app = getApp()

// ❌ 删除：import cozeAPI from '../../utils/coze.js'
import localAIAPI from '../../utils/local_ai.js' // ✅ 保留本地 AI

Page({
    data: {
        messages: [],
        inputValue: '',
        isLoading: false,
        // ❌ 删除：sessionStatus
        canSend: false,
        messageAreaPadding: '70px',
        keyboardHeight: '0px',
        scrollTop: 0,

        // ✅ 新增：本地连接状态
        localStatus: 'disconnected' // 'connecting', 'connected', 'error'
    },

    onLoad() {
        // 从全局获取聊天记录
        this.setData({
            messages: app.globalData.chatHistory || []
        })

        // ✅ 初始化本地 AI 并连接
        this.initLocalAI()

        this.listenToKeyboard()
    },

    onUnload() {
        // ✅ 页面卸载时关闭连接
        localAIAPI.close()
        wx.offKeyboardHeightChange()
    },

    onReady() {
        this.scrollToBottom()
    },

    // ✅ 初始化本地 AI 连接
    initLocalAI() {
        // 设置回调
        localAIAPI.setCallbacks({
            onConnecting: () => {
                console.log('[LocalAI] 正在连接...')
                this.setData({
                    localStatus: 'connecting',
                    // isLoading: true
                })
            },
            onConnected: () => {
                console.log('[LocalAI] 连接成功')
                this.setData({
                    localStatus: 'connected'
                })
                wx.showToast({
                    title: 'AI 已连接',
                    icon: 'success',
                    duration: 1000
                })
            },
            onMessage: (token) => {
                // ✅ 流式追加 AI 回复
                console.log("onMessage",token)
                const messages = this.data.messages
                const lastMsg = messages[messages.length - 1]
                if (lastMsg && lastMsg.type === 'ai') {
                    lastMsg.content += token
                } else {
                    messages.push({
                        type: 'ai',
                        content: token
                    })
                }
                this.setData({
                    messages:messages
                })
                this.scrollToBottom()
            },
            onComplete: () => {
                console.log('[LocalAI] 回复完成')
                this.setData({
                    isLoading: false
                })
                // 保存聊天记录
                app.globalData.chatHistory = this.data.messages
                app.saveChatHistory()
            },
            onError: (err) => {
                console.error('[LocalAI] 错误:', err)
                this.setData({
                    localStatus: 'error',
                    isLoading: false
                })
                wx.showToast({
                    title: 'AI 连接失败',
                    icon: 'none'
                })
            }
        })

        // 开始连接
        localAIAPI.connect()
    },

    // 监听键盘高度变化
    listenToKeyboard() {
        wx.onKeyboardHeightChange((res) => {
            this.setData({
                messageAreaPadding: `${res.height + 65}px`,
                keyboardHeight: `${res.height - 1}px`
            })
        })
    },

    // 输入框内容变化
    onInput(e) {
        const value = e.detail.value
        this.setData({
            inputValue: value,
            canSend: value.trim().length > 0
        })
    },

    // 发送消息
    async sendMessage() {
        console.log('【sendMessage 被调用】', this.data)
        const {
            inputValue,
            messages,
            isLoading,
            canSend
        } = this.data
        console.log('获取基础信息', this.data)

        // 防止空消息和重复发送
        console.log(canSend)
        console.log(canSend)

        if (!canSend || isLoading) return
        console.log("空消息检验")
        // 添加用户消息
        const userMessage = {
            type: 'user',
            content: inputValue,
            timestamp: Date.now()
        }
        console.log("用户信息")
        this.setData({
            messages: [...messages, userMessage],
            inputValue: '',
            canSend: false,
            isLoading: true
        })

        console.log("设置数值")
        // 保存到全局
        app.globalData.chatHistory = this.data.messages
        app.saveChatHistory()
        console.log("保存到本地")
        this.scrollToBottom()

        try {
            // ✅ 发送消息（无需 await，流式通过 onMessage 回调）
            console.log("sendMessage before")

            localAIAPI.sendMessage(inputValue, messages.slice(-6, -1))
            console.log("sendMessage after")
            // 注意：AI 回复通过 onMessage 流式接收，不是这里返回
        } catch (error) {
            console.error('发送失败:', error)
            this.setData({
                isLoading: false
            })

            // 移除 loading 中的 AI 消息（如果有）
            const updatedMessages = this.data.messages.slice(0, -1)
            this.setData({
                messages: updatedMessages
            })
            app.globalData.chatHistory = updatedMessages
            app.saveChatHistory()

            wx.showToast({
                title: '发送失败，请重试',
                icon: 'none'
            })
        }
    },

    // 滚动到底部
    scrollToBottom() {
        const len = this.data.messages.length
        if (len > 0) {
            this.setData({
                scrollTop: len * 1000
            })
            wx.pageScrollTo({
                scrollTop: this.data.scrollTop,
                duration: 300
            })
        }
    },

    // 清空聊天记录
    clearHistory() {
        wx.showModal({
            title: '确认清空',
            content: '确定要清空所有聊天记录吗？',
            success: (res) => {
                if (res.confirm) {
                    this.setData({
                        messages: [],
                        canSend: false
                    })
                    app.clearChatHistory()
                    wx.showToast({
                        title: '已清空聊天记录',
                        icon: 'success'
                    })
                }
            }
        })
    }
})