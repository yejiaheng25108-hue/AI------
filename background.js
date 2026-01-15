// AI对话目录导航 - 后台脚本

// 监听扩展安装事件
chrome.runtime.onInstalled.addListener(() => {
  console.log('AI对话目录导航扩展已安装');
});

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggleSidebar') {
    // 向当前活动标签页发送消息
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleSidebar' });
      }
    });
  }
  return true;
});
