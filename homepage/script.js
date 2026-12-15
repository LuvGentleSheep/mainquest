function toggleSidebar() {
    const sidebar = document.querySelector('nav.sidebar');
    const toggleButton = document.querySelector('.toggle-sidebar');
    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('hidden');
    }
    toggleButton.classList.toggle('active');
}

// 滚动位置管理
const scrollPositions = new Map(); // 存储每个页面的滚动位置（内存中）
let currentSection = null; // 当前页面标识
let isReturningFromSubpage = false; // 标记是否从子页面返回

// 更新底部导航栏的激活状态
function updateBottomNavActive(section) {
    const bottomNavLinks = document.querySelectorAll('.bottom-nav-link');
    bottomNavLinks.forEach(link => {
        if (link.getAttribute('data-section') === section) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

function changeContent(section, isInitialLoad = false) {
    const cacheBuster = Date.now();
    const url = `${section}.html?ts=${cacheBuster}`;
    const content = document.getElementById('content');
    const contentWrapper = document.querySelector('.content-wrapper');
    
    // 如果不是初始加载，保存当前页面的滚动位置
    if (!isInitialLoad && currentSection && contentWrapper) {
        scrollPositions.set(currentSection, contentWrapper.scrollTop);
    }
    
    // 如果不是初始加载，添加淡出动画
    if (!isInitialLoad && content.innerHTML.trim() !== '') {
        content.style.opacity = '0';
        content.style.transform = 'translateX(-30px)';
        content.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    } else if (isInitialLoad && content.innerHTML.trim() === '') {
        // 初始加载时，如果内容为空，设置初始状态
        content.style.opacity = '0';
        content.style.transform = 'translateX(50px)';
        content.style.transition = 'none';
    }
    
    fetch(url, { cache: "no-store" })
        .then(response => {
            if (!response.ok) {
                throw new Error(`加载 ${section}.html 失败（${response.status}）`);
            }
            return response.text();
        })
        .then(data => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(data, 'text/html');
            let newSection = doc.querySelector('section');
            
            // 更新内容的函数
            const updateContent = () => {
                // 先清空内容
                content.innerHTML = '';
                
                if (newSection) {
                    content.appendChild(newSection);
                } else {
                    content.innerHTML = data;
                    newSection = content.querySelector('section');
                }
                
                if (!newSection) {
                    content.innerHTML = `
                        <section class="section-error">
                            <h2>内容加载失败</h2>
                            <p>未在 ${section}.html 中找到 &lt;section&gt; 元素。</p>
                        </section>`;
                    // 重置样式并显示错误内容
                    content.style.opacity = '1';
                    content.style.transform = 'translateX(0)';
                    content.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
                    return;
                }
                
                // 添加滑入动画 - 使用内联样式确保所有浏览器兼容
                if (isInitialLoad) {
                    // 初始加载时：确保初始状态已设置（在函数开始时已设置）
                    // 使用 setTimeout 确保 DOM 已渲染
                    setTimeout(() => {
                        // 强制浏览器重排，确保初始样式已应用
                        void content.offsetHeight;
                        
                        // 触发滑入动画
                        content.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
                        content.style.opacity = '1';
                        content.style.transform = 'translateX(0)';
                        
                        // 动画完成后确保内容保持可见
                        setTimeout(() => {
                            content.style.opacity = '1';
                            content.style.transform = 'translateX(0)';
                        }, 600);
                    }, 50);
                } else {
                    // 切换页面时：使用内联样式实现动画
                    // 先移除可能存在的动画类
                    content.classList.remove('slide-in');
                    
                    // 设置初始状态（确保从右侧滑入）
                    content.style.opacity = '0';
                    content.style.transform = 'translateX(50px)';
                    content.style.transition = 'none';
                    
                    // 使用 setTimeout 确保浏览器已应用初始样式
                    setTimeout(() => {
                        // 强制浏览器重排，确保初始样式已应用
                        void content.offsetHeight;
                        
                        // 触发滑入动画（使用内联样式，不依赖 CSS 类）
                        content.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
                        content.style.opacity = '1';
                        content.style.transform = 'translateX(0)';
                        
                        // 动画完成后确保内容保持可见
                        setTimeout(() => {
                            content.style.opacity = '1';
                            content.style.transform = 'translateX(0)';
                        }, 600);
                    }, 10);
                }
                
                // 初始化内容并触发元素浮现动画
                initContent();
                
                // 更新当前页面标识
                currentSection = section;
                
                // 更新底部导航栏的激活状态
                updateBottomNavActive(section);
                
                // 检查是否从子页面返回（通过 sessionStorage 检测）
                const savedScrollPos = sessionStorage.getItem(`scroll_${section}`);
                if (savedScrollPos !== null && contentWrapper && isReturningFromSubpage) {
                    // 从子页面返回，恢复滚动位置
                    setTimeout(() => {
                        contentWrapper.scrollTop = parseInt(savedScrollPos, 10);
                        // 清除保存的位置和标记，以便下次切换页面时从顶部开始
                        sessionStorage.removeItem(`scroll_${section}`);
                        isReturningFromSubpage = false;
                    }, 300); // 延迟更久，确保内容已完全加载
                } else if (contentWrapper) {
                    // 正常切换页面，重置滚动位置到顶部
                    setTimeout(() => {
                        contentWrapper.scrollTop = 0;
                    }, 100);
                }
            };
            
            // 如果不是初始加载，等待淡出动画完成
            if (!isInitialLoad && content.innerHTML.trim() !== '') {
                setTimeout(updateContent, 300);
            } else {
                updateContent();
            }
        })
        .catch(error => {
            const content = document.getElementById('content');
            content.innerHTML = `
                <section class="section-error">
                    <h2>内容加载失败</h2>
                    <p>${error.message}</p>
                </section>`;
            content.style.opacity = '1';
            content.style.transform = 'translateX(0)';
            content.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            console.error(error);
        });
    
    // 移动端：点击后自动收起菜单
    if (window.innerWidth <= 768) {
        const sidebar = document.querySelector('nav.sidebar');
        const toggleButton = document.querySelector('.toggle-sidebar');
        sidebar.classList.add('hidden');
        toggleButton.classList.remove('active');
    }
}

// 用 iframe 保留子页面自己的相对路径、样式和脚本，不改动生成文件。
function openPagePreview(link, title = '内容预览', description = '') {
    const url = new URL(link, document.baseURI);
    if (url.origin !== window.location.origin) return;

    const dialog = document.getElementById('page-preview');
    const body = document.getElementById('page-preview-body');
    const status = document.getElementById('page-preview-status');
    const heading = document.getElementById('page-preview-title');
    body.querySelector('iframe')?.remove();
    heading.textContent = title?.trim() || '内容预览';
    const intro = document.getElementById('page-preview-intro');
    const introText = document.getElementById('page-preview-intro-text');
    introText.innerHTML = description;
    intro.scrollTop = 0;
    const hasDescription = Boolean(introText.textContent.trim());
    intro.hidden = !hasDescription;
    dialog.classList.toggle('has-intro', hasDescription);
    status.hidden = false;
    body.setAttribute('aria-busy', 'true');

    const frame = document.createElement('iframe');
    frame.title = heading.textContent;
    frame.addEventListener('load', () => {
        status.hidden = true;
        body.setAttribute('aria-busy', 'false');
        try {
            const child = frame.contentDocument;
            if (!child) return;
            if (child.title) {
                heading.textContent = child.title;
                frame.title = child.title;
            }
            child.addEventListener('keydown', event => {
                if (event.key === 'Escape' && !event.defaultPrevented) {
                    // 照片大图等内层浮窗优先处理 Escape。
                    const innerModal = Array.from(child.querySelectorAll('.modal, dialog[open], [role="dialog"]'))
                        .some(element => element.getClientRects().length > 0 &&
                            frame.contentWindow.getComputedStyle(element).visibility !== 'hidden');
                    event.preventDefault();
                    if (!innerModal) dialog.close();
                }
            }, true);
            // 子页面中的站内链接继续在浮窗中浏览；返回主页则直接关闭。
            child.addEventListener('click', event => {
                const anchor = event.target.closest('a[href]');
                if (!anchor || anchor.hasAttribute('download') || event.defaultPrevented) return;
                const destination = new URL(anchor.href);
                if (destination.origin !== location.origin || !destination.pathname.endsWith('.html')) return;
                const homepage = new URL('./homepage_index.html', document.baseURI);
                if (destination.pathname === homepage.pathname || destination.pathname === '/index.html') {
                    event.preventDefault();
                    dialog.close();
                } else if (anchor.target && anchor.target !== '_self') {
                    event.preventDefault();
                    frame.src = destination.href;
                }
            });
        } catch (error) {
            // 外部链接可能跨域，浮窗关闭按钮仍可使用。
        }
    });
    frame.src = url.href;
    body.appendChild(frame);
    if (!dialog.open) dialog.showModal();
    dialog.focus({ preventScroll: true });
}

function initPagePreview() {
    const dialog = document.getElementById('page-preview');
    document.getElementById('page-preview-close').addEventListener('click', () => dialog.close());
    // 在遮罩上按下并松开才关闭，避免从浮窗内部拖动到外侧时误关。
    let pressedOutside = false;
    const isOutside = event => {
        const bounds = dialog.getBoundingClientRect();
        return event.target === dialog || event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom;
    };
    dialog.addEventListener('pointerdown', event => { pressedOutside = isOutside(event); });
    dialog.addEventListener('click', event => {
        if (event.target === dialog && pressedOutside && isOutside(event)) dialog.close();
        pressedOutside = false;
    });
    dialog.addEventListener('close', () => {
        // 只卸载浮窗内容，主页 DOM 和滚动容器保持原状。
        document.querySelector('#page-preview-body iframe')?.remove();
        document.getElementById('page-preview-status').hidden = true;
        document.getElementById('page-preview-body').setAttribute('aria-busy', 'false');
        document.getElementById('page-preview-intro-text').replaceChildren();
    });

    // 捕获现有及后续由维护工具生成的站内页面链接。
    document.getElementById('content').addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0) return;
        const card = event.target.closest('.update-item, .gallery-item, .journal-entry');
        const anchor = event.target.closest('a[href]');
        if (anchor?.hasAttribute('download')) return;
        const link = card?.getAttribute('data-link') || card?.querySelector('.update-image a[href], a[href]')?.href || anchor?.href;
        if (!link) return;
        const url = new URL(link, document.baseURI);
        if (url.origin !== location.origin || !url.pathname.endsWith('.html')) return;
        event.preventDefault();
        event.stopPropagation();
        const description = card?.querySelector('.update-main p, :scope > p')?.innerHTML || '';
        openPagePreview(url.href, card?.querySelector('.update-title')?.textContent || anchor?.textContent, description);
    }, true);
}

function initContent() {
    // 初始化动态内容的事件监听器

    // 更新 update-item 的标题和添加点击事件
    document.querySelectorAll('.update-item').forEach((item, index) => {
        const titleText = item.querySelector('.update-title').textContent;
        const imageTitle = item.querySelector('.image-title');
        
        // 更新 image-title 的文本
        imageTitle.textContent = titleText; 
        
        // 添加逐个浮现动画
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
            item.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        }, 100 + index * 100); // 每个元素延迟 100ms
    });

    // 为画廊项目添加逐个浮现动画
    document.querySelectorAll('.gallery-item').forEach((item, index) => {
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
            item.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        }, 150 + index * 80); // 每个元素延迟 80ms
    });
    
    // 为日志条目添加逐个浮现动画
    document.querySelectorAll('.journal-entry').forEach((item, index) => {
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
            item.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        }, 100 + index * 100); // 每个元素延迟 100ms
    });
    
    // 为关于页面的列表项添加逐个浮现动画
    document.querySelectorAll('#about ul li').forEach((item, index) => {
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateX(0)';
            item.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1), transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        }, 100 + index * 80); // 每个元素延迟 80ms
    });
    
    // 初始化时设置初始状态
    document.querySelectorAll('#about ul li').forEach(item => {
        item.style.opacity = '0';
        item.style.transform = 'translateX(-20px)';
    });
    
    // 重新初始化懒加载
    const lazyElements = document.querySelectorAll('.lazy');
    
    const lazyLoad = function(entries, observer) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                let element = entry.target;
                
                if (element.tagName === 'IMG') {
                    element.onload = () => {
                        element.classList.add('loaded');
                    };
                    element.src = element.dataset.src;
                    if (element.complete) {
                        element.classList.add('loaded');
                    }
                }
                
                observer.unobserve(element);
            }
        });
    }
    
    const observer = new IntersectionObserver(lazyLoad, {
        rootMargin: "0px 0px 200px 0px",
        threshold: 0.1
    });
    
    lazyElements.forEach(element => {
        observer.observe(element);
        console.log('Observing element:', element.dataset.src); // 调试输出
    });
}

document.addEventListener("DOMContentLoaded", function() {
    initRandomBackground();
    initPagePreview();
    
    // 检测是否从子页面返回（使用 pageshow 事件）
    window.addEventListener('pageshow', function(event) {
        // 如果页面从缓存中恢复（比如从子页面返回）
        if (event.persisted) {
            // 设置标记，表示从子页面返回
            isReturningFromSubpage = true;
            // 延迟一下，确保页面已完全加载
            setTimeout(() => {
                const contentWrapper = document.querySelector('.content-wrapper');
                if (contentWrapper && currentSection) {
                    const savedScrollPos = sessionStorage.getItem(`scroll_${currentSection}`);
                    if (savedScrollPos !== null) {
                        contentWrapper.scrollTop = parseInt(savedScrollPos, 10);
                        // 清除保存的位置和标记
                        sessionStorage.removeItem(`scroll_${currentSection}`);
                        isReturningFromSubpage = false;
                    }
                }
            }, 300);
        }
    });
    
    // 也监听 popstate 事件（浏览器后退/前进）
    window.addEventListener('popstate', function(event) {
        // 设置标记，表示从子页面返回
        isReturningFromSubpage = true;
        // 延迟一下，确保页面已完全加载
        setTimeout(() => {
            const contentWrapper = document.querySelector('.content-wrapper');
            if (contentWrapper && currentSection) {
                const savedScrollPos = sessionStorage.getItem(`scroll_${currentSection}`);
                if (savedScrollPos !== null) {
                    contentWrapper.scrollTop = parseInt(savedScrollPos, 10);
                    // 清除保存的位置和标记
                    sessionStorage.removeItem(`scroll_${currentSection}`);
                    isReturningFromSubpage = false;
                }
            }
        }, 300);
    });
    
    // 初始加载内容，传入 isInitialLoad 参数
    changeContent('recent-updates', true);
    
    // 初始化底部导航栏激活状态
    updateBottomNavActive('recent-updates');

    // 懒加载
    const lazyElements = document.querySelectorAll('.lazy');
    
    const lazyLoad = function(entries, observer) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                let element = entry.target;
                
                if (element.tagName === 'IMG') {
                    element.onload = () => {
                        element.classList.add('loaded');
                    };
                    element.src = element.dataset.src;
                    if (element.complete) {
                        element.classList.add('loaded');
                    }
                }
                
                observer.unobserve(element);
            }
        });
    }
    
    const observer = new IntersectionObserver(lazyLoad, {
        rootMargin: "0px 0px 200px 0px",
        threshold: 0.1
    });
    
    lazyElements.forEach(element => {
        observer.observe(element);
        console.log('Observing element:', element.dataset.src); // 调试输出
    });
    
});

async function initRandomBackground() {
    const container = document.getElementById('background-slideshow');
    if (!container) return;

    try {
        const galleryUrl = new URL('./gallery.html', document.baseURI);
        const response = await fetch(galleryUrl, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`加载画廊背景失败（${response.status}）`);
        }

        const gallery = new DOMParser().parseFromString(await response.text(), 'text/html');
        const sources = [...new Set(
            Array.from(gallery.querySelectorAll('.gallery-item .update-image img'))
                .map(image => image.getAttribute('data-src') || image.getAttribute('src'))
                .filter(Boolean)
                .map(source => new URL(source, galleryUrl).href)
        )];

        // 每次打开随机选一张；图片失效时从剩余缩略图中重试。
        while (sources.length > 0) {
            const [source] = sources.splice(Math.floor(Math.random() * sources.length), 1);
            const image = new Image();
            image.alt = '';
            image.draggable = false;
            const loaded = await new Promise(resolve => {
                image.onload = () => resolve(true);
                image.onerror = () => resolve(false);
                image.src = source;
            });
            if (!loaded) continue;

            image.classList.add('active');
            container.replaceChildren(image);
            return;
        }
        throw new Error('画廊中没有可用的背景缩略图');
    } catch (error) {
        console.error('随机背景加载失败：', error);
    }
}
