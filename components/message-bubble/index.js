// components/message-bubble/index.js
Component({
  properties: {
    // 消息内容
    content: {
      type: String,
      value: ''
    },
    // 消息类型（user/ai）
    type: {
      type: String,
      value: 'user'
    },
    // 是否显示打字机效果
    typing: {
      type: Boolean,
      value: false
    }
  },

  data: {
    displayContent: '', // 用于打字机效果的显示内容
    typingIndex: 0,    // 当前打字位置
    typingSpeed: 50    // 打字速度（毫秒）
  },

  observers: {
    'content, typing': function(content, typing) {
      if (typing && this.data.type === 'ai') {
        this.setData({ displayContent: '' })
        this.startTyping()
      } else {
        this.setData({ displayContent: content })
      }
    }
  },

  methods: {
    startTyping() {
      this.setData({ typingIndex: 0 })
      this.typeNextChar()
    },

    typeNextChar() {
      const { content, typingIndex, typingSpeed } = this.data
      
      if (typingIndex < content.length) {
        this.setData({
          displayContent: content.slice(0, typingIndex + 1),
          typingIndex: typingIndex + 1
        })
        
        setTimeout(() => {
          this.typeNextChar()
        }, typingSpeed)
      } else {
        // 打字效果完成
        this.triggerEvent('typingComplete')
      }
    }
  }
}) 