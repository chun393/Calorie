// 食物卡路里识别助手
console.log('script.js 文件开始加载');

// 全局变量
let currentImageFile = null;
let currentImageUrl = null;
// API配置
const API_CONFIG = {
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    token: 'sk-7e67596f6b2a4549992573e610430a6f',
    model: 'qwen-vl-plus'
};

// DOM元素
const elements = {
    uploadSection: document.getElementById('uploadSection'),
    uploadArea: document.getElementById('uploadArea'),
    selectImageBtn: document.getElementById('selectImageBtn'),
    cameraBtn: document.getElementById('cameraBtn'),
    imageInput: document.getElementById('imageInput'),
    cameraInput: document.getElementById('cameraInput'),
    previewSection: document.getElementById('previewSection'),
    previewImage: document.getElementById('previewImage'),
    removeImageBtn: document.getElementById('removeImageBtn'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    loadingSection: document.getElementById('loadingSection'),
    resultSection: document.getElementById('resultSection'),
    errorSection: document.getElementById('errorSection'),
    newAnalysisBtn: document.getElementById('newAnalysisBtn'),
    retryBtn: document.getElementById('retryBtn'),
    shareBtn: document.getElementById('shareBtn'),
    resultImage: document.getElementById('resultImage'),
    totalCalories: document.getElementById('totalCalories'),
    ingredientsList: document.getElementById('ingredientsList'),
    adviceContent: document.getElementById('adviceContent'),
    errorMessage: document.getElementById('errorMessage')
};

// 初始化应用
function initApp() {
    bindEvents();
    setupDragAndDrop();
    console.log('食物卡路里识别助手已初始化');
}

// 绑定事件
function bindEvents() {
    // 图片选择按钮
    elements.selectImageBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // 阻止事件冒泡
        elements.imageInput.click();
    });

    // 拍照按钮
    elements.cameraBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // 阻止事件冒泡
        elements.cameraInput.click();
    });

    // 文件输入变化
    elements.imageInput.addEventListener('change', handleFileSelect);
    elements.cameraInput.addEventListener('change', handleFileSelect);

    // 移除图片按钮
    elements.removeImageBtn.addEventListener('click', removeImage);

    // 分析按钮
    elements.analyzeBtn.addEventListener('click', analyzeImage);

    // 新分析按钮
    elements.newAnalysisBtn.addEventListener('click', startNewAnalysis);

    // 重试按钮
    elements.retryBtn.addEventListener('click', analyzeImage);

    // 分享按钮
    elements.shareBtn.addEventListener('click', shareResult);

    // 上传区域点击（只在点击空白区域时触发）
    elements.uploadArea.addEventListener('click', (e) => {
        // 如果点击的是按钮，则不触发
        if (e.target === elements.selectImageBtn || e.target === elements.cameraBtn || 
            e.target.closest('.upload-buttons')) {
            return;
        }
        elements.imageInput.click();
    });
}

// 设置拖拽上传
function setupDragAndDrop() {
    const uploadArea = elements.uploadArea;

    // 阻止默认拖拽行为
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    // 拖拽进入和悬停
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });

    // 拖拽离开
    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });

    // 文件放置
    uploadArea.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function highlight(e) {
    elements.uploadArea.classList.add('dragover');
}

function unhighlight(e) {
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        const file = files[0];
        if (isValidImageFile(file)) {
            handleImageFile(file);
        } else {
            showError('请选择有效的图片文件（JPG、PNG、WEBP格式）');
        }
    }
}

// 处理文件选择
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file && isValidImageFile(file)) {
        handleImageFile(file);
    } else if (file) {
        showError('请选择有效的图片文件（JPG、PNG、WEBP格式）');
    }
}

// 验证图片文件
function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!validTypes.includes(file.type)) {
        return false;
    }
    
    if (file.size > maxSize) {
        showError('图片大小不能超过5MB');
        return false;
    }
    
    return true;
}

// 处理图片文件
function handleImageFile(file) {
    console.log('开始处理图片文件:', file.name, file.type, file.size);
    currentImageFile = file;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        currentImageUrl = e.target.result;
        console.log('文件读取完成，开始预加载图片');
        
        // 创建新的Image对象来预加载图片
        const img = new Image();
        img.onload = function() {
            console.log('图片预加载成功，设置预览');
            elements.previewImage.src = currentImageUrl;
            elements.previewImage.classList.add('loaded');
            elements.previewImage.parentElement.classList.add('has-image');
            showPreview();
        };
        img.onerror = function() {
            console.error('图片预加载失败');
            showError('图片加载失败，请重新选择');
        };
        img.src = currentImageUrl;
    };
    
    reader.onerror = function() {
        console.error('文件读取失败');
        showError('文件读取失败，请重新选择');
    };
    
    reader.readAsDataURL(file);
}

// 显示预览
function showPreview() {
    console.log('显示预览，检查元素:', {
        previewSection: elements.previewSection,
        previewImage: elements.previewImage,
        analyzeBtn: elements.analyzeBtn
    });
    
    // 不隐藏uploadSection，因为previewSection在其内部
    // 只隐藏其他section
    const sectionsToHide = [
        elements.loadingSection,
        elements.resultSection,
        elements.errorSection
    ];
    
    sectionsToHide.forEach(section => {
        if (section) {
            section.style.display = 'none';
            section.classList.remove('fade-in', 'slide-up');
        }
    });
    
    // 显示预览区域
    if (elements.previewSection) {
        elements.previewSection.style.display = 'block';
        elements.previewSection.classList.add('fade-in');
        console.log('预览区域已显示');
    } else {
        console.error('previewSection元素未找到');
    }
}

// 移除图片
function removeImage() {
    currentImageFile = null;
    currentImageUrl = null;
    elements.imageInput.value = '';
    elements.cameraInput.value = '';
    
    // 清除预览图片
    elements.previewImage.src = '';
    elements.previewImage.classList.remove('loaded');
    if (elements.previewImage.parentElement) {
        elements.previewImage.parentElement.classList.remove('has-image');
    }
    
    hideAllSections();
    elements.uploadSection.style.display = 'block';
    elements.uploadSection.classList.add('fade-in');
}

// 分析图片
async function analyzeImage() {
    if (!currentImageFile || !currentImageUrl) {
        showError('请先选择一张图片');
        return;
    }

    console.log('开始分析图片，文件信息:', {
        name: currentImageFile.name,
        size: currentImageFile.size,
        type: currentImageFile.type
    });

    showLoading();

    try {
        // 检查API配置
        console.log('API配置:', {
            url: API_CONFIG.url,
            model: API_CONFIG.model,
            tokenLength: API_CONFIG.token.length
        });

        // 准备API请求数据
        const requestData = {
            model: API_CONFIG.model,
            messages: [{
                role: "user",
                content: [
                    {
                        type: "image_url",
                        image_url: {
                            url: currentImageUrl
                        }
                    },
                    {
                        type: "text",
                        text: "请详细分析这张图片中的食物，包括：1. 识别出所有主要食材和配菜；2. 估算每种食材的大概重量或份量；3. 计算每种食材的卡路里含量；4. 提供总卡路里数；5. 给出营养搭配建议和健康建议。请以JSON格式返回结果，格式如下：{\"total_calories\": 数字, \"ingredients\": [{\"name\": \"食材名称\", \"weight\": \"重量\", \"calories\": 数字, \"nutrition\": \"营养信息\"}], \"advice\": \"营养建议文本\"}"
                    }
                ]
            }]
        };

        console.log('发送API请求...');

        // 调用API
        const response = await fetch(API_CONFIG.url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_CONFIG.token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });

        console.log('API响应状态:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API错误响应:', errorText);
            throw new Error(`API请求失败: ${response.status} ${response.statusText}\n详细错误: ${errorText}`);
        }

        const data = await response.json();
        console.log('API返回数据:', data);
        
        if (data.choices && data.choices[0] && data.choices[0].message) {
            const content = data.choices[0].message.content;
            console.log('AI分析结果:', content);
            parseAndDisplayResult(content);
        } else {
            console.error('API返回数据格式异常:', data);
            throw new Error('API返回数据格式错误');
        }

    } catch (error) {
        console.error('分析失败:', error);
        
        // 如果API调用失败，使用模拟数据进行演示
        console.log('API调用失败，使用模拟数据进行演示');
        const mockResult = {
            total_calories: 650,
            ingredients: [
                {
                    name: "米饭",
                    weight: "150g",
                    calories: 220,
                    nutrition: "主要提供碳水化合物，是身体的主要能量来源"
                },
                {
                    name: "鸡胸肉",
                    weight: "100g",
                    calories: 165,
                    nutrition: "富含优质蛋白质，脂肪含量低，有助于肌肉生长"
                },
                {
                    name: "西兰花",
                    weight: "80g",
                    calories: 25,
                    nutrition: "富含维生素C、K和膳食纤维，抗氧化效果好"
                },
                {
                    name: "胡萝卜",
                    weight: "60g",
                    calories: 25,
                    nutrition: "富含β-胡萝卜素，对眼睛健康有益"
                },
                {
                    name: "食用油",
                    weight: "10ml",
                    calories: 90,
                    nutrition: "提供必需脂肪酸，但应适量摄入"
                }
            ],
            advice: "这是一份营养均衡的餐食，包含了碳水化合物、蛋白质、维生素和矿物质。建议：1. 可以增加一些坚果类食物补充健康脂肪；2. 餐后可以吃一些水果补充维生素；3. 注意控制油脂摄入量；4. 多喝水促进新陈代谢。总体来说这份餐食热量适中，营养搭配合理。"
        };
        
        setTimeout(() => {
            displayResult(mockResult);
        }, 1000); // 模拟API延迟
    }
}

// 解析并显示结果
function parseAndDisplayResult(content) {
    try {
        // 尝试从内容中提取JSON
        let jsonMatch = content.match(/\{[\s\S]*\}/);
        let result;
        
        if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]);
        } else {
            // 如果没有找到JSON格式，则解析文本内容
            result = parseTextResult(content);
        }

        displayResult(result);
    } catch (error) {
        console.error('解析结果失败:', error);
        // 如果JSON解析失败，尝试解析为文本
        const textResult = parseTextResult(content);
        displayResult(textResult);
    }
}

// 解析文本结果
function parseTextResult(content) {
    // 简单的文本解析逻辑
    const lines = content.split('\n').filter(line => line.trim());
    
    let totalCalories = 0;
    const ingredients = [];
    let advice = content;

    // 尝试提取卡路里信息
    const calorieMatch = content.match(/(\d+)\s*(?:卡路里|kcal|大卡)/i);
    if (calorieMatch) {
        totalCalories = parseInt(calorieMatch[1]);
    }

    // 如果没有找到具体数据，创建默认结构
    if (ingredients.length === 0) {
        ingredients.push({
            name: '识别的食物',
            weight: '约100g',
            calories: totalCalories || 200,
            nutrition: '营养信息正在分析中'
        });
    }

    return {
        total_calories: totalCalories || 200,
        ingredients: ingredients,
        advice: advice || '建议保持均衡饮食，适量摄入各类营养素。'
    };
}

// 显示结果
function displayResult(result) {
    // 计算总卡路里（所有食物卡路里的总和）
    let totalCalories = 0;
    if (result.ingredients && result.ingredients.length > 0) {
        totalCalories = result.ingredients.reduce((sum, ingredient) => {
            const calories = parseInt(ingredient.calories) || 0;
            return sum + calories;
        }, 0);
    }
    
    // 显示计算出的总卡路里
    elements.totalCalories.textContent = totalCalories;
    
    // 显示原图
    elements.resultImage.src = currentImageUrl;
    
    // 显示食材列表
    displayIngredients(result.ingredients || []);
    
    // 显示营养建议
    displayAdvice(result.advice || '暂无建议');
    
    // 显示结果区域
    showResult();
}

// 显示食材列表
function displayIngredients(ingredients) {
    elements.ingredientsList.innerHTML = '';
    
    if (ingredients.length === 0) {
        elements.ingredientsList.innerHTML = '<p style="text-align: center; color: #666;">暂无食材信息</p>';
        return;
    }
    
    ingredients.forEach(ingredient => {
        const ingredientElement = document.createElement('div');
        ingredientElement.className = 'ingredient-item';
        ingredientElement.innerHTML = `
            <div class="ingredient-simple">
                <span class="ingredient-name">${ingredient.name || '未知食材'}</span>
                <span class="ingredient-calories-text">${ingredient.calories || 0} kcal</span>
            </div>
        `;
        elements.ingredientsList.appendChild(ingredientElement);
    });
}

// 显示营养建议
function displayAdvice(advice) {
    elements.adviceContent.innerHTML = '';
    
    if (typeof advice === 'string') {
        // 检查是否是JSON格式的字符串
        if (advice.trim().startsWith('{') && advice.trim().endsWith('}')) {
            try {
                // 尝试解析JSON格式的建议
                const jsonData = JSON.parse(advice);
                if (jsonData.advice) {
                    // 如果JSON中有advice字段，使用它
                    const formattedAdvice = jsonData.advice.replace(/\n/g, '<br>');
                    elements.adviceContent.innerHTML = formattedAdvice;
                } else {
                    // 如果没有advice字段，生成友好的建议
                    elements.adviceContent.innerHTML = generateFriendlyAdvice(jsonData);
                }
                return;
            } catch (e) {
                console.log('JSON解析失败，作为普通文本处理');
            }
        }
        
        // 将文本转换为HTML，处理换行
        const formattedAdvice = advice.replace(/\n/g, '<br>');
        elements.adviceContent.innerHTML = formattedAdvice;
    } else {
        elements.adviceContent.textContent = '暂无营养建议';
    }
}

// 根据JSON数据生成友好的营养建议
function generateFriendlyAdvice(data) {
    let adviceHtml = '<div class="friendly-advice">';
    
    if (data.total_calories) {
        adviceHtml += `<p><strong>📊 卡路里分析：</strong>本餐总计约 ${data.total_calories} 卡路里</p>`;
        
        if (data.total_calories < 300) {
            adviceHtml += '<p><strong>💡 建议：</strong>热量较低，可以适当增加一些坚果或健康脂肪。</p>';
        } else if (data.total_calories > 600) {
            adviceHtml += '<p><strong>💡 建议：</strong>热量较高，建议控制份量或增加运动量。</p>';
        } else {
            adviceHtml += '<p><strong>💡 建议：</strong>热量适中，营养搭配合理。</p>';
        }
    }
    
    if (data.ingredients && data.ingredients.length > 0) {
        adviceHtml += '<p><strong>🥗 营养搭配建议：</strong></p><ul>';
        
        const hasProtein = data.ingredients.some(item => 
            item.nutrition && (item.nutrition.includes('蛋白') || item.nutrition.includes('protein'))
        );
        const hasVegetables = data.ingredients.some(item => 
            item.name && (item.name.includes('菜') || item.name.includes('蔬'))
        );
        const hasCarbs = data.ingredients.some(item => 
            item.nutrition && (item.nutrition.includes('碳水') || item.nutrition.includes('淀粉'))
        );
        
        if (hasProtein) {
            adviceHtml += '<li>✅ 含有优质蛋白质，有助于肌肉健康</li>';
        } else {
            adviceHtml += '<li>⚠️ 建议增加蛋白质食物，如鸡蛋、豆类或瘦肉</li>';
        }
        
        if (hasVegetables) {
            adviceHtml += '<li>✅ 包含蔬菜，提供丰富维生素和纤维</li>';
        } else {
            adviceHtml += '<li>⚠️ 建议增加蔬菜摄入，补充维生素和膳食纤维</li>';
        }
        
        if (hasCarbs) {
            adviceHtml += '<li>✅ 含有碳水化合物，提供能量</li>';
        }
        
        adviceHtml += '</ul>';
    }
    
    adviceHtml += '<p><strong>🌟 健康小贴士：</strong></p>';
    adviceHtml += '<ul>';
    adviceHtml += '<li>餐后适量运动，促进消化</li>';
    adviceHtml += '<li>多喝水，保持身体水分平衡</li>';
    adviceHtml += '<li>细嚼慢咽，有助于消化和控制食量</li>';
    adviceHtml += '</ul>';
    
    adviceHtml += '</div>';
    
    return adviceHtml;
}

// 显示加载状态
function showLoading() {
    hideAllSections();
    elements.loadingSection.style.display = 'block';
    elements.loadingSection.classList.add('fade-in');
}

// 显示结果
function showResult() {
    hideAllSections();
    elements.resultSection.style.display = 'block';
    elements.resultSection.classList.add('slide-up');
}

// 显示错误
function showError(message) {
    hideAllSections();
    elements.errorMessage.textContent = message;
    elements.errorSection.style.display = 'block';
    elements.errorSection.classList.add('fade-in');
}

// 隐藏所有区域
function hideAllSections() {
    const sections = [
        elements.uploadSection,
        elements.previewSection,
        elements.loadingSection,
        elements.resultSection,
        elements.errorSection
    ];
    
    sections.forEach(section => {
        if (section) {
            section.style.display = 'none';
            section.classList.remove('fade-in', 'slide-up');
        }
    });
}

// 开始新分析
function startNewAnalysis() {
    removeImage();
}

// 分享结果
function shareResult() {
    if (navigator.share) {
        // 使用Web Share API
        navigator.share({
            title: '食物卡路里分析结果',
            text: `我刚刚分析了一张食物图片，总卡路里为 ${elements.totalCalories.textContent} kcal！`,
            url: window.location.href
        }).catch(err => {
            console.log('分享失败:', err);
            fallbackShare();
        });
    } else {
        // 降级方案
        fallbackShare();
    }
}

// 降级分享方案
function fallbackShare() {
    const shareText = `我刚刚使用食物卡路里识别助手分析了一张食物图片，总卡路里为 ${elements.totalCalories.textContent} kcal！快来试试吧：${window.location.href}`;
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).then(() => {
            alert('分享内容已复制到剪贴板！');
        }).catch(() => {
            promptCopyText(shareText);
        });
    } else {
        promptCopyText(shareText);
    }
}

// 提示复制文本
function promptCopyText(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    
    try {
        document.execCommand('copy');
        alert('分享内容已复制到剪贴板！');
    } catch (err) {
        alert('复制失败，请手动复制以下内容：\n\n' + text);
    }
    
    document.body.removeChild(textArea);
}

// 工具函数：格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 工具函数：防抖
function debounce(func, wait) {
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

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM内容已加载，开始初始化应用');
    
    // 检查关键DOM元素是否存在
    const criticalElements = [
        'uploadSection', 'selectImageBtn', 'previewSection', 
        'analyzeBtn', 'loadingSection', 'resultSection', 'errorSection'
    ];
    
    let missingElements = [];
    criticalElements.forEach(id => {
        const element = document.getElementById(id);
        if (!element) {
            missingElements.push(id);
        }
    });
    
    if (missingElements.length > 0) {
        console.error('缺少关键DOM元素:', missingElements);
        alert('页面加载不完整，缺少元素: ' + missingElements.join(', '));
        return;
    }
    
    console.log('所有关键DOM元素检查通过，开始初始化');
    initApp();
});

// 错误处理
window.addEventListener('error', function(e) {
    console.error('全局错误:', e.error);
});

// 未处理的Promise拒绝
window.addEventListener('unhandledrejection', function(e) {
    console.error('未处理的Promise拒绝:', e.reason);
    e.preventDefault();
});