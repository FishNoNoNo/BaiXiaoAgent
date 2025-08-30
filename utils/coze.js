// utils/coze.js

class CozeAPI {
  constructor() {
    this.baseUrl = 'https://api.coze.cn/v1/workflows/chat'
    this.workflowId = '7505118927828434954'
    this.appId = '7489337931891998720'
    this.token = 'pat_Naz10ZdvTGmlrhMGIEYY2oDZdkKsFymmJl7cO4UplH3paLrHmlixXzVvxOMDJCaj'
  }

  // 设置API Token
  setToken(token) {
    this.token = token
  }

  // 解析SSE响应数据
  parseSSEResponse(sseData) {
    try {
      const messages = []
      const events = sseData.split('\n\n')
      
      for (const event of events) {
        if (!event.trim()) continue
        
        const lines = event.split('\n')
        const eventType = lines[0].replace('event: ', '')
        const dataStr = lines[1].replace('data: ', '')
        
        try {
          const data = JSON.parse(dataStr)
          
          if (eventType === 'conversation.message.completed') {
            return {
              content: data.content,
              type: 'ai'
            }
          }
        } catch (e) {
          console.warn('解析事件数据失败:', e)
        }
      }
      
      return {
        content: '抱歉，我暂时无法回答。',
        type: 'ai'
      }
    } catch (error) {
      console.error('解析SSE响应失败:', error)
      return {
        content: '解析响应时出错',
        type: 'ai'
      }
    }
  }

  // 发送消息到Coze
  async sendMessage(message, context = []) {
    if (!this.token) {
      throw new Error('Token未设置')
    }

    try {
      console.log('发送消息请求:', {
        url: this.baseUrl,
        workflowId: this.workflowId,
        appId: this.appId,
        message
      })

      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: this.baseUrl,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
          },
          data: {
            workflow_id: this.workflowId,
            app_id: this.appId,
            parameters: {},
            additional_messages: [
              ...context.map(msg => ({
                content_type: 'text',
                role: msg.type === 'user' ? 'user' : 'assistant',
                type: msg.type === 'user' ? 'question' : 'answer',
                content: msg.content
              })),
              {
                content_type: 'text',
                role: 'user',
                type: 'question',
                content: message
              }
            ]
          },
          success: (res) => {
            console.log('API响应成功:', res)
            resolve(res)
          },
          fail: (err) => {
            console.error('API请求失败:', err)
            reject(err)
          }
        })
      })

      console.log('完整API响应:', response)

      if (response.statusCode === 200 && response.data) {
        return this.parseSSEResponse(response.data)
      } else {
        const errorMsg = response.data ? JSON.stringify(response.data) : '未知错误'
        console.error('API响应错误:', {
          statusCode: response.statusCode,
          data: response.data,
          error: errorMsg
        })
        throw new Error(`发送消息失败: ${response.statusCode} - ${errorMsg}`)
      }
    } catch (error) {
      console.error('Coze API调用失败:', error)
      throw error
    }
  }

  // 检查会话状态
  async checkSessionStatus() {
    try {
      console.log('检查会话状态请求:', {
        url: this.baseUrl,
        workflowId: this.workflowId,
        appId: this.appId
      })

      const response = await new Promise((resolve, reject) => {
        wx.request({
          url: this.baseUrl,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
          },
          data: {
            workflow_id: this.workflowId,
            app_id: this.appId,
            parameters: {},
            additional_messages: [
              {
                content_type: 'text',
                role: 'user',
                type: 'question',
                content: 'ping'
              }
            ]
          },
          success: (res) => {
            console.log('状态检查响应成功:', res)
            resolve(res)
          },
          fail: (err) => {
            console.error('状态检查请求失败:', err)
            reject(err)
          }
        })
      })

      console.log('完整状态检查响应:', response)

      if (!response) {
        console.error('状态检查响应为空')
        return {
          is_online: false,
          status: 'error',
          error: '响应为空'
        }
      }

      if (response.statusCode === 200) {
        const result = this.parseSSEResponse(response.data)
        return {
          is_online: true,
          status: 'online',
          data: result
        }
      } else {
        const errorMsg = response.data ? JSON.stringify(response.data) : '未知错误'
        console.error('会话状态检查失败:', {
          statusCode: response.statusCode,
          data: response.data,
          error: errorMsg
        })
        return {
          is_online: false,
          status: 'offline',
          error: `状态码: ${response.statusCode}, 错误: ${errorMsg}`
        }
      }
    } catch (error) {
      console.error('检查会话状态失败:', error)
      return {
        is_online: false,
        status: 'error',
        error: error.message || '网络请求失败'
      }
    }
  }
}

// 创建单例实例
const cozeAPI = new CozeAPI()

export default cozeAPI 