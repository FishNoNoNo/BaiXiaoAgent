// app.js
import {BASE_HOST} from './constants/constants.js'


App({
  globalData: {
    userInfo: null,
    chatHistory: [],
    cozeApiKey: '', // Coze API密钥
    systemInfo: {}, // 系统信息对象
    token:null
  },

  onLaunch() {
    // 从本地存储获取聊天历史
    const chatHistory = wx.getStorageSync('chatHistory') || []
    this.globalData.chatHistory = chatHistory

    // 获取系统信息（使用新API）
    try {
      // 获取基础信息
      const appBaseInfo = wx.getAppBaseInfo()
      // 获取设备信息
      const deviceInfo = wx.getDeviceInfo()
      // 获取窗口信息
      const windowInfo = wx.getWindowInfo()
      // 获取系统设置
      const systemSetting = wx.getSystemSetting()
      // 获取授权信息
      const appAuthorizeSetting = wx.getAppAuthorizeSetting()

      // 合并所有信息
      this.globalData.systemInfo = {
        ...appBaseInfo,
        ...deviceInfo,
        ...windowInfo,
        settings: systemSetting,
        authorize: appAuthorizeSetting
      }

      console.log('系统信息获取成功:', this.globalData.systemInfo)
    } catch (error) {
      console.error('获取系统信息失败:', error)
    }
  },

  // 保存聊天记录到本地存储
  saveChatHistory() {
    wx.setStorageSync('chatHistory', this.globalData.chatHistory)
  },

  // 清空聊天记录
  clearChatHistory() {
    this.globalData.chatHistory = []
    wx.setStorageSync('chatHistory', [])
  },

  login(){
    wx.login({
        success: (res) => {
          if (res.code) {
            // 将 code 发送到你的服务器
            wx.request({
              url: 'https://'+BASE_HOST+'/login',
              method: 'POST',
              data: { code: res.code },
              success: (serverRes) => {
                const token = serverRes.data.token;
                wx.setStorageSync('token', token);
                this.globalData.token = token;
              },
              fail: () => {
                wx.showToast({ title: '登录失败', icon: 'none' });
              }
            });
          }
        },
        fail: () => {
          wx.showToast({ title: '微信登录失败', icon: 'none' });
        }
      });
  }
}) 