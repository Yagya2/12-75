// ===========================
// 12°75° Cart Management
// ===========================

const Cart = {
  STORAGE_KEY: '1275_cart',

  getItems() {
    try {
      return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  },

  saveItems(items) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    this.updateBadge();
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items } }));
  },

  addItem(product) {
    const items = this.getItems();
    const key = this.getItemKey(product);
    const existing = items.find(i => this.getItemKey(i) === key);
    if (existing) {
      existing.quantity = (existing.quantity || 1) + (product.quantity || 1);
    } else {
      items.push({ ...product, quantity: product.quantity || 1 });
    }
    this.saveItems(items);
  },

  getItemKey(item) {
    return `${item.id}-${item.size || ''}-${item.grind || ''}-${item.roast || ''}-${item.estate || ''}`;
  },

  removeItem(key) {
    const items = this.getItems().filter(i => this.getItemKey(i) !== key);
    this.saveItems(items);
  },

  updateQuantity(key, qty) {
    const items = this.getItems();
    const item = items.find(i => this.getItemKey(i) === key);
    if (item) {
      item.quantity = Math.max(1, qty);
      this.saveItems(items);
    }
  },

  getTotal() {
    return this.getItems().reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
  },

  getTotalItems() {
    return this.getItems().reduce((sum, item) => sum + (item.quantity || 1), 0);
  },

  clearCart() {
    localStorage.removeItem(this.STORAGE_KEY);
    this.updateBadge();
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items: [] } }));
  },

  updateBadge() {
    const badges = document.querySelectorAll('.cart-badge');
    const count = this.getTotalItems();
    badges.forEach(badge => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  }
};

// ===========================
// Cart Sidebar / Overlay
// ===========================

function buildCartSidebar() {
  if (document.getElementById('cart-sidebar')) return;

  const overlay = document.createElement('div');
  overlay.id = 'cart-overlay';
  overlay.innerHTML = `
    <div id="cart-sidebar">
      <div class="cart-header">
        <h2>YOUR CART</h2>
        <button id="cart-close-btn" aria-label="Close cart">&#x2715;</button>
      </div>
      <div id="cart-items-container"></div>
      <div class="cart-footer">
        <div class="cart-total-row">
          <span>TOTAL</span>
          <span id="cart-total-price">₹0</span>
        </div>
        <a href="checkout.html" class="btn-checkout" id="checkout-link">CHECKOUT</a>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCart();
  });
  document.getElementById('cart-close-btn').addEventListener('click', closeCart);
  window.addEventListener('cartUpdated', renderCartItems);
}

function openCart() {
  const overlay = document.getElementById('cart-overlay');
  if (overlay) {
    renderCartItems();
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeCart() {
  const overlay = document.getElementById('cart-overlay');
  if (overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function renderCartItems() {
  const container = document.getElementById('cart-items-container');
  const totalEl = document.getElementById('cart-total-price');
  if (!container) return;

  const items = Cart.getItems();

  if (items.length === 0) {
    container.innerHTML = `<div class="cart-empty"><p>Your cart is empty.</p></div>`;
    if (totalEl) totalEl.textContent = '₹0';
    return;
  }

  container.innerHTML = items.map(item => {
    const key = Cart.getItemKey(item);
    const meta = [item.size, item.roast, item.grind, item.estate].filter(Boolean).join(' · ');
    const safeKey = key.replace(/'/g, "\\'");
    return `
      <div class="cart-item" data-key="${key}">
        <div class="cart-item-info">
          <p class="cart-item-name">${item.name}</p>
          ${meta ? `<p class="cart-item-meta">${meta}</p>` : ''}
          <p class="cart-item-price">₹${item.price}</p>
        </div>
        <div class="cart-item-controls">
          <div class="qty-ctrl-sm">
            <button onclick="if(${item.quantity} <= 1){ Cart.removeItem('${safeKey}'); } else { Cart.updateQuantity('${safeKey}', ${item.quantity - 1}); } renderCartItems();">−</button>
            <span>${item.quantity}</span>
            <button onclick="Cart.updateQuantity('${safeKey}', ${item.quantity + 1}); renderCartItems();">+</button>
          </div>
          <button class="cart-item-remove" onclick="Cart.removeItem('${safeKey}'); renderCartItems();">✕</button>
        </div>
      </div>
    `;
  }).join('');

  if (totalEl) totalEl.textContent = `₹${Cart.getTotal().toLocaleString('en-IN')}`;
}

// ===========================
// Quantity Button Helper
// ===========================

function initQtyButtons() {
  document.querySelectorAll('.qty-wrapper').forEach(wrapper => {
    const display = wrapper.querySelector('.qty-display');
    wrapper.querySelector('.qty-minus').addEventListener('click', () => {
      const val = parseInt(display.textContent);
      if (val > 1) display.textContent = val - 1;
    });
    wrapper.querySelector('.qty-plus').addEventListener('click', () => {
      const val = parseInt(display.textContent);
      display.textContent = val + 1;
    });
  });
}

// ===========================
// Show Toast Notification
// ===========================

function showToast(message) {
  let toast = document.getElementById('toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-notification';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// ===========================
// Init on DOM Ready
// ===========================

document.addEventListener('DOMContentLoaded', () => {
  buildCartSidebar();
  Cart.updateBadge();

  // Wire up all cart icon triggers
  document.querySelectorAll('[data-open-cart]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openCart();
    });
  });

  // Sticky navbar shadow
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    });
  }

  initQtyButtons();
});
