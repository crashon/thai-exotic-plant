// API Client for Thai Exotic Plants
// Handles all communication with backend API

const API = {
    baseURL: 'http://localhost:5000/api/v1',
    token: null,

    // Initialize API client
    init: () => {
        // Load token from localStorage
        API.token = localStorage.getItem('token');
    },

    // Set authentication token
    setToken: (token) => {
        API.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    },

    // Get headers with authentication
    getHeaders: () => {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (API.token) {
            headers['Authorization'] = `Bearer ${API.token}`;
        }

        return headers;
    },

    // Generic request handler
    request: async (endpoint, options = {}) => {
        try {
            const url = `${API.baseURL}${endpoint}`;
            const config = {
                ...options,
                headers: {
                    ...API.getHeaders(),
                    ...options.headers
                }
            };

            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'API 요청 실패');
            }

            return data;
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    },

    // Authentication endpoints
    auth: {
        register: async (userData) => {
            const data = await API.request('/auth/register', {
                method: 'POST',
                body: JSON.stringify(userData)
            });
            
            if (data.token) {
                API.setToken(data.token);
            }
            
            return data;
        },

        login: async (email, password) => {
            const data = await API.request('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });
            
            if (data.token) {
                API.setToken(data.token);
            }
            
            return data;
        },

        logout: async () => {
            try {
                await API.request('/auth/logout');
            } finally {
                API.setToken(null);
            }
        },

        getMe: async () => {
            return await API.request('/auth/me');
        },

        updateDetails: async (details) => {
            return await API.request('/auth/updatedetails', {
                method: 'PUT',
                body: JSON.stringify(details)
            });
        },

        updatePassword: async (currentPassword, newPassword) => {
            return await API.request('/auth/updatepassword', {
                method: 'PUT',
                body: JSON.stringify({ currentPassword, newPassword })
            });
        }
    },

    // Products endpoints
    products: {
        getAll: async (params = {}) => {
            const queryString = new URLSearchParams(params).toString();
            return await API.request(`/products?${queryString}`);
        },

        getById: async (id) => {
            return await API.request(`/products/${id}`);
        },

        create: async (productData) => {
            return await API.request('/products', {
                method: 'POST',
                body: JSON.stringify(productData)
            });
        },

        update: async (id, productData) => {
            return await API.request(`/products/${id}`, {
                method: 'PUT',
                body: JSON.stringify(productData)
            });
        },

        delete: async (id) => {
            return await API.request(`/products/${id}`, {
                method: 'DELETE'
            });
        },

        getFeatured: async () => {
            return await API.request('/products/featured');
        },

        getByShop: async (shopId) => {
            return await API.request(`/products/shop/${shopId}`);
        },

        search: async (query) => {
            return await API.request(`/products?search=${encodeURIComponent(query)}`);
        }
    },

    // Orders endpoints
    orders: {
        create: async (orderData) => {
            return await API.request('/orders', {
                method: 'POST',
                body: JSON.stringify(orderData)
            });
        },

        getAll: async (params = {}) => {
            const queryString = new URLSearchParams(params).toString();
            return await API.request(`/orders?${queryString}`);
        },

        getById: async (id) => {
            return await API.request(`/orders/${id}`);
        },

        getMy: async () => {
            return await API.request('/orders/my');
        },

        updateStatus: async (id, status, note) => {
            return await API.request(`/orders/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status, note })
            });
        },

        cancel: async (id, reason) => {
            return await API.request(`/orders/${id}/cancel`, {
                method: 'PUT',
                body: JSON.stringify({ reason })
            });
        },

        getByShop: async (shopId) => {
            return await API.request(`/orders/shop/${shopId}`);
        }
    },

    // Helper methods for migration from localStorage to API
    migrate: {
        // Check if using localStorage or API
        isUsingLocalStorage: () => {
            return !API.token && Storage.get('products');
        },

        // Migrate data from localStorage to API
        migrateToAPI: async () => {
            if (!API.token) {
                console.warn('No authentication token. Please login first.');
                return false;
            }

            try {
                // Get data from localStorage
                const products = Storage.get('products') || [];
                const shops = Storage.get('shops') || [];
                const categories = Storage.get('categories') || [];

                // Upload to API
                // This is a simplified version - in production, you'd want more error handling
                console.log('Migration would upload:', {
                    products: products.length,
                    shops: shops.length,
                    categories: categories.length
                });

                return true;
            } catch (error) {
                console.error('Migration error:', error);
                return false;
            }
        }
    }
};

// Initialize on load
API.init();

// Export API object
window.API = API;

// Helper function to switch between localStorage and API modes
window.DataSource = {
    mode: API.token ? 'api' : 'localStorage',

    // Get products from either source
    getProducts: async (filters = {}) => {
        if (DataSource.mode === 'api' && API.token) {
            const response = await API.products.getAll(filters);
            return response.data;
        } else {
            // Fallback to localStorage
            let products = Storage.get('products') || [];
            
            // Apply filters
            if (filters.category) {
                products = products.filter(p => p.category_id === filters.category);
            }
            if (filters.shop) {
                products = products.filter(p => p.shop_id === filters.shop);
            }
            if (filters.search) {
                const searchLower = filters.search.toLowerCase();
                products = products.filter(p => 
                    p.name.toLowerCase().includes(searchLower) ||
                    p.korean_name.toLowerCase().includes(searchLower)
                );
            }

            return products;
        }
    },

    // Create order in either source
    createOrder: async (orderData) => {
        if (DataSource.mode === 'api' && API.token) {
            const response = await API.orders.create(orderData);
            return response.data;
        } else {
            // Fallback to localStorage
            const orders = Storage.get('orders') || [];
            const order = {
                id: Utils.generateId(),
                orderNumber: 'ORD-' + Date.now(),
                ...orderData,
                created_at: new Date().toISOString()
            };
            orders.push(order);
            Storage.set('orders', orders);
            return order;
        }
    },

    // Switch mode
    switchMode: (newMode) => {
        if (newMode === 'api' && !API.token) {
            console.warn('Cannot switch to API mode without authentication');
            return false;
        }
        DataSource.mode = newMode;
        console.log(`Switched to ${newMode} mode`);
        return true;
    }
};

// Show API status in console
console.log(`
╔═══════════════════════════════════════════════════════╗
║  🌿 Thai Exotic Plants API Client                    ║
║                                                       ║
║  Mode: ${DataSource.mode.toUpperCase().padEnd(44)}║
║  Backend: ${API.baseURL.padEnd(41)}║
║  Status: ${(API.token ? '✅ Authenticated' : '❌ Not authenticated').padEnd(43)}║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
`);
