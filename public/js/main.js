// --- THEME MANAGEMENT ---
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  // Update theme toggle icon
  const themeIcon = document.getElementById('theme-icon');
  if (themeIcon) {
    themeIcon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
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

// --- NOTIFICATION & MODAL LOGIC ---
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  // Clear existing content and classes
  toast.textContent = message;
  toast.className = "toast";

  // Add type class and show
  toast.classList.add(type, "show");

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

// --- EVENT LISTENERS ---
document.addEventListener("DOMContentLoaded", () => {
  // Load theme on page load
  loadTheme();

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
