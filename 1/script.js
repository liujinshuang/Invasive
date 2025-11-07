// 全局变量
let map;
let charts = {};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeMap();
    
    // 延迟初始化图表，确保Chart.js完全加载
    setTimeout(() => {
        initializeCharts();
    }, 1000);
    
    initializeImageUpload();
    initializeSearch();
    initializeScrollAnimations();
    initializeRegionalCards();
    initializeKnowledgeCards();
    updateLastUpdateTime();
});

// 导航功能
function initializeNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    // 移动端菜单切换
    hamburger.addEventListener('click', function() {
        navMenu.classList.toggle('active');
        hamburger.classList.toggle('active');
    });

    // 导航链接点击
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            scrollToSection(targetId);
            
            // 更新活动状态
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // 关闭移动端菜单
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        });
    });

    // 滚动时更新导航状态
    window.addEventListener('scroll', updateActiveNavLink);
}

// 平滑滚动到指定区域
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        const offsetTop = section.offsetTop - 70; // 考虑固定导航栏高度
        window.scrollTo({
            top: offsetTop,
            behavior: 'smooth'
        });
    }
}

// 更新活动导航链接
function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        const sectionHeight = section.offsetHeight;
        if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
        }
    });
}

// 初始化地图
function initializeMap() {
    // 创建高德地图实例
    map = new AMap.Map('map', {
        zoom: 7,
        center: [108.7881, 23.8298], // 广西中心坐标 [经度, 纬度]
        mapStyle: 'amap://styles/normal', // 地图样式
        viewMode: '2D', // 2D视图
        lang: 'zh_cn' // 中文
    });

    // 添加监测点位标记
    const monitoringPoints = [
        { lng: 108.3665, lat: 22.8170, name: '南宁监测点', type: 'high', address: '南宁市青秀区' },
        { lng: 110.1994, lat: 25.2345, name: '桂林监测点', type: 'medium', address: '桂林市秀峰区' },
        { lng: 109.4281, lat: 24.3140, name: '柳州监测点', type: 'low', address: '柳州市城中区' },
        { lng: 109.1189, lat: 21.4733, name: '北海监测点', type: 'medium', address: '北海市海城区' },
        { lng: 111.2800, lat: 23.4800, name: '梧州监测点', type: 'low', address: '梧州市万秀区' },
        { lng: 108.3544, lat: 21.6174, name: '防城港监测点', type: 'medium', address: '防城港市港口区' },
        { lng: 110.1544, lat: 22.6314, name: '钦州监测点', type: 'low', address: '钦州市钦南区' },
        { lng: 109.6021, lat: 23.1033, name: '贵港监测点', type: 'medium', address: '贵港市港北区' }
    ];

    // 创建信息窗口
    const infoWindow = new AMap.InfoWindow({
        offset: new AMap.Pixel(0, -30)
    });

    monitoringPoints.forEach(point => {
        // 根据风险等级设置标记颜色
        const markerColor = getRiskColor(point.type);
        const markerIcon = new AMap.Icon({
            image: `data:image/svg+xml;base64,${btoa(`
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
                    <circle cx="16" cy="16" r="12" fill="${markerColor}" stroke="white" stroke-width="2"/>
                    <circle cx="16" cy="16" r="6" fill="white"/>
                </svg>
            `)}`,
            size: new AMap.Size(32, 32),
            imageOffset: new AMap.Pixel(0, 0)
        });

        const marker = new AMap.Marker({
            position: [point.lng, point.lat],
            icon: markerIcon,
            title: point.name
        });

        // 添加点击事件
        marker.on('click', function() {
            const content = `
                <div class="amap-popup">
                    <h4 style="margin: 0 0 10px 0; color: #333;">${point.name}</h4>
                    <p style="margin: 5px 0; color: #666;"><strong>地址:</strong> ${point.address}</p>
                    <p style="margin: 5px 0; color: #666;"><strong>风险等级:</strong> <span style="color: ${markerColor};">${getRiskLevelText(point.type)}</span></p>
                    <p style="margin: 5px 0; color: #666;"><strong>状态:</strong> 正常监测中</p>
                    <p style="margin: 5px 0; color: #666;"><strong>最后更新:</strong> ${new Date().toLocaleString('zh-CN')}</p>
                </div>
            `;
            infoWindow.setContent(content);
            infoWindow.open(map, marker.getPosition());
        });

        map.add(marker);
    });

    // 添加地图控件
    map.addControl(new AMap.Scale());
    map.addControl(new AMap.ToolBar());
    map.addControl(new AMap.ControlBar());

    // 添加图例
    addMapLegend();
}

// 添加地图图例
function addMapLegend() {
    const legend = document.createElement('div');
    legend.className = 'map-legend';
    legend.innerHTML = `
        <div class="legend-title">图例</div>
        <div class="legend-item">
            <span class="legend-color high"></span>
            <span>高风险</span>
        </div>
        <div class="legend-item">
            <span class="legend-color medium"></span>
            <span>中风险</span>
        </div>
        <div class="legend-item">
            <span class="legend-color low"></span>
            <span>低风险</span>
        </div>
    `;
    
    const mapContainer = document.getElementById('map');
    mapContainer.appendChild(legend);
}

// 获取风险等级文本
function getRiskLevelText(type) {
    const levels = {
        'high': '高风险',
        'medium': '中风险',
        'low': '低风险'
    };
    return levels[type] || '未知';
}

// 获取风险等级颜色
function getRiskColor(type) {
    const colors = {
        'high': '#DC143C',
        'medium': '#FFA500',
        'low': '#32CD32'
    };
    return colors[type] || '#666';
}

// 初始化图表
function initializeCharts() {
    console.log('开始初始化图表...');
    
    // 检查Chart.js是否加载
    if (typeof Chart === 'undefined') {
        console.error('Chart.js 未加载！');
        showNotification('图表库加载失败，请刷新页面重试', 'error');
        return;
    }
    
    try {
        // 物种分布统计图 - 基于广西实际外来物种情况
        const speciesCtx = document.getElementById('speciesChart');
        if (!speciesCtx) {
            console.error('找不到物种分布图表元素');
            return;
        }
        
        charts.species = new Chart(speciesCtx.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: ['红火蚁', '福寿螺', '水葫芦', '加拿大一枝黄花', '紫茎泽兰', '其他'],
            datasets: [{
                data: [28, 22, 18, 15, 12, 5],
                backgroundColor: [
                    '#DC143C',    // 红火蚁 - 红色
                    '#FF8C00',    // 福寿螺 - 深橙色
                    '#32CD32',    // 水葫芦 - 绿色
                    '#FFD700',    // 加拿大一枝黄花 - 金色
                    '#9370DB',    // 紫茎泽兰 - 紫色
                    '#87CEEB'     // 其他 - 天蓝色
                ],
                borderWidth: 3,
                borderColor: '#fff',
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value}个点位 (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });

        console.log('物种分布图表创建成功');
        
        // 月度监测趋势图 - 基于广西气候和物种活动规律
        const trendCtx = document.getElementById('trendChart');
        if (!trendCtx) {
            console.error('找不到趋势图表元素');
            return;
        }
        
        charts.trend = new Chart(trendCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
            datasets: [
                {
                    label: '发现数量',
                    data: [8, 12, 18, 25, 32, 38, 42, 45, 38, 28, 22, 15],
                    borderColor: '#2E8B57',
                    backgroundColor: 'rgba(46, 139, 87, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#2E8B57',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                },
                {
                    label: '预警事件',
                    data: [2, 3, 5, 8, 12, 15, 18, 16, 10, 6, 4, 3],
                    borderColor: '#FF6B35',
                    backgroundColor: 'rgba(255, 107, 53, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#FF6B35',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y}起`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    title: {
                        display: true,
                        text: '数量'
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    title: {
                        display: true,
                        text: '月份'
                    }
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });

        console.log('趋势图表创建成功');
        
        // 风险等级分布图 - 基于实际风险评估
        const riskCtx = document.getElementById('riskChart');
        if (!riskCtx) {
            console.error('找不到风险等级图表元素');
            return;
        }
        
        charts.risk = new Chart(riskCtx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: ['极高风险', '高风险', '中风险', '低风险'],
            datasets: [{
                label: '物种数量',
                data: [3, 8, 15, 24],
                backgroundColor: [
                    '#8B0000',    // 极高风险 - 深红色
                    '#DC143C',    // 高风险 - 红色
                    '#FFA500',    // 中风险 - 橙色
                    '#32CD32'     // 低风险 - 绿色
                ],
                borderColor: [
                    '#8B0000',
                    '#DC143C',
                    '#FFA500',
                    '#32CD32'
                ],
                borderWidth: 2,
                borderRadius: 5,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed.y / total) * 100).toFixed(1);
                            return `${context.parsed.y}种 (${percentage}%)`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    title: {
                        display: true,
                        text: '物种数量'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '风险等级'
                    }
                }
            }
        }
    });

        console.log('风险等级图表创建成功');
        
        // 地区监测密度图 - 基于广西各地市监测覆盖情况
        const densityCtx = document.getElementById('densityChart');
        if (!densityCtx) {
            console.error('找不到地区密度图表元素');
            return;
        }
        
        charts.density = new Chart(densityCtx.getContext('2d'), {
        type: 'radar',
        data: {
            labels: ['南宁', '桂林', '柳州', '北海', '梧州', '防城港', '钦州', '贵港', '玉林', '百色', '河池', '来宾', '崇左', '贺州'],
            datasets: [
                {
                    label: '监测密度',
                    data: [95, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25],
                    borderColor: '#2E8B57',
                    backgroundColor: 'rgba(46, 139, 87, 0.2)',
                    borderWidth: 3,
                    pointBackgroundColor: '#2E8B57',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: '预警密度',
                    data: [85, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10],
                    borderColor: '#FF6B35',
                    backgroundColor: 'rgba(255, 107, 53, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: '#FF6B35',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.r}%`;
                        }
                    }
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    pointLabels: {
                        font: {
                            size: 10
                        },
                        color: '#333'
                    },
                    ticks: {
                        stepSize: 20,
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });

        console.log('地区密度图表创建成功');
        
        // 添加图表动画效果
        addChartAnimations();
        
        console.log('所有图表初始化完成！');
        showNotification('图表加载成功！', 'success');
        
    } catch (error) {
        console.error('图表初始化失败:', error);
        showNotification('图表初始化失败: ' + error.message, 'error');
    }
}

// 添加图表动画效果
function addChartAnimations() {
    // 为所有图表添加加载动画
    Object.values(charts).forEach(chart => {
        chart.options.animation = {
            duration: 2000,
            easing: 'easeInOutQuart'
        };
        chart.update();
    });
}

// 初始化图片上传功能
function initializeImageUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const imageInput = document.getElementById('imageInput');
    const resultArea = document.getElementById('resultArea');
    const resultImage = document.getElementById('resultImage');
    const speciesName = document.getElementById('speciesName');
    const speciesInfo = document.getElementById('speciesInfo');
    const confidence = document.getElementById('confidence');

    // 点击上传区域
    uploadArea.addEventListener('click', () => {
        imageInput.click();
    });

    // 拖拽上传
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#2E8B57';
        uploadArea.style.background = 'rgba(46, 139, 87, 0.05)';
    });

    uploadArea.addEventListener('dragleave', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#E9ECEF';
        uploadArea.style.background = 'transparent';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#E9ECEF';
        uploadArea.style.background = 'transparent';
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleImageUpload(files[0]);
        }
    });

    // 文件选择
    imageInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleImageUpload(e.target.files[0]);
        }
    });

    // 处理图片上传
    function handleImageUpload(file) {
        if (!file.type.startsWith('image/')) {
            showNotification('请选择有效的图片文件', 'error');
            return;
        }

        // 显示加载状态
        uploadArea.innerHTML = '<div class="loading"></div><p>正在识别中...</p>';

        // 创建文件读取器
        const reader = new FileReader();
        reader.onload = function(e) {
            // 模拟AI识别过程
            setTimeout(() => {
                const result = simulateAIIdentification(file.name);
                
                // 显示结果
                resultImage.src = e.target.result;
                speciesName.textContent = result.name;
                speciesInfo.textContent = result.info;
                confidence.textContent = result.confidence + '%';
                
                uploadArea.style.display = 'none';
                resultArea.style.display = 'block';
                
                showNotification('识别完成！', 'success');
            }, 2000);
        };
        reader.readAsDataURL(file);
    }
}

// 模拟AI识别结果
function simulateAIIdentification(filename) {
    const species = [
        {
            name: '红火蚁',
            info: '原产于南美洲，具有极强的攻击性和繁殖能力，对生态系统和人类健康造成严重威胁。',
            confidence: 95
        },
        {
            name: '福寿螺',
            info: '原产于南美洲，繁殖速度快，对水稻等农作物造成严重危害。',
            confidence: 88
        },
        {
            name: '水葫芦',
            info: '原产于南美洲，生长迅速，会堵塞河道，影响航运和水生生态系统。',
            confidence: 92
        },
        {
            name: '加拿大一枝黄花',
            info: '原产于北美，繁殖能力强，会排挤本地植物，影响生物多样性。',
            confidence: 85
        }
    ];
    
    return species[Math.floor(Math.random() * species.length)];
}

// 搜索数据源
const searchData = {
    species: [
        {
            id: 1,
            name: '红火蚁',
            scientificName: 'Solenopsis invicta',
            type: 'species',
            description: '原产于南美洲，具有极强的攻击性和繁殖能力，对生态系统和人类健康造成严重威胁。',
            riskLevel: '极高风险',
            distribution: '南宁、桂林、柳州等8个地市',
            monitoringPoints: 28,
            tags: ['昆虫类', '极高风险', '南美洲'],
            icon: '🐜'
        },
        {
            id: 2,
            name: '福寿螺',
            scientificName: 'Pomacea canaliculata',
            type: 'species',
            description: '原产于南美洲，繁殖速度快，对水稻等农作物造成严重危害，同时是寄生虫的中间宿主。',
            riskLevel: '高风险',
            distribution: '广西各地水域',
            monitoringPoints: 22,
            tags: ['软体动物', '高风险', '农业害虫'],
            icon: '🐌'
        },
        {
            id: 3,
            name: '水葫芦',
            scientificName: 'Eichhornia crassipes',
            type: 'species',
            description: '原产于南美洲，生长迅速，会堵塞河道，影响航运和水生生态系统。',
            riskLevel: '中风险',
            distribution: '广西各主要河流',
            monitoringPoints: 18,
            tags: ['水生植物', '中风险', '河道堵塞'],
            icon: '🌿'
        },
        {
            id: 4,
            name: '加拿大一枝黄花',
            scientificName: 'Solidago canadensis',
            type: 'species',
            description: '原产于北美，繁殖能力强，会排挤本地植物，影响生物多样性。',
            riskLevel: '中风险',
            distribution: '广西各地',
            monitoringPoints: 15,
            tags: ['草本植物', '中风险', '生物多样性'],
            icon: '🌼'
        },
        {
            id: 5,
            name: '紫茎泽兰',
            scientificName: 'Ageratina adenophora',
            type: 'species',
            description: '原产于墨西哥，适应性强，会抑制其他植物生长，影响生态系统平衡。',
            riskLevel: '低风险',
            distribution: '广西山区',
            monitoringPoints: 12,
            tags: ['草本植物', '低风险', '山区'],
            icon: '🌸'
        }
    ],
    control: [
        {
            id: 6,
            name: '红火蚁化学防控方法',
            type: 'control',
            description: '使用高效低毒的化学药剂进行红火蚁防控，包括饵剂和触杀剂的使用方法。',
            effectiveness: '95%',
            cost: '中等',
            tags: ['化学防控', '红火蚁', '高效'],
            icon: '🧪'
        },
        {
            id: 7,
            name: '福寿螺生物防控技术',
            type: 'control',
            description: '利用天敌和生物制剂控制福寿螺种群，包括鸭子放养和生物农药使用。',
            effectiveness: '80%',
            cost: '低',
            tags: ['生物防控', '福寿螺', '环保'],
            icon: '🦆'
        }
    ],
    research: [
        {
            id: 8,
            name: '广西外来物种入侵风险评估研究',
            type: 'research',
            description: '基于GIS技术对广西外来物种入侵风险进行定量评估，建立预警模型。',
            author: '广西大学',
            publishDate: '2024-01-15',
            tags: ['风险评估', 'GIS', '预警模型'],
            icon: '📊'
        }
    ],
    news: [
        {
            id: 9,
            name: '南宁发现新的红火蚁入侵点',
            type: 'news',
            description: '南宁市青秀区发现新的红火蚁入侵点，相关部门已启动应急防控措施。',
            publishDate: '2024-12-01',
            source: '广西日报',
            tags: ['红火蚁', '南宁', '新发现'],
            icon: '📰'
        }
    ]
};

// 初始化搜索功能
function initializeSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const voiceBtn = document.getElementById('voiceSearchBtn');
    const suggestionsDropdown = document.getElementById('searchSuggestions');
    const knowledgeCards = document.querySelectorAll('.knowledge-card');

    let currentSuggestionIndex = -1;
    let searchTimeout;

    // 搜索按钮点击
    searchBtn.addEventListener('click', () => {
        const query = searchInput.value.trim();
        if (query) {
            performAdvancedSearch(query);
        }
    });

    // 回车键搜索
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = searchInput.value.trim();
            if (query) {
                performAdvancedSearch(query);
            }
            hideSuggestions();
        }
    });

    // 输入时显示建议
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        
        // 清除之前的定时器
        clearTimeout(searchTimeout);
        
        if (query.length >= 2) {
            // 延迟显示建议，避免频繁请求
            searchTimeout = setTimeout(() => {
                showSearchSuggestions(query);
            }, 300);
        } else {
            hideSuggestions();
        }
    });

    // 键盘导航
    searchInput.addEventListener('keydown', (e) => {
        const suggestions = document.querySelectorAll('.suggestion-item');
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            currentSuggestionIndex = Math.min(currentSuggestionIndex + 1, suggestions.length - 1);
            updateSuggestionSelection(suggestions);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            currentSuggestionIndex = Math.max(currentSuggestionIndex - 1, -1);
            updateSuggestionSelection(suggestions);
        } else if (e.key === 'Escape') {
            hideSuggestions();
        }
    });

    // 点击外部隐藏建议
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !suggestionsDropdown.contains(e.target)) {
            hideSuggestions();
        }
    });

    // 语音搜索
    voiceBtn.addEventListener('click', startVoiceSearch);

    // 筛选器变化
    const typeFilter = document.getElementById('resultTypeFilter');
    const sortFilter = document.getElementById('sortFilter');
    
    if (typeFilter) {
        typeFilter.addEventListener('change', () => {
            const query = searchInput.value.trim();
            if (query) {
                performAdvancedSearch(query);
            }
        });
    }
    
    if (sortFilter) {
        sortFilter.addEventListener('change', () => {
            const query = searchInput.value.trim();
            if (query) {
                performAdvancedSearch(query);
            }
        });
    }

    // 显示搜索建议
    function showSearchSuggestions(query) {
        const suggestions = generateSearchSuggestions(query);
        const suggestionList = document.getElementById('suggestionList');
        
        if (suggestions.length === 0) {
            hideSuggestions();
            return;
        }
        
        suggestionList.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item" data-query="${suggestion.query}">
                <div class="suggestion-icon">${suggestion.icon}</div>
                <div class="suggestion-content">
                    <div class="suggestion-title">${suggestion.title}</div>
                    <div class="suggestion-desc">${suggestion.description}</div>
                </div>
                <div class="suggestion-type">${suggestion.typeText}</div>
            </div>
        `).join('');
        
        // 添加点击事件
        suggestionList.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const query = item.dataset.query;
                searchInput.value = query;
                performAdvancedSearch(query);
                hideSuggestions();
            });
        });
        
        suggestionsDropdown.style.display = 'block';
        currentSuggestionIndex = -1;
    }

    // 隐藏搜索建议
    function hideSuggestions() {
        suggestionsDropdown.style.display = 'none';
        currentSuggestionIndex = -1;
    }

    // 更新建议选择
    function updateSuggestionSelection(suggestions) {
        suggestions.forEach((item, index) => {
            item.classList.toggle('selected', index === currentSuggestionIndex);
        });
        
        if (currentSuggestionIndex >= 0 && currentSuggestionIndex < suggestions.length) {
            const selectedItem = suggestions[currentSuggestionIndex];
            const query = selectedItem.dataset.query;
            searchInput.value = query;
        }
    }

    // 生成搜索建议
    function generateSearchSuggestions(query) {
        const suggestions = [];
        const lowerQuery = query.toLowerCase();
        
        // 精确匹配
        const exactMatches = searchData.species.filter(item => 
            item.name.toLowerCase() === lowerQuery
        );
        
        exactMatches.forEach(item => {
            suggestions.push({
                query: item.name,
                title: item.name,
                description: `${item.scientificName} - ${item.riskLevel}`,
                icon: item.icon,
                typeText: '物种信息'
            });
        });
        
        // 模糊匹配
        const fuzzyMatches = searchData.species.filter(item => 
            item.name.toLowerCase().includes(lowerQuery) && 
            !exactMatches.includes(item)
        );
        
        fuzzyMatches.forEach(item => {
            suggestions.push({
                query: item.name,
                title: item.name,
                description: `${item.scientificName} - ${item.riskLevel}`,
                icon: item.icon,
                typeText: '物种信息'
            });
        });
        
        // 防控方法
        const controlMatches = searchData.control.filter(item => 
            item.name.toLowerCase().includes(lowerQuery) ||
            item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        );
        
        controlMatches.forEach(item => {
            suggestions.push({
                query: item.name,
                title: item.name,
                description: `防控效果: ${item.effectiveness} - 成本: ${item.cost}`,
                icon: item.icon,
                typeText: '防控方法'
            });
        });
        
        // 分布信息
        if (lowerQuery.includes('分布') || lowerQuery.includes('地图')) {
            suggestions.push({
                query: `${query}分布图`,
                title: `${query}分布图`,
                description: '查看在广西的分布情况',
                icon: '📍',
                typeText: '分布信息'
            });
        }
        
        return suggestions.slice(0, 8); // 限制建议数量
    }

    // 高级搜索功能
    function performAdvancedSearch(query) {
        // 滚动到知识库部分
        scrollToSection('knowledge');
        
        // 显示搜索结果页面
        showSearchResults(query);
        
        // 隐藏原始知识库网格
        const knowledgeGrid = document.querySelector('.knowledge-grid');
        if (knowledgeGrid) {
            knowledgeGrid.style.display = 'none';
        }
    }

    // 显示搜索结果
    function showSearchResults(query) {
        const searchResults = document.getElementById('searchResults');
        const searchResultsTitle = document.getElementById('searchResultsTitle');
        const searchResultsCount = document.getElementById('searchResultsCount');
        const searchResultsList = document.getElementById('searchResultsList');
        const quickOverview = document.getElementById('quickOverview');
        
        // 更新标题
        searchResultsTitle.textContent = `"${query}" - 搜索结果`;
        
        // 执行搜索
        const results = performSearch(query);
        
        // 更新结果数量
        const totalResults = results.reduce((sum, category) => sum + category.results.length, 0);
        searchResultsCount.textContent = `找到约 ${totalResults} 条结果`;
        
        // 显示快速概览
        showQuickOverview(results, query);
        
        // 显示搜索结果
        showSearchResultsList(results, query);
        
        // 显示搜索结果页面
        searchResults.style.display = 'block';
    }

    // 执行搜索
    function performSearch(query) {
        const lowerQuery = query.toLowerCase();
        const results = {
            species: { results: [], count: 0 },
            control: { results: [], count: 0 },
            research: { results: [], count: 0 },
            news: { results: [], count: 0 }
        };
        
        // 搜索物种信息
        searchData.species.forEach(item => {
            if (item.name.toLowerCase().includes(lowerQuery) ||
                item.scientificName.toLowerCase().includes(lowerQuery) ||
                item.description.toLowerCase().includes(lowerQuery) ||
                item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
                results.species.results.push(item);
                results.species.count++;
            }
        });
        
        // 搜索防控方法
        searchData.control.forEach(item => {
            if (item.name.toLowerCase().includes(lowerQuery) ||
                item.description.toLowerCase().includes(lowerQuery) ||
                item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
                results.control.results.push(item);
                results.control.count++;
            }
        });
        
        // 搜索研究文献
        searchData.research.forEach(item => {
            if (item.name.toLowerCase().includes(lowerQuery) ||
                item.description.toLowerCase().includes(lowerQuery) ||
                item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
                results.research.results.push(item);
                results.research.count++;
            }
        });
        
        // 搜索新闻资讯
        searchData.news.forEach(item => {
            if (item.name.toLowerCase().includes(lowerQuery) ||
                item.description.toLowerCase().includes(lowerQuery) ||
                item.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
                results.news.results.push(item);
                results.news.count++;
            }
        });
        
        return results;
    }
    
    // 显示快速概览
    function showQuickOverview(results, query) {
        const quickOverview = document.getElementById('quickOverview');
        const totalResults = results.species.count + results.control.count + results.research.count + results.news.count;
        
        if (totalResults === 0) {
            quickOverview.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-title">未找到相关结果</div>
                    <div class="no-results-desc">请尝试其他关键词或查看热门搜索</div>
                    <div class="no-results-suggestions">
                        <button class="hot-tag" onclick="quickSearch('红火蚁')">红火蚁</button>
                        <button class="hot-tag" onclick="quickSearch('福寿螺')">福寿螺</button>
                        <button class="hot-tag" onclick="quickSearch('水葫芦')">水葫芦</button>
                    </div>
                </div>
            `;
            return;
        }
        
        quickOverview.innerHTML = `
            <div class="overview-item">
                <div class="overview-icon">🐜</div>
                <div class="overview-title">物种信息</div>
                <div class="overview-value">${results.species.count}</div>
            </div>
            <div class="overview-item">
                <div class="overview-icon">🛡️</div>
                <div class="overview-title">防控方法</div>
                <div class="overview-value">${results.control.count}</div>
            </div>
            <div class="overview-item">
                <div class="overview-icon">📊</div>
                <div class="overview-title">研究文献</div>
                <div class="overview-value">${results.research.count}</div>
            </div>
            <div class="overview-item">
                <div class="overview-icon">📰</div>
                <div class="overview-title">新闻资讯</div>
                <div class="overview-value">${results.news.count}</div>
            </div>
        `;
    }

    // 显示搜索结果列表
    function showSearchResultsList(results, query) {
        const searchResultsList = document.getElementById('searchResultsList');
        const typeFilter = document.getElementById('resultTypeFilter');
        const sortFilter = document.getElementById('sortFilter');
        
        const selectedType = typeFilter ? typeFilter.value : 'all';
        const selectedSort = sortFilter ? sortFilter.value : 'relevance';
        
        let allResults = [];
        
        // 根据类型筛选结果
        if (selectedType === 'all') {
            allResults = [
                ...results.species.results.map(item => ({...item, category: 'species'})),
                ...results.control.results.map(item => ({...item, category: 'control'})),
                ...results.research.results.map(item => ({...item, category: 'research'})),
                ...results.news.results.map(item => ({...item, category: 'news'}))
            ];
        } else {
            allResults = results[selectedType].results.map(item => ({...item, category: selectedType}));
        }
        
        // 排序结果
        allResults = sortResults(allResults, selectedSort, query);
        
        // 渲染结果
        if (allResults.length === 0) {
            searchResultsList.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-title">未找到相关结果</div>
                    <div class="no-results-desc">请尝试其他关键词或调整筛选条件</div>
                </div>
            `;
            return;
        }
        
        searchResultsList.innerHTML = allResults.map(item => createResultItem(item, query)).join('');
    }

    // 排序结果
    function sortResults(results, sortType, query) {
        switch (sortType) {
            case 'relevance':
                return results.sort((a, b) => {
                    const aScore = calculateRelevanceScore(a, query);
                    const bScore = calculateRelevanceScore(b, query);
                    return bScore - aScore;
                });
            case 'time':
                return results.sort((a, b) => {
                    const aTime = new Date(a.publishDate || '2024-01-01');
                    const bTime = new Date(b.publishDate || '2024-01-01');
                    return bTime - aTime;
                });
            case 'popularity':
                return results.sort((a, b) => {
                    const aPopularity = a.monitoringPoints || 0;
                    const bPopularity = b.monitoringPoints || 0;
                    return bPopularity - aPopularity;
                });
            default:
                return results;
        }
    }

    // 计算相关性分数
    function calculateRelevanceScore(item, query) {
        const lowerQuery = query.toLowerCase();
        let score = 0;
        
        // 标题匹配得分最高
        if (item.name.toLowerCase().includes(lowerQuery)) {
            score += 10;
        }
        
        // 学名匹配
        if (item.scientificName && item.scientificName.toLowerCase().includes(lowerQuery)) {
            score += 8;
        }
        
        // 描述匹配
        if (item.description.toLowerCase().includes(lowerQuery)) {
            score += 5;
        }
        
        // 标签匹配
        if (item.tags) {
            item.tags.forEach(tag => {
                if (tag.toLowerCase().includes(lowerQuery)) {
                    score += 3;
                }
            });
        }
        
        return score;
    }

    // 创建结果项
    function createResultItem(item, query) {
        const typeIcons = {
            species: '🐜',
            control: '🛡️',
            research: '📊',
            news: '📰'
        };
        
        const typeNames = {
            species: '物种信息',
            control: '防控方法',
            research: '研究文献',
            news: '新闻资讯'
        };
        
        const highlightedTitle = highlightText(item.name, query);
        const highlightedDesc = highlightText(item.description, query);
        
        let metaInfo = '';
        if (item.category === 'species') {
            metaInfo = `
                <div class="result-meta">
                    <span>${item.riskLevel}</span>
                    <span>${item.distribution}</span>
                    <span>监测点: ${item.monitoringPoints}个</span>
                </div>
            `;
        } else if (item.category === 'control') {
            metaInfo = `
                <div class="result-meta">
                    <span>效果: ${item.effectiveness}</span>
                    <span>成本: ${item.cost}</span>
                </div>
            `;
        } else if (item.category === 'research') {
            metaInfo = `
                <div class="result-meta">
                    <span>${item.author}</span>
                    <span>${item.publishDate}</span>
                </div>
            `;
        } else if (item.category === 'news') {
            metaInfo = `
                <div class="result-meta">
                    <span>${item.source}</span>
                    <span>${item.publishDate}</span>
                </div>
            `;
        }
        
        return `
            <div class="result-item" onclick="showItemDetail(${item.id}, '${item.category}')">
                <div class="result-header">
                    <div class="result-icon ${item.category}">
                        ${typeIcons[item.category]}
                    </div>
                    <div class="result-content">
                        <div class="result-title">${highlightedTitle}</div>
                        <div class="result-description">${highlightedDesc}</div>
                        ${metaInfo}
                        <div class="result-tags">
                            ${item.tags ? item.tags.map(tag => `<span class="result-tag">${tag}</span>`).join('') : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // 高亮文本函数
    function highlightText(text, query) {
        if (!query) return text;
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark class="search-match">$1</mark>');
    }

    // 语音搜索
    function startVoiceSearch() {
        const voiceBtn = document.getElementById('voiceSearchBtn');
        
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            showNotification('您的浏览器不支持语音搜索', 'warning');
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.lang = 'zh-CN';
        recognition.continuous = false;
        recognition.interimResults = false;
        
        voiceBtn.classList.add('recording');
        showNotification('正在录音，请说话...', 'info');
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            document.getElementById('searchInput').value = transcript;
            performAdvancedSearch(transcript);
            voiceBtn.classList.remove('recording');
        };
        
        recognition.onerror = function(event) {
            showNotification('语音识别失败，请重试', 'error');
            voiceBtn.classList.remove('recording');
        };
        
        recognition.onend = function() {
            voiceBtn.classList.remove('recording');
        };
        
        recognition.start();
    }

    // 显示项目详情
    function showItemDetail(id, category) {
        // 这里可以实现详情页面或弹窗
        showNotification(`查看详情: ${id} (${category})`, 'info');
    }
    
    // 恢复原始文本
    function restoreOriginalText(card) {
        const title = card.querySelector('h3');
        const content = card.querySelector('p');
        const tags = Array.from(card.querySelectorAll('.tag'));
        
        // 恢复标题
        if (title.dataset.originalText) {
            title.textContent = title.dataset.originalText;
        }
        
        // 恢复内容
        if (content.dataset.originalText) {
            content.textContent = content.dataset.originalText;
        }
        
        // 恢复标签
        tags.forEach(tag => {
            if (tag.dataset.originalText) {
                tag.textContent = tag.dataset.originalText;
            }
        });
    }
    
    // 显示清除按钮
    function showClearButton() {
        let clearBtn = document.getElementById('clearSearchBtn');
        if (!clearBtn) {
            clearBtn = document.createElement('button');
            clearBtn.id = 'clearSearchBtn';
            clearBtn.innerHTML = '<i class="fas fa-times"></i>';
            clearBtn.className = 'clear-search-btn';
            clearBtn.onclick = clearSearch;
            searchInput.parentNode.appendChild(clearBtn);
        }
        clearBtn.style.display = 'block';
    }
    
    // 清除搜索
    function clearSearch() {
        searchInput.value = '';
        knowledgeCards.forEach(card => {
            card.style.display = 'block';
            card.classList.remove('search-highlight');
            restoreOriginalText(card);
        });
        
        const clearBtn = document.getElementById('clearSearchBtn');
        if (clearBtn) {
            clearBtn.style.display = 'none';
        }
        
        showNotification('搜索已清除', 'info');
    }
    
    // 保存原始文本
    knowledgeCards.forEach(card => {
        const title = card.querySelector('h3');
        const content = card.querySelector('p');
        const tags = Array.from(card.querySelectorAll('.tag'));
        
        title.dataset.originalText = title.textContent;
        content.dataset.originalText = content.textContent;
        tags.forEach(tag => {
            tag.dataset.originalText = tag.textContent;
        });
    });
}

// 快速搜索功能
function quickSearch(keyword) {
    const searchInput = document.getElementById('searchInput');
    searchInput.value = keyword;
    performAdvancedSearch(keyword);
}

// 全局搜索函数，供其他页面调用
window.performSearch = function() {
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (!searchTerm) {
        return;
    }

    // 滚动到知识库部分
    scrollToSection('knowledge');
    
    // 延迟执行搜索，确保页面滚动完成
    setTimeout(() => {
        const knowledgeCards = document.querySelectorAll('.knowledge-card');
        let visibleCount = 0;
        
        knowledgeCards.forEach(card => {
            const title = card.querySelector('h3');
            const content = card.querySelector('p');
            const tags = Array.from(card.querySelectorAll('.tag'));
            
            const titleText = title.textContent.toLowerCase();
            const contentText = content.textContent.toLowerCase();
            const tagTexts = tags.map(tag => tag.textContent.toLowerCase());
            
            const titleMatches = titleText.includes(searchTerm);
            const contentMatches = contentText.includes(searchTerm);
            const tagMatches = tagTexts.some(tag => tag.includes(searchTerm));
            
            const hasMatch = titleMatches || contentMatches || tagMatches;
            
            if (hasMatch) {
                card.style.display = 'block';
                card.classList.add('search-highlight');
                visibleCount++;
                
                // 高亮匹配的文本
                highlightText(title, searchTerm);
                highlightText(content, searchTerm);
                tags.forEach(tag => {
                    if (tag.textContent.toLowerCase().includes(searchTerm)) {
                        highlightText(tag, searchTerm);
                    }
                });
            } else {
                card.style.display = 'none';
                card.classList.remove('search-highlight');
            }
        });

        // 显示搜索结果提示
        if (visibleCount === 0) {
            showNotification('未找到相关结果，请尝试其他关键词', 'warning');
        } else {
            showNotification(`找到 ${visibleCount} 个相关结果`, 'success');
        }
    }, 500);
};

// 初始化滚动动画
function initializeScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    // 为需要动画的元素添加观察
    const animatedElements = document.querySelectorAll('.monitoring-card, .chart-card, .warning-card, .knowledge-card, .report-card');
    animatedElements.forEach(el => {
        el.classList.add('fade-in');
        observer.observe(el);
    });
}

// 更新最后更新时间
function updateLastUpdateTime() {
    const lastUpdateElement = document.getElementById('lastUpdate');
    const dataLastUpdateElement = document.getElementById('dataLastUpdate');
    
    const now = new Date();
    const timeString = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    if (lastUpdateElement) {
        lastUpdateElement.textContent = timeString;
    }
    
    if (dataLastUpdateElement) {
        dataLastUpdateElement.textContent = timeString;
    }
}

// 显示通知
function showNotification(message, type = 'info') {
    // 移除现有通知
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // 创建新通知
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
    `;

    document.body.appendChild(notification);

    // 显示动画
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    // 自动隐藏
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// 获取通知图标
function getNotificationIcon(type) {
    const icons = {
        'success': 'fa-check-circle',
        'error': 'fa-exclamation-circle',
        'warning': 'fa-exclamation-triangle',
        'info': 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

// 数据刷新功能
function refreshData() {
    showNotification('正在刷新数据...', 'info');
    
    // 模拟数据刷新
    setTimeout(() => {
        // 更新物种分布数据
        if (charts.species) {
            const newSpeciesData = [28, 22, 18, 15, 12, 5].map(value => 
                value + Math.floor(Math.random() * 5) - 2
            );
            charts.species.data.datasets[0].data = newSpeciesData;
            charts.species.update('none');
        }
        
        // 更新趋势数据
        if (charts.trend) {
            const newTrendData = [8, 12, 18, 25, 32, 38, 42, 45, 38, 28, 22, 15].map(value => 
                value + Math.floor(Math.random() * 8) - 4
            );
            const newWarningData = [2, 3, 5, 8, 12, 15, 18, 16, 10, 6, 4, 3].map(value => 
                value + Math.floor(Math.random() * 3) - 1
            );
            charts.trend.data.datasets[0].data = newTrendData;
            charts.trend.data.datasets[1].data = newWarningData;
            charts.trend.update('none');
        }
        
        // 更新风险等级数据
        if (charts.risk) {
            const newRiskData = [3, 8, 15, 24].map(value => 
                value + Math.floor(Math.random() * 3) - 1
            );
            charts.risk.data.datasets[0].data = newRiskData;
            charts.risk.update('none');
        }
        
        // 更新地区监测密度数据
        if (charts.density) {
            const newDensityData = [95, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25].map(value => 
                Math.max(0, Math.min(100, value + Math.floor(Math.random() * 10) - 5))
            );
            const newWarningDensityData = [85, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10].map(value => 
                Math.max(0, Math.min(100, value + Math.floor(Math.random() * 8) - 4))
            );
            charts.density.data.datasets[0].data = newDensityData;
            charts.density.data.datasets[1].data = newWarningDensityData;
            charts.density.update('none');
        }
        
        updateLastUpdateTime();
        showNotification('数据刷新完成', 'success');
    }, 2000);
}

// 导出报告功能
function exportReport(type) {
    showNotification('正在生成报告...', 'info');
    
    setTimeout(() => {
        // 模拟报告生成
        const reportData = {
            type: type,
            timestamp: new Date().toISOString(),
            data: '报告内容...'
        };
        
        // 创建下载链接
        const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${type}_报告_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('报告导出成功', 'success');
    }, 1500);
}

// 导出图表数据功能
function exportChartData() {
    showNotification('正在导出数据...', 'info');
    
    setTimeout(() => {
        const chartData = {
            timestamp: new Date().toISOString(),
            speciesDistribution: {
                labels: ['红火蚁', '福寿螺', '水葫芦', '加拿大一枝黄花', '紫茎泽兰', '其他'],
                data: [28, 22, 18, 15, 12, 5]
            },
            monthlyTrend: {
                labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
                discoveryData: [8, 12, 18, 25, 32, 38, 42, 45, 38, 28, 22, 15],
                warningData: [2, 3, 5, 8, 12, 15, 18, 16, 10, 6, 4, 3]
            },
            riskDistribution: {
                labels: ['极高风险', '高风险', '中风险', '低风险'],
                data: [3, 8, 15, 24]
            },
            regionalDensity: {
                labels: ['南宁', '桂林', '柳州', '北海', '梧州', '防城港', '钦州', '贵港', '玉林', '百色', '河池', '来宾', '崇左', '贺州'],
                monitoringData: [95, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25],
                warningData: [85, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10]
            }
        };
        
        // 创建下载链接
        const blob = new Blob([JSON.stringify(chartData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `广西外来物种监测数据_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('数据导出成功', 'success');
    }, 1500);
}

// 更新趋势图表
function updateTrendChart() {
    const periodSelect = document.getElementById('trendPeriod');
    const selectedPeriod = periodSelect.value;
    
    if (!charts.trend) return;
    
    let newLabels, newDiscoveryData, newWarningData;
    
    switch (selectedPeriod) {
        case 'quarter':
            newLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
            newDiscoveryData = [38, 95, 125, 85]; // 季度汇总
            newWarningData = [10, 35, 44, 23]; // 季度预警汇总
            break;
        case 'month':
            newLabels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
            newDiscoveryData = [8, 12, 18, 25, 32, 38, 42, 45, 38, 28, 22, 15];
            newWarningData = [2, 3, 5, 8, 12, 15, 18, 16, 10, 6, 4, 3];
            break;
        case 'year':
        default:
            newLabels = ['2020', '2021', '2022', '2023', '2024'];
            newDiscoveryData = [120, 180, 250, 320, 380]; // 年度汇总
            newWarningData = [45, 65, 85, 110, 140]; // 年度预警汇总
            break;
    }
    
    charts.trend.data.labels = newLabels;
    charts.trend.data.datasets[0].data = newDiscoveryData;
    charts.trend.data.datasets[1].data = newWarningData;
    charts.trend.update();
    
    showNotification(`已切换到${getPeriodText(selectedPeriod)}视图`, 'info');
}

// 获取时间段文本
function getPeriodText(period) {
    const texts = {
        'year': '年度',
        'quarter': '季度',
        'month': '月度'
    };
    return texts[period] || '月度';
}

// 实时数据更新
function startRealTimeUpdates() {
    setInterval(() => {
        // 模拟实时数据更新 - 轻微波动
        if (charts.species) {
            const newData = charts.species.data.datasets[0].data.map(value => 
                Math.max(0, value + Math.floor(Math.random() * 3) - 1)
            );
            charts.species.data.datasets[0].data = newData;
            charts.species.update('none');
        }
        
        // 更新趋势图的当前月份数据
        if (charts.trend) {
            const currentMonth = new Date().getMonth();
            const currentTrendValue = charts.trend.data.datasets[0].data[currentMonth];
            const currentWarningValue = charts.trend.data.datasets[1].data[currentMonth];
            
            charts.trend.data.datasets[0].data[currentMonth] = Math.max(0, 
                currentTrendValue + Math.floor(Math.random() * 3) - 1
            );
            charts.trend.data.datasets[1].data[currentMonth] = Math.max(0, 
                currentWarningValue + Math.floor(Math.random() * 2) - 1
            );
            charts.trend.update('none');
        }
        
        // 更新风险等级数据
        if (charts.risk) {
            const newRiskData = charts.risk.data.datasets[0].data.map(value => 
                Math.max(0, value + Math.floor(Math.random() * 2) - 1)
            );
            charts.risk.data.datasets[0].data = newRiskData;
            charts.risk.update('none');
        }
        
        // 更新地区监测密度数据
        if (charts.density) {
            const newDensityData = charts.density.data.datasets[0].data.map(value => 
                Math.max(0, Math.min(100, value + Math.floor(Math.random() * 4) - 2))
            );
            const newWarningDensityData = charts.density.data.datasets[1].data.map(value => 
                Math.max(0, Math.min(100, value + Math.floor(Math.random() * 3) - 1))
            );
            charts.density.data.datasets[0].data = newDensityData;
            charts.density.data.datasets[1].data = newWarningDensityData;
            charts.density.update('none');
        }
    }, 15000); // 每15秒更新一次
}

// 启动实时更新
startRealTimeUpdates();

// 添加一些实用工具函数
const utils = {
    // 格式化数字
    formatNumber: (num) => {
        return num.toLocaleString('zh-CN');
    },
    
    // 格式化日期
    formatDate: (date) => {
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },
    
    // 获取风险等级颜色
    getRiskColor: (level) => {
        const colors = {
            'high': '#DC143C',
            'medium': '#FFA500',
            'low': '#32CD32'
        };
        return colors[level] || '#666';
    },
    
    // 防抖函数
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
};

// 添加键盘快捷键支持
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K 打开搜索
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // ESC 关闭通知
    if (e.key === 'Escape') {
        const notification = document.querySelector('.notification');
        if (notification) {
            notification.remove();
        }
    }
});

// 添加页面可见性检测
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        console.log('页面隐藏，暂停实时更新');
    } else {
        console.log('页面显示，恢复实时更新');
        updateLastUpdateTime();
    }
});

// 错误处理
window.addEventListener('error', (e) => {
    console.error('页面错误:', e.error);
    showNotification('页面出现错误，请刷新重试', 'error');
});

// 网络状态检测
window.addEventListener('online', () => {
    showNotification('网络连接已恢复', 'success');
});

window.addEventListener('offline', () => {
    showNotification('网络连接已断开', 'warning');
});

// 区域卡片交互功能
function initializeRegionalCards() {
    const regionalCards = document.querySelectorAll('.regional-card');
    
    regionalCards.forEach(card => {
        card.addEventListener('click', function() {
            const city = this.getAttribute('data-city');
            showCityDetails(city);
        });
        
        // 添加键盘支持
        card.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const city = this.getAttribute('data-city');
                showCityDetails(city);
            }
        });
        
        // 设置tabindex使其可聚焦
        card.setAttribute('tabindex', '0');
    });
}

// 显示城市详细信息
function showCityDetails(city) {
    const cityData = getCityData(city);
    
    // 创建模态框
    const modal = document.createElement('div');
    modal.className = 'city-modal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeCityModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h2><i class="fas fa-map-marker-alt"></i> ${city} 详细信息</h2>
                <button class="modal-close" onclick="closeCityModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="city-overview">
                    <div class="overview-stats">
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-bug"></i>
                            </div>
                            <div class="stat-info">
                                <div class="stat-number">${cityData.highRiskSpecies}</div>
                                <div class="stat-label">高风险物种</div>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-map-pin"></i>
                            </div>
                            <div class="stat-info">
                                <div class="stat-number">${cityData.monitoringPoints}</div>
                                <div class="stat-label">监测点位</div>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-exclamation-triangle"></i>
                            </div>
                            <div class="stat-info">
                                <div class="stat-number">${cityData.warningEvents}</div>
                                <div class="stat-label">预警事件</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="city-species">
                    <h3>主要入侵物种</h3>
                    <div class="species-list">
                        ${cityData.species.map(species => `
                            <div class="species-item">
                                <div class="species-icon">
                                    <i class="${species.icon}"></i>
                                </div>
                                <div class="species-info">
                                    <div class="species-name">${species.name}</div>
                                    <div class="species-scientific">${species.scientific}</div>
                                    <div class="species-risk risk-${species.riskLevel}">${species.riskLevel}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="city-description">
                    <h3>区域特点</h3>
                    <p>${cityData.description}</p>
                </div>
                
                <div class="city-actions">
                    <button class="btn btn-primary" onclick="viewCityMap('${city}')">
                        <i class="fas fa-map"></i> 查看地图
                    </button>
                    <button class="btn btn-outline" onclick="viewCityReport('${city}')">
                        <i class="fas fa-file-alt"></i> 查看报告
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // 添加动画
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// 获取城市数据
function getCityData(city) {
    const cityDataMap = {
        '南宁市': {
            highRiskSpecies: 5,
            monitoringPoints: 28,
            warningEvents: 8,
            species: [
                { name: '红火蚁', scientific: 'Solenopsis invicta', riskLevel: '极高风险', icon: 'fas fa-bug' },
                { name: '福寿螺', scientific: 'Pomacea canaliculata', riskLevel: '高风险', icon: 'fas fa-fish' },
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' }
            ],
            description: '作为广西首府，南宁市人口密集，经济活动频繁，是外来物种入侵的高风险区域。红火蚁、福寿螺等高风险物种在此区域快速扩散，已对当地生态系统和居民生活造成严重影响。'
        },
        '桂林市': {
            highRiskSpecies: 4,
            monitoringPoints: 22,
            warningEvents: 5,
            species: [
                { name: '福寿螺', scientific: 'Pomacea canaliculata', riskLevel: '高风险', icon: 'fas fa-fish' },
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' }
            ],
            description: '旅游热点区域，外来物种通过游客携带和货物运输传入风险较高。福寿螺在漓江流域快速繁殖，对水生生态系统造成威胁。'
        },
        '柳州市': {
            highRiskSpecies: 3,
            monitoringPoints: 18,
            warningEvents: 4,
            species: [
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' },
                { name: '加拿大一枝黄花', scientific: 'Solidago canadensis', riskLevel: '中风险', icon: 'fas fa-seedling' }
            ],
            description: '工业重镇，物流运输频繁，外来物种传入风险较高。水葫芦在柳江流域扩散，影响航运和水生生态系统。'
        },
        '北海市': {
            highRiskSpecies: 3,
            monitoringPoints: 15,
            warningEvents: 3,
            species: [
                { name: '福寿螺', scientific: 'Pomacea canaliculata', riskLevel: '高风险', icon: 'fas fa-fish' },
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' }
            ],
            description: '沿海城市，国际贸易港口，外来物种通过海运传入风险较高。福寿螺在沿海湿地快速繁殖，对红树林生态系统造成威胁。'
        },
        '梧州市': {
            highRiskSpecies: 2,
            monitoringPoints: 12,
            warningEvents: 2,
            species: [
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' }
            ],
            description: '西江流域重要城市，水运交通发达，外来物种通过水路传播风险较高。水葫芦在西江流域扩散，影响航运和水生生态系统。'
        },
        '防城港市': {
            highRiskSpecies: 2,
            monitoringPoints: 10,
            warningEvents: 2,
            species: [
                { name: '福寿螺', scientific: 'Pomacea canaliculata', riskLevel: '中风险', icon: 'fas fa-fish' }
            ],
            description: '边境港口城市，国际贸易频繁，外来物种通过海运和陆路传入风险较高。'
        },
        '钦州市': {
            highRiskSpecies: 2,
            monitoringPoints: 8,
            warningEvents: 2,
            species: [
                { name: '水葫芦', scientific: 'Eichhornia crassipes', riskLevel: '中风险', icon: 'fas fa-leaf' }
            ],
            description: '沿海城市，水产养殖业发达，外来物种对水产养殖业造成一定影响。'
        },
        '贵港市': {
            highRiskSpecies: 2,
            monitoringPoints: 8,
            warningEvents: 2,
            species: [
                { name: '加拿大一枝黄花', scientific: 'Solidago canadensis', riskLevel: '中风险', icon: 'fas fa-seedling' }
            ],
            description: '农业大市，外来物种对农业生产造成一定影响，需要加强监测和防控。'
        }
    };
    
    return cityDataMap[city] || cityDataMap['南宁市'];
}

// 关闭城市模态框
function closeCityModal() {
    const modal = document.querySelector('.city-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(modal);
            document.body.style.overflow = '';
        }, 300);
    }
}

// 查看城市地图
function viewCityMap(city) {
    showNotification(`正在加载${city}的地图信息...`, 'info');
    // 这里可以集成地图功能
}

// 查看城市报告
function viewCityReport(city) {
    showNotification(`正在生成${city}的详细报告...`, 'info');
    // 这里可以跳转到报告页面
}

// 知识库卡片交互功能
function initializeKnowledgeCards() {
    const knowledgeCards = document.querySelectorAll('.knowledge-card');
    
    knowledgeCards.forEach(card => {
        card.addEventListener('click', function() {
            const species = this.getAttribute('data-species');
            showSpeciesDetails(species);
        });
        
        // 添加键盘支持
        card.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const species = this.getAttribute('data-species');
                showSpeciesDetails(species);
            }
        });
        
        // 设置tabindex使其可聚焦
        card.setAttribute('tabindex', '0');
    });
}

// 显示物种详细信息
function showSpeciesDetails(species) {
    const speciesData = getSpeciesData(species);
    
    // 创建模态框
    const modal = document.createElement('div');
    modal.className = 'species-modal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeSpeciesModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h2><i class="fas fa-leaf"></i> ${species} 详细信息</h2>
                <button class="modal-close" onclick="closeSpeciesModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="species-overview">
                    <div class="species-image">
                        <i class="${speciesData.icon}"></i>
                    </div>
                    <div class="species-basic-info">
                        <h3>${species}</h3>
                        <p class="scientific-name">${speciesData.scientificName}</p>
                        <div class="species-tags">
                            <span class="tag category">${speciesData.category}</span>
                            <span class="tag risk-level ${speciesData.riskLevel}">${speciesData.riskLevelText}</span>
                        </div>
                    </div>
                </div>
                
                <div class="species-details">
                    <div class="detail-section">
                        <h4><i class="fas fa-globe"></i> 原产地</h4>
                        <p>${speciesData.origin}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-exclamation-triangle"></i> 危害性</h4>
                        <p>${speciesData.harm}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-map-marker-alt"></i> 分布区域</h4>
                        <p>${speciesData.distribution}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-shield-alt"></i> 防控方法</h4>
                        <p>${speciesData.control}</p>
                    </div>
                </div>
                
                <div class="species-actions">
                    <button class="btn btn-primary" onclick="reportSpecies('${species}')">
                        <i class="fas fa-flag"></i> 报告发现
                    </button>
                    <button class="btn btn-outline" onclick="shareSpecies('${species}')">
                        <i class="fas fa-share"></i> 分享信息
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // 添加动画
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// 获取物种数据
function getSpeciesData(species) {
    const speciesDataMap = {
        '红火蚁': {
            icon: 'fas fa-bug',
            scientificName: 'Solenopsis invicta',
            category: '昆虫类',
            riskLevel: 'high',
            riskLevelText: '极高风险',
            origin: '原产于南美洲，特别是巴西和阿根廷地区',
            harm: '具有极强的攻击性和繁殖能力，对生态系统和人类健康造成严重威胁。叮咬会引起疼痛、瘙痒，严重时可能导致过敏反应。',
            distribution: '主要分布在广西南宁、桂林、柳州等城市，以及广东、福建等沿海地区',
            control: '采用化学防治、生物防治和物理防治相结合的方法，包括喷洒杀虫剂、引入天敌、人工清除蚁巢等'
        },
        '福寿螺': {
            icon: 'fas fa-fish',
            scientificName: 'Pomacea canaliculata',
            category: '软体动物',
            riskLevel: 'medium',
            riskLevelText: '高风险',
            origin: '原产于南美洲，特别是阿根廷和巴西',
            harm: '繁殖速度快，对水稻等农作物造成严重危害，同时是寄生虫的中间宿主，可能传播疾病',
            distribution: '广泛分布于广西各水域，特别是稻田、池塘、河流等淡水环境',
            control: '通过人工捕捞、化学杀螺剂、生物防治等方法进行控制，同时加强检疫管理'
        },
        '水葫芦': {
            icon: 'fas fa-seedling',
            scientificName: 'Eichhornia crassipes',
            category: '水生植物',
            riskLevel: 'medium',
            riskLevelText: '中风险',
            origin: '原产于南美洲亚马逊河流域',
            harm: '生长迅速，会堵塞河道，影响航运和水生生态系统，降低水质',
            distribution: '主要分布在广西的河流、湖泊、池塘等水域',
            control: '采用机械清除、化学除草、生物防治等方法，定期清理和监测'
        },
        '加拿大一枝黄花': {
            icon: 'fas fa-flower',
            scientificName: 'Solidago canadensis',
            category: '草本植物',
            riskLevel: 'medium',
            riskLevelText: '中风险',
            origin: '原产于北美洲',
            harm: '繁殖能力强，会排挤本地植物，影响生物多样性，破坏生态平衡',
            distribution: '在广西的荒地、路边、河岸等区域有分布',
            control: '通过人工拔除、化学除草、机械清除等方法进行控制'
        },
        '紫茎泽兰': {
            icon: 'fas fa-leaf',
            scientificName: 'Chromolaena odorata',
            category: '草本植物',
            riskLevel: 'low',
            riskLevelText: '中风险',
            origin: '原产于南美洲',
            harm: '生长迅速，会排挤本地植物，影响生态系统的稳定性',
            distribution: '在广西的山区、荒地等区域有分布',
            control: '采用人工清除、化学除草等方法进行控制'
        },
        '巴西龟': {
            icon: 'fas fa-frog',
            scientificName: 'Trachemys scripta elegans',
            category: '爬行动物',
            riskLevel: 'medium',
            riskLevelText: '中风险',
            origin: '原产于南美洲',
            harm: '适应性强，会与本地龟类竞争资源，影响本地生态系统',
            distribution: '在广西的水域和湿地有分布',
            control: '通过人工捕捉、环境管理等方法进行控制'
        }
    };
    
    return speciesDataMap[species] || speciesDataMap['红火蚁'];
}

// 关闭物种模态框
function closeSpeciesModal() {
    const modal = document.querySelector('.species-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(modal);
            document.body.style.overflow = '';
        }, 300);
    }
}

// 报告物种发现
function reportSpecies(species) {
    showNotification(`正在报告${species}的发现情况...`, 'info');
    // 这里可以集成报告功能
}

// 分享物种信息
function shareSpecies(species) {
    if (navigator.share) {
        navigator.share({
            title: `${species} - 外来物种信息`,
            text: `了解${species}的详细信息，包括危害性和防控方法`,
            url: window.location.href
        });
    } else {
        // 复制到剪贴板
        navigator.clipboard.writeText(`${species} - 外来物种信息: ${window.location.href}`);
        showNotification('链接已复制到剪贴板', 'success');
    }
}

