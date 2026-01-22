// --- 1. 全局配置 ---
const API_BASE = "/api/shop";

// --- 2. 全局状态变量 ---
let currentCategoryId = null;
let currentProduct = null;
let quantity = 1;
// 默认支付方式为 null (未选中)
let currentPayMethod = null;
const productCache = {};

// --- 3. 函数定义区域 ---

/**
 * 渲染分类 Tab
 */
function renderCategories(categories) {
    const catContainer = document.getElementById('category-container');
    let catHtml = '';

    if (!categories || categories.length === 0) {
        catContainer.innerHTML = '<div style="padding:10px; color:#999; font-size:12px;">暂无分类</div>';
        return;
    }

    categories.forEach(cat => {
        catHtml += `
            <div class="cat-item" id="cat-${cat.id}" onclick="switchCategory(${cat.id})">
                <div style="font-weight:bold; font-size:13px;">${cat.name}</div>
                <div style="font-size:10px; margin-top:3px; opacity:0.8;">共${cat.count || 0}种商品</div>
            </div>
        `;
    });
    catContainer.innerHTML = catHtml;
}

/**
 * 渲染商品列表
 */
function renderProducts(list) {
    const prodContainer = document.getElementById('product-grid');

    if (!list || list.length === 0) {
        prodContainer.innerHTML = '<div style="grid-column:span 2; font-size:12px; color:#999; text-align:center; padding:10px;">该分类下暂无商品</div>';
        currentProduct = null;
        updateFooter();
        const descContainer = document.getElementById('product-desc-container');
        if(descContainer) descContainer.innerHTML = '<div class="desc-text">暂无商品描述</div>';
        return;
    }

    let prodHtml = '';
    list.forEach((prod) => {
        productCache[prod.id] = prod;
        prodHtml += `
            <div class="prod-item" id="prod-${prod.id}" onclick="handleProductClick(${prod.id})">
                <div class="prod-name">${prod.name}</div>
                <div class="prod-price">¥${prod.price.toFixed(2)}</div>
                <div class="stock-tag">库存: ${prod.stock || '未知'}</div>
            </div>
        `;
    });
    prodContainer.innerHTML = prodHtml;

    if (list.length > 0) {
        handleProductClick(list[0].id);
    }
}

/**
 * 切换商品分类
 */
window.switchCategory = function(catId) {
    currentCategoryId = catId;
    document.querySelectorAll('.cat-item').forEach(el => el.classList.remove('active'));
    const activeCat = document.getElementById(`cat-${catId}`);
    if(activeCat) activeCat.classList.add('active');

    const prodContainer = document.getElementById('product-grid');
    if(prodContainer) prodContainer.innerHTML = '<div style="grid-column:span 2; text-align:center; padding:20px; color:#999;">加载中...</div>';

    fetch(`${API_BASE}/product/list?categoryId=${catId}`)
        .then(res => res.json())
        .then(res => {
            if (res.code === 200) {
                renderProducts(res.data);
            } else {
                if(prodContainer) prodContainer.innerHTML = `<div style="color:red">加载失败: ${res.msg}</div>`;
            }
        })
        .catch(err => {
            console.error(err);
            if(prodContainer) prodContainer.innerHTML = `<div style="color:red">网络错误</div>`;
        });
}

/**
 * 处理商品点击事件
 */
window.handleProductClick = function(prodId) {
    const prod = productCache[prodId];
    if (!prod) return;

    currentProduct = prod;

    document.querySelectorAll('.prod-item').forEach(el => el.classList.remove('selected'));
    const target = document.getElementById(`prod-${prod.id}`);
    if(target) target.classList.add('selected');

    const descBox = document.getElementById('product-desc-container');
    if(descBox) {
        descBox.innerHTML = `<div class="desc-text">${prod.description || '暂无详细描述'}</div>`;
    }

    quantity = 1;
    const qtyInput = document.getElementById('qty-input');
    if(qtyInput) qtyInput.value = 1;

    updateFooter();
}

/**
 * 【关键修复】切换支付方式
 */
window.selectPayType = function(type, element) {
    currentPayMethod = type;
    document.querySelectorAll('.pay-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    console.log("支付方式切换为:", type);
}

/**
 * 更新购买数量
 */
window.updateQuantity = function(delta) {
    if(!currentProduct) return;
    let newQ = quantity + delta;
    if(newQ < 1) newQ = 1;
    quantity = newQ;
    const qtyInput = document.getElementById('qty-input');
    if(qtyInput) qtyInput.value = quantity;
    updateFooter();
}

/**
 * 更新底部结算栏显示
 */
function updateFooter() {
    if(!currentProduct) {
        const totalEl = document.getElementById('total-price');
        if(totalEl) totalEl.innerText = '¥0.00';
        const nameEl = document.getElementById('selected-name-bar');
        if(nameEl) nameEl.innerText = '未选择商品';
        return;
    }
    let total = (currentProduct.price * quantity).toFixed(2);
    const totalEl = document.getElementById('total-price');
    if(totalEl) totalEl.innerText = '¥' + total;
    const nameEl = document.getElementById('selected-name-bar');
    if(nameEl) nameEl.innerText = currentProduct.name;
}

/**
 * 提交订单
 */
window.submitOrder = function() {
    if(!currentProduct) return alert('请先选择商品');
    const contactInput = document.getElementById('contact-input');
    const contact = contactInput ? contactInput.value : '';
    if(!contact) return alert('请填写联系方式');

    // 校验支付方式
    if(!currentPayMethod) return alert('请选择支付方式');

    const orderData = {
        productId: currentProduct.id,
        quantity: quantity,
        contact: contact,
        payMethod: currentPayMethod
    };

    console.log("提交数据:", orderData);
    alert(`[模拟支付]\n方式: ${currentPayMethod === 'alipay' ? '支付宝' : '微信'}\n金额: ${document.getElementById('total-price').innerText}`);
}

// --- 4. 初始化入口 ---
document.addEventListener('DOMContentLoaded', () => {
    fetch(`${API_BASE}/init`)
        .then(response => response.json())
        .then(res => {
            if (res.code === 200) {
                renderCategories(res.data.categories);
                if (res.data.categories && res.data.categories.length > 0) {
                    switchCategory(res.data.categories[0].id);
                }
            }
        })
        .catch(err => console.error("初始化失败", err));
});

/* =========================================
   客服弹窗逻辑
   ========================================= */

// 打开弹窗
function openServiceModal() {
    const modal = document.getElementById('service-modal');
    modal.style.display = 'flex'; // 显示 (CSS里定义了flex居中)

    // 自动聚焦输入框
    setTimeout(() => {
        document.getElementById('service-input').focus();
    }, 100);
}

// 关闭弹窗
function closeServiceModal() {
    const modal = document.getElementById('service-modal');
    modal.style.display = 'none'; // 隐藏
}

// 提交留言 (这里目前只是模拟)
function submitServiceMsg() {
    const input = document.getElementById('service-input');
    const msg = input.value;

    if (!msg) {
        alert("请输入内容！");
        return;
    }

    // 你可以在这里对接后端接口，把 msg 发送给后台
    console.log("发送客服消息:", msg);

    alert("您的留言已发送!");

    // 发送完清空并关闭
    input.value = '';
    closeServiceModal();
}

// (可选) 点击遮罩层也可以关闭弹窗
document.getElementById('service-modal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeServiceModal();
    }
});