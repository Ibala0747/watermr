// Constants & Data
const PRODUCTS = [
    { id: 1, name: '20L Premium Water Can', price: 40, image: 'https://cdn-icons-png.flaticon.com/512/3105/3105807.png' },
    { id: 2, name: '10L Standard Water Can', price: 25, image: 'https://cdn-icons-png.flaticon.com/512/3105/3105807.png' },
    { id: 3, name: '5L Travel Water Can', price: 15, image: 'https://cdn-icons-png.flaticon.com/512/3105/3105807.png' },
    { id: 4, name: 'Water Can Dispenser', price: 150, image: 'https://cdn-icons-png.flaticon.com/512/3105/3105807.png' }
];

// State
let state = {
    users: JSON.parse(localStorage.getItem('aquadrop_users')) || [],
    currentUser: JSON.parse(localStorage.getItem('aquadrop_current_user')) || null,
    orders: JSON.parse(localStorage.getItem('aquadrop_orders')) || [],
    cart: []
};

// DOM Elements
const views = {
    auth: document.getElementById('auth-view'),
    customer: document.getElementById('customer-view'),
    owner: document.getElementById('owner-view')
};

// Initialize App
function initApp() {
    setupAuthListeners();
    setupNavigationListeners();
    checkAuthState();
    
    // Check for default owner
    if (!state.users.find(u => u.role === 'owner')) {
        state.users.push({ username: 'owner', password: '123', role: 'owner' });
        saveState();
    }
}

// State Management
function saveState() {
    localStorage.setItem('aquadrop_users', JSON.stringify(state.users));
    localStorage.setItem('aquadrop_current_user', JSON.stringify(state.currentUser));
    localStorage.setItem('aquadrop_orders', JSON.stringify(state.orders));
}

// Utility
function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-message').textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function switchView(viewName) {
    Object.values(views).forEach(v => v.classList.remove('active'));
    views[viewName].classList.add('active');
}

// ---------------- Authentication ---------------- //

let authMode = 'login'; // 'login' or 'register'
let selectedRole = 'customer'; // 'customer' or 'owner'

function setupAuthListeners() {
    // Role selection
    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            selectedRole = e.target.dataset.role;
            
            // If owner selected, switch back to login since only 1 owner exists
            if (selectedRole === 'owner') {
                authMode = 'login';
                updateAuthUI();
            }
        });
    });

    // Switch mode
    document.getElementById('switch-auth-mode').addEventListener('click', () => {
        if (selectedRole === 'owner') {
            showToast("Owner registration is disabled.");
            return;
        }
        authMode = authMode === 'login' ? 'register' : 'login';
        updateAuthUI();
    });

    // Submit Auth
    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const userVal = document.getElementById('username').value.trim();
        const passVal = document.getElementById('password').value.trim();

        if (!userVal || !passVal) return showToast("Please fill all fields");

        if (authMode === 'register') {
            const exists = state.users.find(u => u.username === userVal);
            if (exists) return showToast("Username already exists");
            
            const newUser = { username: userVal, password: passVal, role: selectedRole };
            state.users.push(newUser);
            state.currentUser = newUser;
            showToast("Registration successful!");
        } else {
            const user = state.users.find(u => u.username === userVal && u.password === passVal && u.role === selectedRole);
            if (!user) return showToast("Invalid credentials");
            
            state.currentUser = user;
            showToast("Login successful!");
        }
        
        saveState();
        checkAuthState();
    });

    // Logout
    document.querySelectorAll('.logout-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            state.currentUser = null;
            saveState();
            checkAuthState();
            showToast("Logged out successfully");
        });
    });
}

function updateAuthUI() {
    const submitBtn = document.getElementById('auth-submit');
    const switchTxt = document.getElementById('switch-auth-mode');
    
    if (authMode === 'login') {
        submitBtn.textContent = 'Login';
        switchTxt.parentElement.innerHTML = `Don't have an account? <span id="switch-auth-mode">Register</span>`;
    } else {
        submitBtn.textContent = 'Register';
        switchTxt.parentElement.innerHTML = `Already have an account? <span id="switch-auth-mode">Login</span>`;
    }
    
    // Reattach listener to newly created span
    document.getElementById('switch-auth-mode').addEventListener('click', () => {
        if (selectedRole === 'owner') {
            showToast("Owner registration is disabled.");
            return;
        }
        authMode = authMode === 'login' ? 'register' : 'login';
        updateAuthUI();
    });
}

function checkAuthState() {
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';

    if (!state.currentUser) {
        switchView('auth');
    } else if (state.currentUser.role === 'customer') {
        switchView('customer');
        renderProducts();
        renderCustomerOrders();
    } else if (state.currentUser.role === 'owner') {
        switchView('owner');
        renderOwnerDashboard();
    }
}

// ---------------- Customer Flow ---------------- //

function setupNavigationListeners() {
    document.querySelectorAll('.nav-btn[data-target]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let tBtn = e.target.closest('.nav-btn');
            // Update buttons
            document.querySelectorAll('.nav-btn[data-target]').forEach(b => b.classList.remove('active'));
            tBtn.classList.add('active');
            
            // Switch tabs
            const target = tBtn.dataset.target;
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            document.getElementById(`${target}-section`).classList.add('active');
        });
    });

    document.getElementById('checkout-btn').addEventListener('click', handleCheckout);

    document.querySelectorAll('input[name="payment_method"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const qrDisplay = document.getElementById('qr-code-display');
            if(e.target.value === 'qr') {
                qrDisplay.style.display = 'block';
            } else {
                qrDisplay.style.display = 'none';
            }
        });
    });
}

function renderProducts() {
    const list = document.getElementById('product-list');
    list.innerHTML = '';
    PRODUCTS.forEach(p => {
        const div = document.createElement('div');
        div.className = 'product-card';
        div.innerHTML = `
            <img src="${p.image}" alt="${p.name}" class="product-img">
            <h4 class="product-title">${p.name}</h4>
            <div class="product-price">₹${p.price}</div>
            <button class="add-to-cart-btn" onclick="addToCart(${p.id})">Add to Cart</button>
        `;
        list.appendChild(div);
    });
}

window.addToCart = function(id) {
    const product = PRODUCTS.find(p => p.id === id);
    const existing = state.cart.find(c => c.id === id);
    
    if (existing) {
        existing.qty++;
    } else {
        state.cart.push({ ...product, qty: 1 });
    }
    
    updateCartUI();
    showToast("Added to Cart");
};

window.updateQty = function(id, change) {
    const item = state.cart.find(c => c.id === id);
    if (!item) return;
    
    item.qty += change;
    if (item.qty <= 0) {
        state.cart = state.cart.filter(c => c.id !== id);
    }
    updateCartUI();
};

function updateCartUI() {
    const cartEl = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    cartEl.innerHTML = '';
    let total = 0;
    
    state.cart.forEach(item => {
        total += item.price * item.qty;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>₹${item.price} x ${item.qty}</p>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn" onclick="updateQty(${item.id}, -1)">-</button>
                <span>${item.qty}</span>
                <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
            </div>
        `;
        cartEl.appendChild(div);
    });
    
    if (state.cart.length === 0) {
        cartEl.innerHTML = '<p style="color:var(--text-muted); text-align:center;">Your cart is empty</p>';
        checkoutBtn.disabled = true;
    } else {
        checkoutBtn.disabled = false;
    }
    
    totalEl.textContent = `₹${total}`;
    const qrAmount = document.getElementById('qr-amount');
    if (qrAmount) {
        qrAmount.textContent = `₹${total}`;
        const upiString = `upi://pay?pa=mganeshganesh996@okaxis&pn=AquaDrop&am=${total}`;
        const clickToPayBtn = document.getElementById('click-to-pay-btn');
        if (clickToPayBtn) {
            clickToPayBtn.href = upiString;
        }
    }
}

function handleCheckout() {
    if (state.cart.length === 0) return;
    
    const addressInput = document.getElementById('delivery-address').value.trim();
    if (!addressInput) return showToast("Please enter a delivery address");
    
    const paymentMethod = document.querySelector('input[name="payment_method"]:checked').value;
    
    const total = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const newOrder = {
        id: 'ORD' + Math.floor(100000 + Math.random() * 900000),
        customer: state.currentUser.username,
        address: addressInput,
        payment: paymentMethod,
        items: [...state.cart],
        total: total,
        status: 'pending',
        date: new Date().toISOString()
    };
    
    state.orders.push(newOrder);
    saveState();
    
    state.cart = [];
    document.getElementById('delivery-address').value = '';
    updateCartUI();
    renderCustomerOrders();
    showToast("Order placed successfully!");
    
    // Switch to history tab softly
    document.querySelector('.nav-btn[data-target="history"]').click();
}

function renderCustomerOrders() {
    const ordersList = document.getElementById('customer-orders');
    ordersList.innerHTML = '';
    
    const myOrders = state.orders.filter(o => o.customer === state.currentUser.username).sort((a,b) => new Date(b.date) - new Date(a.date));
    
    if (myOrders.length === 0) {
        ordersList.innerHTML = '<p style="color:var(--text-muted);">No orders yet.</p>';
        return;
    }
    
    myOrders.forEach(o => {
        const itemNames = o.items.map(i => `${i.qty}x ${i.name}`).join(', ');
        const dateString = new Date(o.date).toLocaleDateString();
        const payType = o.payment === 'qr' ? 'QR Code' : 'Cash on Delivery';
        
        const div = document.createElement('div');
        div.className = 'order-card';
        div.innerHTML = `
            <div>
                <div class="order-header">
                    <span class="order-id">#${o.id}</span>
                    <span class="status-badge status-${o.status}">${o.status.toUpperCase()}</span>
                </div>
                <div class="order-items">${dateString} • ${itemNames}</div>
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 5px;">
                    <i class="fa-solid fa-location-dot"></i> ${o.address || 'N/A'} • <i class="fa-solid fa-credit-card"></i> ${payType}
                </div>
            </div>
            <div class="order-total">
                ₹${o.total}
            </div>
        `;
        ordersList.appendChild(div);
    });
}

// ---------------- Owner Flow ---------------- //

function renderOwnerDashboard() {
    const ordersList = document.getElementById('owner-orders');
    ordersList.innerHTML = '';
    
    const sortedOrders = [...state.orders].sort((a,b) => new Date(b.date) - new Date(a.date));
    
    let pendingCount = 0;
    let deliveredCount = 0;
    
    sortedOrders.forEach(o => {
        if (o.status === 'pending') pendingCount++;
        if (o.status === 'delivered') deliveredCount++;
        
        const itemNames = o.items.map(i => `${i.qty}x ${i.name}`).join(', ');
        const dateString = new Date(o.date).toLocaleString();
        const payType = o.payment === 'qr' ? 'QR Code' : 'Cash on Delivery';
        
        const div = document.createElement('div');
        div.className = 'order-card';
        div.innerHTML = `
            <div>
                <div class="order-header">
                    <span class="order-id">#${o.id} - ${o.customer}</span>
                    <span class="status-badge status-${o.status}">${o.status.toUpperCase()}</span>
                </div>
                <div class="order-items">${dateString} • ${itemNames}</div>
                <div style="font-size: 0.9rem; color: var(--primary); margin-top: 5px;">
                    <i class="fa-solid fa-location-dot"></i> ${o.address || 'N/A'}
                </div>
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 3px;">
                    <i class="fa-solid fa-credit-card"></i> Payment: ${payType}
                </div>
            </div>
            <div class="order-actions">
                <div style="margin-bottom: 5px; text-align: right; font-weight:800; color:var(--primary)">₹${o.total}</div>
                ${o.status === 'pending' ? `<button onclick="markDelivered('${o.id}')">Mark Delivered</button>` : ''}
            </div>
        `;
        ordersList.appendChild(div);
    });
    
    document.getElementById('stat-pending').textContent = pendingCount;
    document.getElementById('stat-delivered').textContent = deliveredCount;
    
    if (sortedOrders.length === 0) {
        ordersList.innerHTML = '<p style="color:var(--text-muted);">No orders in the system.</p>';
    }
}

window.markDelivered = function(orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (order) {
        order.status = 'delivered';
        saveState();
        renderOwnerDashboard();
        showToast("Order marked as delivered");
    }
};

// Start the app
document.addEventListener('DOMContentLoaded', initApp);
