// pages/splash/index.js
const app = getApp()

Page({
  data: {
    canvasWidth: 0,
    canvasHeight: 0,
    animationComplete: false
  },

  onLoad() {
    // 获取窗口信息设置画布大小
    const info = wx.getWindowInfo()
    this.setData({
      canvasWidth: info.windowWidth,
      canvasHeight: info.windowHeight
    })
    // 初始化动画
    this.initAnimation()
  },

  onReady() {
    // 页面渲染完成后开始动画
    this.startAnimation()
  },

  onUnload() {
    // 清理定时器
    if (this.animationTimer) {
      clearTimeout(this.animationTimer)
    }
  },

  initAnimation() {
    // 创建canvas上下文
    const query = wx.createSelectorQuery()
    query.select('#splashCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        
        // 设置canvas大小
        const dpr = wx.getWindowInfo().pixelRatio
        canvas.width = this.data.canvasWidth * dpr
        canvas.height = this.data.canvasHeight * dpr
        ctx.scale(dpr, dpr)
        
        this.canvas = canvas
        this.ctx = ctx
        
        // 初始化动画帧
        this.frame = 0
        this.maxFrames = 45 // 1.5秒 * 30帧/秒
        
        // 开始动画
        this.startAnimation()
      })
  },

  startAnimation() {
    // 开始动画循环
    this.animate()
  },

  animate() {
    if (!this.ctx || this.frame >= this.maxFrames || this.data.animationComplete) {
      this.navigateToChat()
      return
    }

    // 清空画布
    this.ctx.clearRect(0, 0, this.data.canvasWidth, this.data.canvasHeight)

    // 绘制背景
    this.ctx.fillStyle = '#1a1a2e'
    this.ctx.fillRect(0, 0, this.data.canvasWidth, this.data.canvasHeight)

    // 计算动画进度
    const progress = this.frame / this.maxFrames
    
    // 绘制猫咪动画
    this.drawCat(progress)
    
    // 绘制标题
    this.drawTitle(progress)
    
    // 绘制进度条
    this.drawProgressBar(progress)

    // 更新帧计数
    this.frame++

    // 请求下一帧
    this.animationTimer = setTimeout(() => {
      this.animate()
    }, 1000 / 30) // 30fps
  },

  drawCat(progress) {
    if (!this.ctx) return
    
    // 猫咪位置计算
    const centerX = this.data.canvasWidth / 2
    const centerY = this.data.canvasHeight / 2 - 50
    const size = 120 // 猫咪大小

    // 缩放动画
    const scale = 0.5 + (progress * 0.5)
    
    // 临时：使用矩形代替图片
    this.ctx.save()
    this.ctx.translate(centerX, centerY)
    this.ctx.scale(scale, scale)
    
    // 绘制像素风格的猫咪占位图形
    this.ctx.fillStyle = '#4a9eff'
    this.ctx.fillRect(-size/2, -size/2, size, size)
    
    // 添加一些像素风格的细节
    this.ctx.fillStyle = '#1a1a2e'
    // 眼睛
    this.ctx.fillRect(-size/4, -size/4, size/6, size/6)
    this.ctx.fillRect(size/8, -size/4, size/6, size/6)
    // 嘴巴
    this.ctx.fillRect(-size/6, size/8, size/3, size/6)
    
    this.ctx.restore()
  },

  drawTitle(progress) {
    if (!this.ctx) return
    
    // 标题渐变动画
    this.ctx.fillStyle = `rgba(255, 255, 255, ${progress})`
    this.ctx.font = '24px sans-serif'
    this.ctx.textAlign = 'center'
    
    const centerX = this.data.canvasWidth / 2
    const titleY = this.data.canvasHeight / 2 + 100
    
    this.ctx.fillText('校猫百晓生', centerX, titleY)
  },

  drawProgressBar(progress) {
    if (!this.ctx) return
    
    const width = this.data.canvasWidth * 0.8
    const height = 4
    const x = (this.data.canvasWidth - width) / 2
    const y = this.data.canvasHeight * 0.8

    // 绘制进度条背景
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    this.ctx.fillRect(x, y, width, height)

    // 绘制进度条
    this.ctx.fillStyle = '#4a9eff'
    this.ctx.fillRect(x, y, width * progress, height)
  },

  navigateToChat() {
    if (this.data.animationComplete) return
    
    this.setData({ animationComplete: true })
    
    // 延迟跳转确保动画完成
    setTimeout(() => {
      wx.redirectTo({
        url: '/pages/chat/index'
      })
    }, 100)
  }
}) 