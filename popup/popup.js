// AI对话目录导航 - Popup脚本

document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('toggleBtn');
    const statusDiv = document.getElementById('status');

    // 检查当前页面是否支持
    checkCurrentPage();

    // 点击切换按钮
    toggleBtn.addEventListener('click', async () => {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab) {
                showStatus('无法获取当前标签页', 'warning');
                return;
            }

            // 检查是否是支持的网站
            const url = tab.url || '';
            if (!isSupportedSite(url)) {
                showStatus('当前页面不支持，请在ChatGPT或Gemini页面使用', 'warning');
                return;
            }

            // 发送消息到content script
            await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
            showStatus('目录已切换！', 'success');

        } catch (error) {
            console.error('Error:', error);
            showStatus('请刷新页面后重试', 'warning');
        }
    });

    function isSupportedSite(url) {
        return url.includes('chat.openai.com') ||
            url.includes('chatgpt.com') ||
            url.includes('gemini.google.com');
    }

    async function checkCurrentPage() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && isSupportedSite(tab.url || '')) {
                showStatus('✓ 当前页面支持目录导航', 'success');
            } else {
                showStatus('请在ChatGPT或Gemini页面使用', 'warning');
            }
        } catch (error) {
            showStatus('请刷新页面后重试', 'warning');
        }
    }

    function showStatus(message, type) {
        statusDiv.textContent = message;
        statusDiv.className = 'status ' + type;
    }
});
