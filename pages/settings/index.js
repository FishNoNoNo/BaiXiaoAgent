// pages/settings/index.js
const app = getApp()

Page({
  data: {
    version: '1.0.0',
    cozeApiKey: '',
    darkMode: true,
    about: {
      name: '校猫百晓生',
      description: '中国计量大学的智能助手，解答校园生活、学习、娱乐等问题。',
      developer: '开发者信息'
    }
  },

  onLoad() {
    // 加载设置
    this.loadSettings()
  },

  loadSettings() {
    // 从本地存储加载设置
    const cozeApiKey = wx.getStorageSync('cozeApiKey') || ''
    const darkMode = wx.getStorageSync('darkMode') !== false // 默认为true
    
    this.setData({
      cozeApiKey,
      darkMode
    })
  },

  // 设置API密钥
  setApiKey() {
    wx.showModal({
      title: '设置API密钥',
      content: '请输入Coze API密钥',
      editable: true,
      placeholderText: '请输入API密钥',
      success: (res) => {
        if (res.confirm && res.content) {
          const apiKey = res.content.trim()
          this.setData({ cozeApiKey: apiKey })
          wx.setStorageSync('cozeApiKey', apiKey)
          app.globalData.cozeApiKey = apiKey
          
          wx.showToast({
            title: '设置成功',
            icon: 'success'
          })
        }
      }
    })
  },

  // 切换深色模式
  toggleDarkMode() {
    const darkMode = !this.data.darkMode
    this.setData({ darkMode })
    wx.setStorageSync('darkMode', darkMode)
    
    // 应用主题
    this.applyTheme(darkMode)
  },

  // 应用主题
  applyTheme(isDark) {
    // TODO: 实现主题切换逻辑
  },

  // 清空聊天记录
  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有聊天记录吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          app.clearChatHistory()
          wx.showToast({
            title: '已清空聊天记录',
            icon: 'success'
          })
        }
      }
    })
  },

  // 关于信息
  showAbout() {
    wx.showModal({
      title: '关于' + this.data.about.name,
      content: this.data.about.description + '\n\n' + this.data.about.developer,
      showCancel: false
    })
  }
}) 