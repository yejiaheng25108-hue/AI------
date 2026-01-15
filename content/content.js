// AI对话目录导航 - 内容脚本
// 该脚本在ChatGPT和Gemini页面上运行

(function () {
    'use strict';

    // 配置
    const CONFIG = {
        itemsPerPage: 10,
        debounceDelay: 300
    };

    // 平台选择器配置
    const PLATFORM_SELECTORS = {
        chatgpt: {
            name: 'ChatGPT',
            host: ['chat.openai.com', 'chatgpt.com'],
            // ChatGPT用户消息选择器
            userMessage: '[data-message-author-role="user"]',
            messageText: '.whitespace-pre-wrap',
            conversationContainer: 'main'
        },
        gemini: {
            name: 'Gemini',
            host: ['gemini.google.com'],
            // Gemini用户消息选择器
            userMessage: '.query-text, .user-query-text, [data-query-text], .query-content',
            messageText: '',
            conversationContainer: 'main'
        }
    };

    // 状态
    let state = {
        messages: [],
        currentPage: 1,
        totalPages: 1,
        sidebarVisible: false,
        platform: null,
        searchQuery: ''
    };

    // 检测当前平台
    function detectPlatform() {
        const hostname = window.location.hostname;
        for (const [key, config] of Object.entries(PLATFORM_SELECTORS)) {
            if (config.host.some(h => hostname.includes(h))) {
                return { key, ...config };
            }
        }
        return null;
    }

    // 提取用户消息
    function extractMessages() {
        if (!state.platform) return [];

        const messages = [];
        let elements;

        if (state.platform.key === 'chatgpt') {
            elements = document.querySelectorAll(state.platform.userMessage);
            elements.forEach((el, index) => {
                const textEl = el.querySelector(state.platform.messageText) || el;
                const text = textEl.textContent?.trim() || '';
                if (text) {
                    messages.push({
                        index: index + 1,
                        text: text,
                        element: el
                    });
                }
            });
        } else if (state.platform.key === 'gemini') {
            // Gemini可能有多种选择器
            const selectors = state.platform.userMessage.split(',').map(s => s.trim());
            let found = false;

            for (const selector of selectors) {
                elements = document.querySelectorAll(selector);
                if (elements.length > 0) {
                    elements.forEach((el, index) => {
                        const text = el.textContent?.trim() || '';
                        if (text) {
                            messages.push({
                                index: index + 1,
                                text: text,
                                element: el
                            });
                        }
                    });
                    found = true;
                    break;
                }
            }

            // 如果没找到，尝试更通用的选择器
            if (!found) {
                // 尝试查找用户输入相关的元素
                const possibleSelectors = [
                    '[data-content-type="query"]',
                    '.message-content[data-role="user"]',
                    '.user-message',
                    '.human-turn .message-content'
                ];

                for (const selector of possibleSelectors) {
                    elements = document.querySelectorAll(selector);
                    if (elements.length > 0) {
                        elements.forEach((el, index) => {
                            const text = el.textContent?.trim() || '';
                            if (text) {
                                messages.push({
                                    index: index + 1,
                                    text: text,
                                    element: el
                                });
                            }
                        });
                        break;
                    }
                }
            }
        }

        return messages;
    }

    // 创建侧边栏HTML
    function createSidebar() {
        const sidebar = document.createElement('div');
        sidebar.id = 'ai-nav-sidebar';
        sidebar.innerHTML = `
      <div class="ai-nav-header">
        <div class="ai-nav-header-title">
          <span class="ai-nav-header-icon">📚</span>
          <span>我的消息目录</span>
        </div>
        <button class="ai-nav-close-btn" id="ai-nav-close">✕</button>
      </div>
      <div class="ai-nav-search">
        <input type="text" class="ai-nav-search-input" placeholder="🔍 搜索消息..." id="ai-nav-search">
      </div>
      <div class="ai-nav-stats">
        <span>共 <span class="ai-nav-stats-count" id="ai-nav-count">0</span> 条消息</span>
        <button class="ai-nav-refresh-btn" id="ai-nav-refresh">🔄 刷新</button>
      </div>
      <div class="ai-nav-list-container" id="ai-nav-list"></div>
      <div class="ai-nav-pagination">
        <button class="ai-nav-page-btn" id="ai-nav-prev">◀</button>
        <span class="ai-nav-page-info">
          <span class="ai-nav-page-current" id="ai-nav-current-page">1</span>
          / <span id="ai-nav-total-pages">1</span>
        </span>
        <button class="ai-nav-page-btn" id="ai-nav-next">▶</button>
      </div>
    `;
        document.body.appendChild(sidebar);

        // 创建悬浮按钮
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'ai-nav-toggle-btn';
        toggleBtn.textContent = '📚 目录';
        document.body.appendChild(toggleBtn);

        // 绑定事件
        bindSidebarEvents();
    }

    // 绑定侧边栏事件
    function bindSidebarEvents() {
        // 关闭按钮
        document.getElementById('ai-nav-close').addEventListener('click', () => {
            toggleSidebar(false);
        });

        // 悬浮按钮
        document.getElementById('ai-nav-toggle-btn').addEventListener('click', () => {
            toggleSidebar(true);
        });

        // 刷新按钮
        document.getElementById('ai-nav-refresh').addEventListener('click', () => {
            refreshMessages();
        });

        // 翻页按钮
        document.getElementById('ai-nav-prev').addEventListener('click', () => {
            if (state.currentPage > 1) {
                state.currentPage--;
                renderList();
            }
        });

        document.getElementById('ai-nav-next').addEventListener('click', () => {
            if (state.currentPage < state.totalPages) {
                state.currentPage++;
                renderList();
            }
        });

        // 搜索框
        let searchTimeout;
        document.getElementById('ai-nav-search').addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                state.searchQuery = e.target.value.toLowerCase();
                state.currentPage = 1;
                renderList();
            }, CONFIG.debounceDelay);
        });
    }

    // 切换侧边栏显示状态
    function toggleSidebar(show) {
        const sidebar = document.getElementById('ai-nav-sidebar');
        const toggleBtn = document.getElementById('ai-nav-toggle-btn');

        if (show === undefined) {
            show = !state.sidebarVisible;
        }

        state.sidebarVisible = show;

        if (show) {
            sidebar.classList.add('visible');
            toggleBtn.classList.add('hidden');
            refreshMessages();
        } else {
            sidebar.classList.remove('visible');
            toggleBtn.classList.remove('hidden');
        }
    }

    // 刷新消息列表
    function refreshMessages() {
        state.messages = extractMessages();
        state.currentPage = 1;
        updateStats();
        renderList();
    }

    // 更新统计信息
    function updateStats() {
        const filteredMessages = getFilteredMessages();
        document.getElementById('ai-nav-count').textContent = filteredMessages.length;
        state.totalPages = Math.max(1, Math.ceil(filteredMessages.length / CONFIG.itemsPerPage));
        document.getElementById('ai-nav-total-pages').textContent = state.totalPages;
    }

    // 获取过滤后的消息
    function getFilteredMessages() {
        if (!state.searchQuery) {
            return state.messages;
        }
        return state.messages.filter(msg =>
            msg.text.toLowerCase().includes(state.searchQuery)
        );
    }

    // 渲染消息列表
    function renderList() {
        const listContainer = document.getElementById('ai-nav-list');
        const filteredMessages = getFilteredMessages();

        // 更新分页信息
        state.totalPages = Math.max(1, Math.ceil(filteredMessages.length / CONFIG.itemsPerPage));
        if (state.currentPage > state.totalPages) {
            state.currentPage = state.totalPages;
        }

        document.getElementById('ai-nav-current-page').textContent = state.currentPage;
        document.getElementById('ai-nav-total-pages').textContent = state.totalPages;
        document.getElementById('ai-nav-count').textContent = filteredMessages.length;

        // 更新翻页按钮状态
        document.getElementById('ai-nav-prev').disabled = state.currentPage <= 1;
        document.getElementById('ai-nav-next').disabled = state.currentPage >= state.totalPages;

        // 计算当前页的消息
        const startIndex = (state.currentPage - 1) * CONFIG.itemsPerPage;
        const endIndex = startIndex + CONFIG.itemsPerPage;
        const pageMessages = filteredMessages.slice(startIndex, endIndex);

        // 渲染列表
        if (pageMessages.length === 0) {
            listContainer.innerHTML = `
        <div class="ai-nav-empty">
          <div class="ai-nav-empty-icon">💬</div>
          <div class="ai-nav-empty-text">
            ${state.searchQuery ? '没有找到匹配的消息' : '暂无消息记录<br>开始对话后将自动显示'}
          </div>
        </div>
      `;
            return;
        }

        listContainer.innerHTML = pageMessages.map(msg => `
      <div class="ai-nav-item" data-index="${msg.index}">
        <span class="ai-nav-item-index">#${msg.index}</span>
        <div class="ai-nav-item-text">${escapeHtml(truncateText(msg.text, 150))}</div>
      </div>
    `).join('');

        // 绑定点击事件
        listContainer.querySelectorAll('.ai-nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                scrollToMessage(index);
            });
        });
    }

    // 滚动到指定消息
    function scrollToMessage(index) {
        const message = state.messages.find(m => m.index === index);
        if (message && message.element) {
            message.element.scrollIntoView({ behavior: 'smooth', block: 'center' });

            // 添加高亮效果
            message.element.classList.add('ai-nav-highlight');
            setTimeout(() => {
                message.element.classList.remove('ai-nav-highlight');
            }, 2000);
        }
    }

    // 辅助函数：截断文本
    function truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    // 辅助函数：转义HTML
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 设置DOM变化监听
    function setupObserver() {
        const observer = new MutationObserver((mutations) => {
            // 如果侧边栏可见，检测是否有新消息
            if (state.sidebarVisible) {
                let shouldRefresh = false;
                for (const mutation of mutations) {
                    if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
                        shouldRefresh = true;
                        break;
                    }
                }
                if (shouldRefresh) {
                    // 延迟刷新，避免频繁更新
                    clearTimeout(state.refreshTimeout);
                    state.refreshTimeout = setTimeout(refreshMessages, 500);
                }
            }
        });

        // 观察整个document body的变化
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // 监听来自popup的消息
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'toggleSidebar') {
            toggleSidebar();
            sendResponse({ success: true });
        }
        return true;
    });

    // 初始化
    function init() {
        state.platform = detectPlatform();

        if (!state.platform) {
            console.log('AI对话目录导航: 当前页面不支持');
            return;
        }

        console.log(`AI对话目录导航: 检测到 ${state.platform.name} 平台`);

        // 等待页面加载完成
        setTimeout(() => {
            createSidebar();
            setupObserver();
            console.log('AI对话目录导航: 初始化完成');
        }, 1000);
    }

    // 页面加载后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
