// Shop Management for Thai Exotic Plants

const ShopManager = {
    currentShopId: null,
    currentOwnerId: null,

    // Initialize shop owner dashboard
    initShopOwner: () => {
        // Simulate logged in shop owner (in production, this would come from authentication)
        ShopManager.currentOwnerId = 'owner_1';
        ShopManager.currentShopId = 'shop_1';
        
        // Load shop info
        ShopManager.loadShopInfo();
        ShopManager.setupShopOwnerNavigation();
        ShopManager.loadShopOwnerDashboard();
    },

    // Setup shop owner navigation
    setupShopOwnerNavigation: () => {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('href').substring(1);
                
                // Update active state
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                
                // Show section
                ShopManager.showShopOwnerSection(section);
            });
        });
    },

    // Show shop owner section
    showShopOwnerSection: (sectionName) => {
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
                    ShopManager.loadShopOwnerDashboard();
                    break;
                case 'my-shop':
                    ShopManager.loadMyShop();
                    break;
                case 'products':
                    ShopManager.loadShopProducts();
                    break;
                case 'inventory':
                    ShopManager.loadInventory();
                    break;
                case 'sales':
                    ShopManager.loadSalesStats();
                    break;
            }
        }
    },

    // Load shop info
    loadShopInfo: () => {
        const shops = Storage.get('shops') || [];
        const shop = shops.find(s => s.id === ShopManager.currentShopId);
        
        if (shop) {
            const shopNameDisplay = document.getElementById('shop-name-display');
            if (shopNameDisplay) {
                shopNameDisplay.textContent = shop.name;
            }
        }
    },

    // Load shop owner dashboard
    loadShopOwnerDashboard: () => {
        const products = Storage.get('products') || [];
        const orders = Storage.get('orders') || [];
        
        // Filter by shop
        const shopProducts = products.filter(p => p.shop_id === ShopManager.currentShopId);
        const shopProductIds = shopProducts.map(p => p.id);
        
        // Calculate stats
        let shopRevenue = 0;
        let shopOrders = 0;
        orders.forEach(order => {
            order.items.forEach(item => {
                if (shopProductIds.includes(item.product_id)) {
                    shopRevenue += item.price * item.quantity;
                    shopOrders++;
                }
            });
        });
        
        const lowStock = shopProducts.filter(p => p.stock_quantity < CONFIG.lowStockThreshold).length;
        
        // Update stat cards
        document.getElementById('shop-revenue').textContent = Utils.formatCurrency(shopRevenue);
        document.getElementById('shop-products').textContent = shopProducts.length;
        document.getElementById('shop-orders').textContent = shopOrders;
        document.getElementById('low-stock').textContent = lowStock;
        
        // Load charts
        ShopManager.loadShopRevenueChart();
        ShopManager.loadTopProductsChart();
    },

    // Load shop revenue chart
    loadShopRevenueChart: () => {
        const ctx = document.getElementById('shop-revenue-chart');
        if (!ctx) return;
        
        const orders = Storage.get('orders') || [];
        const products = Storage.get('products') || [];
        const shopProductIds = products
            .filter(p => p.shop_id === ShopManager.currentShopId)
            .map(p => p.id);
        
        // Calculate monthly revenue
        const monthlyRevenue = Array(12).fill(0);
        orders.forEach(order => {
            const month = new Date(order.created_at).getMonth();
            order.items.forEach(item => {
                if (shopProductIds.includes(item.product_id)) {
                    monthlyRevenue[month] += item.price * item.quantity;
                }
            });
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
    },

    // Load top products chart
    loadTopProductsChart: () => {
        const ctx = document.getElementById('top-products-chart');
        if (!ctx) return;
        
        const orders = Storage.get('orders') || [];
        const products = Storage.get('products') || [];
        const shopProducts = products.filter(p => p.shop_id === ShopManager.currentShopId);
        
        // Calculate sales by product
        const productSales = {};
        shopProducts.forEach(product => {
            productSales[product.id] = {
                name: product.korean_name,
                quantity: 0
            };
        });
        
        orders.forEach(order => {
            order.items.forEach(item => {
                if (productSales[item.product_id]) {
                    productSales[item.product_id].quantity += item.quantity;
                }
            });
        });
        
        // Get top 5 products
        const topProducts = Object.values(productSales)
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5);
        
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: topProducts.map(p => p.name),
                datasets: [{
                    label: '판매량',
                    data: topProducts.map(p => p.quantity),
                    backgroundColor: '#166534'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    },

    // Load my shop info
    loadMyShop: () => {
        const shops = Storage.get('shops') || [];
        const shop = shops.find(s => s.id === ShopManager.currentShopId);
        
        if (shop) {
            document.getElementById('shop-name').value = shop.name || '';
            document.getElementById('shop-contact').value = shop.contact || '';
            document.getElementById('shop-description').value = shop.description || '';
            document.getElementById('shop-address').value = shop.address || '';
        }
        
        // Setup form submission
        const form = document.getElementById('shop-info-form');
        if (form) {
            form.onsubmit = (e) => {
                e.preventDefault();
                ShopManager.updateShopInfo(new FormData(form));
            };
        }
    },

    // Update shop info
    updateShopInfo: (formData) => {
        const shops = Storage.get('shops') || [];
        const shopIndex = shops.findIndex(s => s.id === ShopManager.currentShopId);
        
        if (shopIndex !== -1) {
            shops[shopIndex] = {
                ...shops[shopIndex],
                name: document.getElementById('shop-name').value,
                contact: document.getElementById('shop-contact').value,
                description: document.getElementById('shop-description').value,
                address: document.getElementById('shop-address').value,
                updated_at: new Date().toISOString()
            };
            
            Storage.set('shops', shops);
            ShopManager.loadShopInfo();
            Utils.showToast('샵 정보가 업데이트되었습니다.', 'success');
        }
    },

    // Load shop products
    loadShopProducts: () => {
        const productsTable = document.getElementById('shop-products-table');
        if (!productsTable) return;
        
        const products = Storage.get('products') || [];
        const shopProducts = products.filter(p => p.shop_id === ShopManager.currentShopId);
        
        productsTable.innerHTML = shopProducts.map(product => `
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
                    <button onclick="ShopManager.editProduct('${product.id}')" 
                            class="text-blue-600 hover:text-blue-800 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="ShopManager.deleteProduct('${product.id}')" 
                            class="text-red-600 hover:text-red-800">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        // Add product button
        const addBtn = document.getElementById('add-product-btn');
        if (addBtn) {
            addBtn.onclick = () => ShopManager.showProductForm();
        }
    },

    // Show product form
    showProductForm: (productId = null) => {
        Utils.showToast('상품 추가/수정 폼은 구현 예정입니다.', 'info');
    },

    // Edit product
    editProduct: (productId) => {
        ShopManager.showProductForm(productId);
    },

    // Delete product
    deleteProduct: (productId) => {
        if (!confirm('정말 이 상품을 삭제하시겠습니까?')) return;
        
        let products = Storage.get('products') || [];
        products = products.filter(p => p.id !== productId);
        Storage.set('products', products);
        
        Utils.showToast('상품이 삭제되었습니다.', 'success');
        ShopManager.loadShopProducts();
        ShopManager.loadShopOwnerDashboard();
    },

    // Load inventory
    loadInventory: () => {
        const products = Storage.get('products') || [];
        const shopProducts = products.filter(p => p.shop_id === ShopManager.currentShopId);
        
        const lowStockProducts = shopProducts.filter(p => p.stock_quantity < CONFIG.lowStockThreshold);
        
        // Display low stock products
        const lowStockContainer = document.getElementById('low-stock-products');
        if (lowStockContainer) {
            if (lowStockProducts.length === 0) {
                lowStockContainer.innerHTML = `
                    <p class="text-gray-500">재고 부족 상품이 없습니다.</p>
                `;
            } else {
                lowStockContainer.innerHTML = lowStockProducts.map(product => `
                    <div class="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                        <div class="flex items-center space-x-4">
                            <img src="${product.images[0] || 'https://via.placeholder.com/50'}" 
                                 class="w-12 h-12 object-cover rounded">
                            <div>
                                <div class="font-medium">${product.korean_name}</div>
                                <div class="text-sm text-red-600">재고: ${product.stock_quantity}개</div>
                            </div>
                        </div>
                        <button onclick="ShopManager.updateStock('${product.id}')" 
                                class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition">
                            재고 추가
                        </button>
                    </div>
                `).join('');
            }
        }
        
        // Display all inventory
        const allInventoryContainer = document.getElementById('all-inventory');
        if (allInventoryContainer) {
            allInventoryContainer.innerHTML = shopProducts.map(product => `
                <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div class="flex items-center space-x-4">
                        <img src="${product.images[0] || 'https://via.placeholder.com/50'}" 
                             class="w-12 h-12 object-cover rounded">
                        <div>
                            <div class="font-medium">${product.korean_name}</div>
                            <div class="text-sm text-gray-600">재고: ${product.stock_quantity}개</div>
                        </div>
                    </div>
                    <button onclick="ShopManager.updateStock('${product.id}')" 
                            class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition">
                        수정
                    </button>
                </div>
            `).join('');
        }
    },

    // Update stock
    updateStock: (productId) => {
        const newStock = prompt('새로운 재고 수량을 입력하세요:');
        if (newStock === null) return;
        
        const stockNumber = parseInt(newStock);
        if (isNaN(stockNumber) || stockNumber < 0) {
            Utils.showToast('올바른 숫자를 입력하세요.', 'error');
            return;
        }
        
        const products = Storage.get('products') || [];
        const product = products.find(p => p.id === productId);
        if (product) {
            product.stock_quantity = stockNumber;
            Storage.set('products', products);
            Utils.showToast('재고가 업데이트되었습니다.', 'success');
            ShopManager.loadInventory();
            ShopManager.loadShopOwnerDashboard();
        }
    },

    // Load sales stats
    loadSalesStats: () => {
        // Load sales trend chart
        const ctx = document.getElementById('sales-trend-chart');
        if (ctx) {
            ShopManager.loadShopRevenueChart();
        }
        
        // Load sales history
        const salesHistory = document.getElementById('sales-history');
        if (!salesHistory) return;
        
        const orders = Storage.get('orders') || [];
        const products = Storage.get('products') || [];
        const shopProductIds = products
            .filter(p => p.shop_id === ShopManager.currentShopId)
            .map(p => p.id);
        
        const salesItems = [];
        orders.forEach(order => {
            order.items.forEach(item => {
                if (shopProductIds.includes(item.product_id)) {
                    salesItems.push({
                        date: order.created_at,
                        product_name: item.product_name,
                        quantity: item.quantity,
                        amount: item.price * item.quantity
                    });
                }
            });
        });
        
        salesHistory.innerHTML = salesItems.map(item => `
            <tr>
                <td class="px-6 py-4">${Utils.formatDate(item.date)}</td>
                <td class="px-6 py-4">${item.product_name}</td>
                <td class="px-6 py-4">${item.quantity}</td>
                <td class="px-6 py-4">${Utils.formatCurrency(item.amount)}</td>
            </tr>
        `).join('');
    },

    // Load admin shops (for admin dashboard)
    loadAdminShops: () => {
        const shopsList = document.getElementById('shops-list');
        if (!shopsList) return;
        
        const shops = Storage.get('shops') || [];
        const products = Storage.get('products') || [];
        
        shopsList.innerHTML = shops.map(shop => {
            const shopProducts = products.filter(p => p.shop_id === shop.id);
            
            return `
                <div class="bg-white rounded-lg shadow p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-xl font-bold">${shop.name}</h3>
                        <span class="${shop.is_active ? 'status-active' : 'status-inactive'}">
                            ${shop.is_active ? '활성' : '비활성'}
                        </span>
                    </div>
                    <p class="text-gray-600 mb-4">${shop.description}</p>
                    <div class="space-y-2 text-sm text-gray-500 mb-4">
                        <div><i class="fas fa-map-marker-alt mr-2"></i>${shop.address}</div>
                        <div><i class="fas fa-phone mr-2"></i>${shop.contact}</div>
                        <div><i class="fas fa-box mr-2"></i>상품: ${shopProducts.length}개</div>
                    </div>
                    <div class="flex space-x-2">
                        <button onclick="ShopManager.editShop('${shop.id}')" 
                                class="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
                            <i class="fas fa-edit"></i> 수정
                        </button>
                        <button onclick="ShopManager.deleteShop('${shop.id}')" 
                                class="px-4 bg-red-600 text-white py-2 rounded hover:bg-red-700 transition">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        // Add shop button
        const addBtn = document.getElementById('add-shop-btn');
        if (addBtn) {
            addBtn.onclick = () => ShopManager.showShopForm();
        }
    },

    // Show shop form
    showShopForm: (shopId = null) => {
        Utils.showToast('샵 추가/수정 폼은 구현 예정입니다.', 'info');
    },

    // Edit shop
    editShop: (shopId) => {
        ShopManager.showShopForm(shopId);
    },

    // Delete shop
    deleteShop: (shopId) => {
        if (!confirm('정말 이 샵을 삭제하시겠습니까? 연관된 상품도 함께 삭제됩니다.')) return;
        
        // Delete shop
        let shops = Storage.get('shops') || [];
        shops = shops.filter(s => s.id !== shopId);
        Storage.set('shops', shops);
        
        // Delete shop products
        let products = Storage.get('products') || [];
        products = products.filter(p => p.shop_id !== shopId);
        Storage.set('products', products);
        
        Utils.showToast('샵이 삭제되었습니다.', 'success');
        ShopManager.loadAdminShops();
    }
};

// Initialize based on page
document.addEventListener('DOMContentLoaded', () => {
    // Check if on shop owner page
    if (window.location.pathname.includes('shop-owner.html')) {
        ShopManager.initShopOwner();
    }
});

// Export ShopManager
window.ShopManager = ShopManager;
