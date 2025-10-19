// Admin Dashboard for Thai Exotic Plants

document.addEventListener('DOMContentLoaded', () => {
    initAdminDashboard();
    setupNavigation();
    loadDashboardStats();
});

// Initialize admin dashboard
function initAdminDashboard() {
    // Show dashboard section by default
    showSection('dashboard');
}

// Setup navigation
function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('href').substring(1);
            
            // Update active state
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Show section
            showSection(section);
        });
    });
}

// Show section
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('main > section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show selected section
    const section = document.getElementById(`${sectionName}-section`);
    if (section) {
        section.classList.remove('hidden');
        
        // Load section data
        switch (sectionName) {
            case 'dashboard':
                loadDashboardStats();
                break;
            case 'products':
                loadAdminProducts();
                break;
            case 'shops':
                loadAdminShops();
                break;
            case 'orders':
                loadAdminOrders();
                break;
            case 'categories':
                loadAdminCategories();
                break;
            case 'social':
                loadSocialPosts();
                break;
            case 'media':
                loadMediaLibrary();
                break;
        }
    }
}

// Load dashboard statistics
function loadDashboardStats() {
    const products = Storage.get('products') || [];
    const orders = Storage.get('orders') || [];
    const shops = Storage.get('shops') || [];
    
    // Calculate stats
    const totalRevenue = orders.reduce((sum, order) => sum + order.total_amount, 0);
    const totalProducts = products.filter(p => p.is_active).length;
    const totalOrders = orders.length;
    const totalShops = shops.filter(s => s.is_active).length;
    
    // Update stat cards
    document.getElementById('total-revenue').textContent = Utils.formatCurrency(totalRevenue);
    document.getElementById('total-products').textContent = totalProducts;
    document.getElementById('total-orders').textContent = totalOrders;
    document.getElementById('total-shops').textContent = totalShops;
    
    // Load charts
    loadRevenueChart();
    loadCategoryChart();
}

// Load revenue chart
function loadRevenueChart() {
    const ctx = document.getElementById('revenue-chart');
    if (!ctx) return;
    
    const orders = Storage.get('orders') || [];
    
    // Calculate monthly revenue
    const monthlyRevenue = Array(12).fill(0);
    orders.forEach(order => {
        const month = new Date(order.created_at).getMonth();
        monthlyRevenue[month] += order.total_amount;
    });
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
            datasets: [{
                label: '매출 (THB)',
                data: monthlyRevenue,
                borderColor: '#166534',
                backgroundColor: 'rgba(22, 101, 52, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Load category chart
function loadCategoryChart() {
    const ctx = document.getElementById('category-chart');
    if (!ctx) return;
    
    const products = Storage.get('products') || [];
    const categories = Storage.get('categories') || [];
    
    // Count products by category
    const categoryCounts = {};
    categories.forEach(cat => {
        categoryCounts[cat.id] = {
            name: cat.name,
            count: products.filter(p => p.category_id === cat.id).length
        };
    });
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.values(categoryCounts).map(c => c.name),
            datasets: [{
                data: Object.values(categoryCounts).map(c => c.count),
                backgroundColor: [
                    '#166534',
                    '#15803d',
                    '#16a34a',
                    '#22c55e'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Load admin products
function loadAdminProducts() {
    const productsTable = document.getElementById('products-table');
    if (!productsTable) return;
    
    const products = Storage.get('products') || [];
    const shops = Storage.get('shops') || [];
    
    productsTable.innerHTML = products.map(product => {
        const shop = shops.find(s => s.id === product.shop_id);
        return `
            <tr>
                <td class="px-6 py-4">
                    <img src="${product.images[0] || 'https://via.placeholder.com/50'}" 
                         alt="${product.korean_name}"
                         class="w-12 h-12 object-cover rounded">
                </td>
                <td class="px-6 py-4">
                    <div class="font-medium">${product.korean_name}</div>
                    <div class="text-sm text-gray-500">${product.name}</div>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm">${shop ? shop.name : '알 수 없음'}</div>
                </td>
                <td class="px-6 py-4">${Utils.formatCurrency(product.price)}</td>
                <td class="px-6 py-4">
                    <span class="${product.stock_quantity < CONFIG.lowStockThreshold ? 'text-red-600 font-bold' : ''}">
                        ${product.stock_quantity}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <span class="${product.is_active ? 'status-active' : 'status-inactive'}">
                        ${product.is_active ? '활성' : '비활성'}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <button onclick="editProduct('${product.id}')" 
                            class="text-blue-600 hover:text-blue-800 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteProduct('${product.id}')" 
                            class="text-red-600 hover:text-red-800">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    // Add product button
    const addBtn = document.getElementById('add-product-btn');
    if (addBtn) {
        addBtn.onclick = () => showProductForm();
    }
}

// Show product form
function showProductForm(productId = null) {
    Utils.showToast('상품 폼 기능은 구현 예정입니다.', 'info');
}

// Edit product
function editProduct(productId) {
    showProductForm(productId);
}

// Delete product
function deleteProduct(productId) {
    if (!confirm('정말 이 상품을 삭제하시겠습니까?')) return;
    
    let products = Storage.get('products') || [];
    products = products.filter(p => p.id !== productId);
    Storage.set('products', products);
    
    Utils.showToast('상품이 삭제되었습니다.', 'success');
    loadAdminProducts();
    loadDashboardStats();
}

// Load admin orders
function loadAdminOrders() {
    const ordersTable = document.getElementById('orders-table');
    if (!ordersTable) return;
    
    const orders = Storage.get('orders') || [];
    
    ordersTable.innerHTML = orders.map(order => `
        <tr>
            <td class="px-6 py-4 font-medium">${order.order_number}</td>
            <td class="px-6 py-4">${order.customer_name}</td>
            <td class="px-6 py-4">${Utils.formatCurrency(order.total_amount)}</td>
            <td class="px-6 py-4">
                <span class="status-${order.order_status}">
                    ${getOrderStatusText(order.order_status)}
                </span>
            </td>
            <td class="px-6 py-4">${Utils.formatDate(order.created_at)}</td>
            <td class="px-6 py-4">
                <button onclick="viewOrder('${order.id}')" 
                        class="text-blue-600 hover:text-blue-800 mr-3">
                    <i class="fas fa-eye"></i>
                </button>
                <button onclick="editOrder('${order.id}')" 
                        class="text-green-600 hover:text-green-800">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Get order status text
function getOrderStatusText(status) {
    const statusTexts = {
        'new': '신규',
        'processing': '처리중',
        'shipped': '배송중',
        'delivered': '배송완료',
        'cancelled': '취소됨'
    };
    return statusTexts[status] || status;
}

// View order
function viewOrder(orderId) {
    Utils.showToast('주문 상세 보기 기능은 구현 예정입니다.', 'info');
}

// Edit order
function editOrder(orderId) {
    Utils.showToast('주문 수정 기능은 구현 예정입니다.', 'info');
}

// Load admin categories
function loadAdminCategories() {
    const categoriesList = document.getElementById('categories-list');
    if (!categoriesList) return;
    
    const categories = Storage.get('categories') || [];
    
    categoriesList.innerHTML = categories.map(category => `
        <div class="bg-white p-6 rounded-lg shadow">
            <div class="flex items-center justify-between mb-4">
                <i class="fas ${category.icon} text-3xl text-green-600"></i>
                <span class="${category.is_active ? 'status-active' : 'status-inactive'}">
                    ${category.is_active ? '활성' : '비활성'}
                </span>
            </div>
            <h3 class="text-xl font-bold mb-2">${category.name}</h3>
            <p class="text-sm text-gray-600 mb-4">${category.description}</p>
            <div class="flex space-x-2">
                <button onclick="editCategory('${category.id}')" 
                        class="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
                    <i class="fas fa-edit"></i> 수정
                </button>
                <button onclick="deleteCategory('${category.id}')" 
                        class="px-4 bg-red-600 text-white py-2 rounded hover:bg-red-700 transition">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Add category button
    const addBtn = document.getElementById('add-category-btn');
    if (addBtn) {
        addBtn.onclick = () => showCategoryForm();
    }
}

// Category management functions
function showCategoryForm(categoryId = null) {
    Utils.showToast('카테고리 폼 기능은 구현 예정입니다.', 'info');
}

function editCategory(categoryId) {
    showCategoryForm(categoryId);
}

function deleteCategory(categoryId) {
    if (!confirm('정말 이 카테고리를 삭제하시겠습니까?')) return;
    
    let categories = Storage.get('categories') || [];
    categories = categories.filter(c => c.id !== categoryId);
    Storage.set('categories', categories);
    
    Utils.showToast('카테고리가 삭제되었습니다.', 'success');
    loadAdminCategories();
}

// Load social posts
function loadSocialPosts() {
    const postsList = document.getElementById('social-posts-list');
    if (!postsList) return;
    
    const posts = Storage.get('social_posts') || [];
    
    if (posts.length === 0) {
        postsList.innerHTML = `
            <div class="text-center py-12">
                <i class="fas fa-share-alt text-5xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">예약된 포스트가 없습니다.</p>
            </div>
        `;
        return;
    }
    
    postsList.innerHTML = posts.map(post => `
        <div class="border-b pb-4 mb-4">
            <div class="flex items-center justify-between mb-2">
                <div class="flex items-center space-x-2">
                    <i class="fab fa-${post.platform} text-xl"></i>
                    <span class="font-semibold">${post.platform}</span>
                </div>
                <span class="text-sm text-gray-500">${Utils.formatDate(post.scheduled_at)}</span>
            </div>
            <p class="text-gray-700 mb-2">${post.content}</p>
            <div class="flex space-x-2">
                <button onclick="editPost('${post.id}')" 
                        class="text-blue-600 hover:text-blue-800">
                    <i class="fas fa-edit"></i> 수정
                </button>
                <button onclick="deletePost('${post.id}')" 
                        class="text-red-600 hover:text-red-800">
                    <i class="fas fa-trash"></i> 삭제
                </button>
            </div>
        </div>
    `).join('');
    
    // Create post button
    const createBtn = document.getElementById('create-post-btn');
    if (createBtn) {
        createBtn.onclick = () => showPostForm();
    }
}

// Social media functions
function showPostForm(postId = null) {
    Utils.showToast('소셜미디어 포스트 폼 기능은 구현 예정입니다.', 'info');
}

function editPost(postId) {
    showPostForm(postId);
}

function deletePost(postId) {
    if (!confirm('정말 이 포스트를 삭제하시겠습니까?')) return;
    
    let posts = Storage.get('social_posts') || [];
    posts = posts.filter(p => p.id !== postId);
    Storage.set('social_posts', posts);
    
    Utils.showToast('포스트가 삭제되었습니다.', 'success');
    loadSocialPosts();
}

// Load media library
function loadMediaLibrary() {
    const mediaLibrary = document.getElementById('media-library');
    if (!mediaLibrary) return;
    
    const media = Storage.get('media') || [];
    
    if (media.length === 0) {
        mediaLibrary.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-image text-5xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">미디어 파일이 없습니다.</p>
            </div>
        `;
        return;
    }
    
    mediaLibrary.innerHTML = media.map(item => `
        <div class="relative group">
            <img src="${item.url}" alt="${item.name}" class="w-full h-24 object-cover rounded">
            <div class="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <button onclick="deleteMedia('${item.id}')" 
                        class="text-white hover:text-red-500">
                    <i class="fas fa-trash text-xl"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Media upload
    const mediaUpload = document.getElementById('media-upload');
    if (mediaUpload) {
        mediaUpload.onchange = handleMediaUpload;
    }
}

// Handle media upload
function handleMediaUpload(e) {
    const files = e.target.files;
    if (files.length === 0) return;
    
    Utils.showToast('미디어 업로드 기능은 구현 예정입니다.', 'info');
}

// Delete media
function deleteMedia(mediaId) {
    if (!confirm('정말 이 미디어를 삭제하시겠습니까?')) return;
    
    let media = Storage.get('media') || [];
    media = media.filter(m => m.id !== mediaId);
    Storage.set('media', media);
    
    Utils.showToast('미디어가 삭제되었습니다.', 'success');
    loadMediaLibrary();
}

// Load admin shops (will be implemented in shop.js)
function loadAdminShops() {
    if (window.ShopManager && window.ShopManager.loadAdminShops) {
        window.ShopManager.loadAdminShops();
    }
}
