// --- THEME MANAGEMENT ---
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  // Update theme toggle icon with animation
  const themeIcon = document.getElementById('theme-icon');
  if (themeIcon) {
    themeIcon.style.transform = 'scale(0.8)';
    setTimeout(() => {
      themeIcon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
      themeIcon.style.transform = 'scale(1)';
    }, 150);
  }

  // Add transition effect to body
  document.body.style.transition = 'background 0.5s ease';
  setTimeout(() => {
    document.body.style.transition = '';
  }, 500);
}

function loadTheme() {
  // Always default to light theme, ignore system preferences
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Set initial theme toggle icon
  const themeIcon = document.getElementById('theme-icon');
  if (themeIcon) {
    themeIcon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
}

// --- CELEBRATION EFFECTS ---
function showCelebration() {
  const celebration = document.createElement('div');
  celebration.className = 'celebration';

  // Create confetti pieces
  for (let i = 0; i < 20; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'px';
    piece.style.animationDelay = Math.random() * 2 + 's';
    piece.style.background = `hsl(${Math.random() * 360}, 100%, 50%)`;
    celebration.appendChild(piece);
  }

  document.body.appendChild(celebration);

  // Remove after animation
  setTimeout(() => {
    celebration.remove();
  }, 3000);
}

// --- FLOATING ACTION BUTTON ---
function initFAB() {
  // Only show FAB on dashboard page
  if (!window.location.pathname.includes('dashboard')) return;

  const fab = document.createElement('button');
  fab.className = 'fab';
  fab.innerHTML = '!!!';
  fab.title = 'Quick Actions';
  fab.onclick = showQuickActions;

  document.body.appendChild(fab);

  // Animate in
  setTimeout(() => {
    fab.style.display = 'flex';
    fab.style.animation = 'bounceIn 0.6s ease';
  }, 1000);
}

function showQuickActions() {
  // Create quick actions menu
  const menu = document.createElement('div');
  menu.className = 'quick-actions-menu';
  menu.innerHTML = `
    <div class="quick-action-item" onclick="window.location.href='/#product-list'">
      <span class="action-icon">🛒</span>
      <span>New Order</span>
    </div>
    <div class="quick-action-item" onclick="showFavorites()">
      <span class="action-icon">❤️</span>
      <span>Favorites</span>
    </div>
    <div class="quick-action-item" onclick="showOrderHistory()">
      <span class="action-icon">📋</span>
      <span>Order History</span>
    </div>
  `;

  // Position menu above FAB
  const fab = document.querySelector('.fab');
  const rect = fab.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
  menu.style.right = (window.innerWidth - rect.right + 10) + 'px';

  document.body.appendChild(menu);

  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target) && e.target !== fab) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 100);
}

// --- NOTIFICATION & MODAL LOGIC ---
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  // Clear existing content and classes
  toast.textContent = message;
  toast.className = "toast";

  // Add type class and show
  toast.classList.add(type, "show");

  // Check if on mobile and adjust positioning
  const isMobile = window.innerWidth <= 768;
  if (isMobile) {
      // Position toast in bottom-right corner on mobile, compact size
      toast.style.position = 'fixed';
      toast.style.bottom = '80px'; // Higher to avoid FAB button
      toast.style.right = '20px';
      toast.style.left = 'auto';
      toast.style.top = 'auto';
      toast.style.maxWidth = '250px';
      toast.style.width = 'auto';
      toast.style.minWidth = '200px';
      toast.style.zIndex = '1002';
      toast.style.transform = 'translateY(0)'; // Start visible
      toast.style.animation = 'slideInUp 0.3s ease';
      // Ensure it doesn't overflow screen
      toast.style.boxSizing = 'border-box';
      toast.style.margin = '0';
  }

  // Auto hide after 5 seconds
  setTimeout(() => {
    toast.classList.remove("show");
  }, 5000);
}

function showLoadingSpinner(element, show = true) {
  if (show) {
    element.innerHTML = '<div class="loading-spinner"></div>' + element.innerHTML;
    element.style.opacity = '0.7';
    element.style.pointerEvents = 'none';
  } else {
    const spinner = element.querySelector('.loading-spinner');
    if (spinner) spinner.remove();
    element.style.opacity = '1';
    element.style.pointerEvents = 'auto';
  }
}

function createSkeletonLoader(container, type = 'card') {
  const skeleton = document.createElement('div');
  skeleton.className = `skeleton skeleton-${type}`;
  container.appendChild(skeleton);
  return skeleton;
}

let currentProduct = {};

function openPurchaseModal(button) {
  currentProduct.name = button.getAttribute("data-product-name");
  currentProduct.price = button.getAttribute("data-product-price");

  if (!localStorage.getItem("authToken")) {
    // Show modal with login prompt instead of redirecting
    showLoginRequiredModal(currentProduct);
    return;
  }

  // Show normal purchase modal
  document.getElementById("modal-product-name").textContent = currentProduct.name;
  document.getElementById("modal-product-price").textContent = currentProduct.price;
  document.getElementById('purchase-modal').style.display = 'flex';
}

function showLoginRequiredModal(product) {
  // Create a custom modal for login requirement
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px; text-align: center;">
      <span class="close-btn" onclick="this.closest('.modal').remove()">&times;</span>
      <h2 style="color: var(--text-color); margin-bottom: 1rem;">🔐 Login Required</h2>
      <div style="background: rgba(255, 255, 255, 0.6); padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="font-weight: 600; color: var(--text-color);">Product:</span>
          <span style="color: var(--text-color); font-weight: 500;">${product.name}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: 600; color: var(--text-color);">Price:</span>
          <span style="color: var(--accent-blue); font-weight: 600; font-size: 1.1rem;">₹${product.price}</span>
        </div>
      </div>
      <p style="color: var(--text-color); margin-bottom: 2rem;">You need to log in to place an order. Please sign in to continue with your purchase.</p>
      <div style="display: flex; gap: 1rem; justify-content: center;">
        <button class="btn" onclick="window.location.href='/login.html'" style="flex: 1;">🔑 Login</button>
        <button class="btn btn-danger" onclick="this.closest('.modal').remove()" style="flex: 1;">Cancel</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
}

function closePurchaseModal() {
  document.getElementById("purchase-modal").style.display = "none";
  document.getElementById("purchase-form").reset();
  document.getElementById("verified-ign").textContent = "";
  document.getElementById("verified-ign").style.display = "none";
  document.getElementById("ff-ign").value = "";
  document.getElementById("ff-ign").style.background = "rgba(255, 255, 255, 0.4)";
  document.getElementById("ff-ign").style.opacity = "0.7";
  document.getElementById("ff-ign").readOnly = true;
  // Reset file button
  document.getElementById("file-text").style.display = "inline";
  document.getElementById("file-name").style.display = "none";
  document.getElementById("file-name").textContent = "";
}

// --- API CALLS ---
async function handlePurchase(event) {
  event.preventDefault();

  const submitBtn = event.target.querySelector('button[type="submit"]');
  const token = localStorage.getItem("authToken");

  // Show loading state
  showLoadingSpinner(submitBtn, true);
  submitBtn.disabled = true;

  try {
    // Get CSRF token from header
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

    const formData = new FormData();
    formData.append("productName", currentProduct.name);
    formData.append("amount", currentProduct.price);
    formData.append("userFreeFireUid", document.getElementById("ff-uid").value);
    formData.append("userFreeFireIgn", document.getElementById("ff-ign").value);
    formData.append("transactionId", document.getElementById("transactionId").value);
    formData.append("screenshot", document.getElementById("screenshot").files[0]);

    const headers = { Authorization: `Bearer ${token}` };
    // CSRF is disabled for now
    // if (csrfToken) {
    //   headers['X-CSRF-Token'] = csrfToken;
    // }

    const response = await fetch("/api/orders/create", {
      method: "POST",
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message);

    // Show celebration on successful order
    showCelebration();

    showToast("Order submitted successfully!", "success");
    closePurchaseModal();

    if (window.location.pathname.endsWith("dashboard.html")) {
      fetchDashboardData();
    }
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
  } finally {
    // Hide loading state
    showLoadingSpinner(submitBtn, false);
    submitBtn.disabled = false;
  }
}

async function verifyUid() {
  const uid = document.getElementById("ff-uid").value;
  const ignDisplay = document.getElementById("verified-ign");
  const ignInput = document.getElementById("ff-ign");
  const token = localStorage.getItem("authToken");

  if (!uid) {
    ignDisplay.textContent = "Please enter a UID.";
    ignDisplay.style.color = "#dc3545";
    ignDisplay.style.display = "block";
    return;
  }
  ignDisplay.textContent = "Verifying...";
  ignDisplay.style.color = "#6c757d";
  ignDisplay.style.display = "block";

  try {
    const response = await fetch("/api/user/verify-uid", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userFreeFireUid: uid }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    ignDisplay.textContent = `✓ Player found: ${data.ign}`;
    ignDisplay.style.color = "#10B981";
    ignInput.value = data.ign;
    ignInput.style.background = "rgba(16, 185, 129, 0.1)";
    ignInput.style.opacity = "1";
    ignInput.readOnly = true;
  } catch (error) {
    ignDisplay.textContent = `✗ Error: ${error.message}`;
    ignDisplay.style.color = "#EF4444";
    ignInput.value = "";
    ignInput.style.background = "rgba(255, 255, 255, 0.4)";
    ignInput.style.opacity = "0.7";
    ignInput.readOnly = true;
  }
}

async function sendOtp() {
    const phone = document.getElementById('phone').value;
    const messageEl = document.getElementById('message');
    if (phone.length !== 10) return messageEl.textContent = 'Enter a valid 10-digit number.';

    try {
        const response = await fetch('/api/auth/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);

        messageEl.textContent = data.message;
        document.getElementById('phone-step').style.display = 'none';
        document.getElementById('otp-step').style.display = 'block';

        // If the user does NOT exist, show the name field for signup
        if (!data.userExists) {
            document.getElementById('name-field').style.display = 'block';
            document.getElementById('name').required = true;
        } else {
            document.getElementById('name-field').style.display = 'none';
            document.getElementById('name').required = false;
        }

    } catch (error) {
        messageEl.textContent = `Error: ${error.message}`;
    }
}

async function verifyOtp() {
    const phone = document.getElementById('phone').value;
    const otp = document.getElementById('otp').value;
    const name = document.getElementById('name').value;
    const messageEl = document.getElementById('message');

    // Check if name is required for new users
    const nameField = document.getElementById('name-field');
    if (nameField.style.display !== 'none' && !name.trim()) {
        messageEl.textContent = 'Please enter your name to create an account.';
        messageEl.style.color = '#EF4444';
        return;
    }

    try {
        const response = await fetch('/api/auth/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, otp, name }) // Send the name along with other details
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);

        localStorage.setItem('authToken', data.token);
        window.location.href = '/dashboard.html';
    } catch (error) {
        messageEl.textContent = `Error: ${error.message}`;
        messageEl.style.color = '#EF4444';
    }
}


function logout() {
  localStorage.removeItem("authToken");
  window.location.href = "/login.html";
}

// --- DASHBOARD ---
async function fetchDashboardData() {
  const token = localStorage.getItem("authToken");
  if (!token) return;
  const loader = document.getElementById("orders-loader");
  if (loader) loader.style.display = "block";

  try {
    const response = await fetch("/api/user/dashboard-data", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status === 401) {
      logout();
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);

    document.getElementById("user-name").textContent = data.name;
    const orderBody = document.getElementById("order-history-body");
    orderBody.innerHTML = "";
    if (data.orders.length === 0) {
      orderBody.innerHTML =
        '<tr><td colspan="5">You have not placed any orders.</td></tr>';
    } else {
      data.orders.forEach((order) => {
        const row = `<tr>
                    <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                    <td>${order.productName}</td>
                    <td>${order.userFreeFireUid}</td>
                    <td>${order.status}</td>
                    <td>₹${order.amount.toFixed(2)}</td>
                </tr>`;
        orderBody.innerHTML += row;
      });
    }
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
  } finally {
    if (loader) loader.style.display = "none";
  }
}

// --- REAL-TIME FORM VALIDATION ---
function validateFormField(field, rules) {
  const value = field.value.trim();
  const errorElement = field.parentNode.querySelector('.field-error');

  let isValid = true;
  let errorMessage = '';

  // Required check
  if (rules.required && !value) {
    isValid = false;
    errorMessage = `${field.placeholder || 'This field'} is required`;
  }

  // Length checks
  if (value && rules.minLength && value.length < rules.minLength) {
    isValid = false;
    errorMessage = `Minimum ${rules.minLength} characters required`;
  }

  if (value && rules.maxLength && value.length > rules.maxLength) {
    isValid = false;
    errorMessage = `Maximum ${rules.maxLength} characters allowed`;
  }

  // Pattern checks
  if (value && rules.pattern && !rules.pattern.test(value)) {
    isValid = false;
    errorMessage = rules.errorMessage || 'Invalid format';
  }

  // Update field styling and error message
  field.classList.toggle('invalid', !isValid);
  field.classList.toggle('valid', isValid && value);

  if (errorElement) {
    errorElement.textContent = errorMessage;
    errorElement.style.display = isValid ? 'none' : 'block';
  }

  return isValid;
}

function setupFormValidation(formId) {
  const form = document.getElementById(formId);
  if (!form) return;

  const fields = form.querySelectorAll('input, textarea, select');

  fields.forEach(field => {
    // Add error message element if not exists
    if (!field.parentNode.querySelector('.field-error')) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'field-error';
      errorDiv.style.cssText = 'color: var(--danger); font-size: 0.875rem; margin-top: 0.25rem; display: none;';
      field.parentNode.appendChild(errorDiv);
    }

    // Real-time validation
    field.addEventListener('input', () => {
      const rules = JSON.parse(field.dataset.validation || '{}');
      validateFormField(field, rules);
    });

    field.addEventListener('blur', () => {
      const rules = JSON.parse(field.dataset.validation || '{}');
      validateFormField(field, rules);
    });
  });
}

// --- CSRF TOKEN MANAGEMENT ---
// CSRF is disabled for now, so we'll skip fetching tokens
async function fetchCsrfToken() {
  // CSRF protection is temporarily disabled
  // console.log('CSRF token fetching skipped - protection disabled');
}

// --- SWIPE GESTURES ---
function initSwipeGestures() {
  let startX, startY, endX, endY;

  document.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  });

  document.addEventListener('touchend', (e) => {
    endX = e.changedTouches[0].clientX;
    endY = e.changedTouches[0].clientY;

    const diffX = startX - endX;
    const diffY = startY - endY;

    // Minimum swipe distance
    const minSwipeDistance = 50;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > minSwipeDistance) {
      if (diffX > 0) {
        // Swipe left - next item
        handleSwipe('left');
      } else {
        // Swipe right - previous item
        handleSwipe('right');
      }
    }
  });
}

function handleSwipe(direction) {
  // Handle swipe on product cards or dashboard items
  if (window.location.pathname.includes('dashboard')) {
    // Swipe between dashboard sections
    const sections = document.querySelectorAll('main > section');
    let currentIndex = 0;

    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight / 2) {
        currentIndex = index;
      }
    });

    if (direction === 'left' && currentIndex < sections.length - 1) {
      sections[currentIndex + 1].scrollIntoView({ behavior: 'smooth' });
    } else if (direction === 'right' && currentIndex > 0) {
      sections[currentIndex - 1].scrollIntoView({ behavior: 'smooth' });
    }
  }
}

// --- DRAG AND DROP UPLOAD ---
function initDragDrop() {
  const dropZone = document.querySelector('.drop-zone');
  const fileInput = document.getElementById('screenshot');

  if (!dropZone || !fileInput) return;

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, highlight, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, unhighlight, false);
  });

  function highlight() {
    dropZone.classList.add('dragover');
  }

  function unhighlight() {
    dropZone.classList.remove('dragover');
  }

  dropZone.addEventListener('drop', handleDrop, false);

  function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length > 0) {
      fileInput.files = files;
      fileInput.dispatchEvent(new Event('change'));
    }
  }
}

// --- LOADING STATES ---
function showPageLoading() {
  const overlay = document.createElement('div');
  overlay.className = 'loading-overlay';
  overlay.innerHTML = `
    <div class="loading-content">
      <div class="loading-spinner"></div>
      <p>Loading King Cobra...</p>
    </div>
  `;
  document.body.appendChild(overlay);

  // Remove after content loads
  window.addEventListener('load', () => {
    setTimeout(() => {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 300);
    }, 500);
  });
}

function createSkeletonCard(container) {
  const skeleton = document.createElement('div');
  skeleton.className = 'product-card skeleton-card';
  skeleton.innerHTML = `
    <div class="skeleton skeleton-title"></div>
    <div class="skeleton skeleton-text"></div>
    <div class="skeleton skeleton-button"></div>
  `;
  container.appendChild(skeleton);
  return skeleton;
}

// --- FAVORITES SYSTEM ---
function initFavorites() {
  // Load favorites from localStorage
  const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');

  // Add favorite buttons to product cards
  document.querySelectorAll('.product-card').forEach((card, index) => {
    const favoriteBtn = document.createElement('button');
    favoriteBtn.className = 'favorite-btn';
    favoriteBtn.innerHTML = '❤️';
    favoriteBtn.onclick = (e) => {
      e.stopPropagation();
      toggleFavorite(index);
    };

    if (favorites.includes(index)) {
      favoriteBtn.classList.add('favorited');
    }

    card.appendChild(favoriteBtn);
  });
}

function toggleFavorite(productIndex) {
  const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
  const index = favorites.indexOf(productIndex);

  if (index > -1) {
    favorites.splice(index, 1);
  } else {
    favorites.push(productIndex);
  }

  localStorage.setItem('favorites', JSON.stringify(favorites));

  // Update UI
  const btn = document.querySelectorAll('.favorite-btn')[productIndex];
  btn.classList.toggle('favorited');

  showToast(
    btn.classList.contains('favorited') ? 'Added to favorites!' : 'Removed from favorites',
    'info'
  );
}

function showFavorites() {
  const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
  if (favorites.length === 0) {
    showToast('No favorites yet. Add some products to favorites!', 'info');
    return;
  }

  // Show favorites modal or redirect to favorites page
  showToast(`You have ${favorites.length} favorite products`, 'info');
}

// --- EVENT LISTENERS ---
document.addEventListener("DOMContentLoaded", () => {
  // Load theme on page load
  loadTheme();

  // Show page loading
  showPageLoading();

  // Initialize FAB
  initFAB();

  // Initialize swipe gestures
  initSwipeGestures();

  // Initialize drag and drop
  initDragDrop();

  // Initialize favorites
  initFavorites();

  // Fetch CSRF token
  fetchCsrfToken();

  // This logic ensures dashboard data is fetched only on the dashboard page
  if (window.location.pathname.endsWith("dashboard.html")) {
    fetchDashboardData();
  }

  // Setup form validation for purchase form
  setupFormValidation('purchase-form');

  // This logic handles closing the modal if the user clicks outside of it
  window.onclick = (event) => {
    const modal = document.getElementById("purchase-modal");
    if (modal && event.target == modal) {
      closePurchaseModal();
    }
  };

  // File input change handler
  const fileInput = document.getElementById("screenshot");
  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      const fileText = document.getElementById("file-text");
      const fileName = document.getElementById("file-name");

      if (file) {
        fileText.style.display = "none";
        fileName.style.display = "inline";
        fileName.textContent = file.name;

        // Validate file
        const rules = { required: true, maxSize: 5 * 1024 * 1024 }; // 5MB
        const isValid = file.size <= rules.maxSize;
        fileInput.classList.toggle('invalid', !isValid);

        if (!isValid) {
          showToast('File size must be less than 5MB', 'error');
        }
      } else {
        fileText.style.display = "inline";
        fileName.style.display = "none";
        fileName.textContent = "";
        fileInput.classList.remove('invalid');
      }
    });
  }
});
