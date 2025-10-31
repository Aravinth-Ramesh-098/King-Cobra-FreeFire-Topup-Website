// --- Page Initializer ---
document.addEventListener("DOMContentLoaded", () => {
  const page = window.location.pathname;
  const token = sessionStorage.getItem("adminToken");

  if (!token && !page.endsWith("/admin/") && !page.endsWith("index.html")) {
    window.location.href = "/admin/";
    return;
  }

  if (page.endsWith("dashboard.html")) fetchPendingOrders();
  if (page.endsWith("analytics.html")) fetchAnalyticsData();
  if (page.endsWith("users.html")) fetchAllUsers();
});

// --- Reusable Functions ---
function showToast(message, type = "") {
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

function adminLogout() {
  sessionStorage.removeItem("adminToken");
  window.location.href = "/admin/";
}

// --- Admin Login ---
async function adminLogin() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    sessionStorage.setItem("adminToken", data.token);
    window.location.href = "/admin/dashboard.html";
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
  }
}

// --- Pending Orders Page ---
// --- (Keep all other functions the same: showToast, adminLogin, etc.) ---

async function fetchPendingOrders() {
  const token = sessionStorage.getItem("adminToken");
  const ordersBody = document.getElementById("orders-body");
  const loader = document.getElementById("admin-loader");
  loader.style.display = "block";
  ordersBody.innerHTML = "";
  try {
    const response = await fetch("/api/admin/pending-orders", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    if (data.orders.length === 0) {
      ordersBody.innerHTML =
        '<tr><td colspan="7" data-label="Status">No pending orders found.</td></tr>';
      return;
    }
    data.orders.forEach((order) => {
      const row = `
                <tr>
                    <td data-label="Date">${new Date(
                      order.createdAt
                    ).toLocaleString()}</td>
                    <td data-label="Username">${order.userId.name}</td>
                    <td data-label="User Phone">${order.userId.phone}</td>
                    <td data-label="Product">${order.productName} (₹${
        order.amount
      })</td>
                    <td data-label="FF UID">${order.userFreeFireUid}</td>
                    <td data-label="Screenshot"><button class="btn" onclick="viewScreenshot('${order.screenshotUrl}', '${order.productName}', '${order.userId.name}')">View</button></td>
                    <td data-label="Actions">
                        <button class="btn btn-success" onclick="processOrder('${
                          order._id
                        }', 'approve')">Complete</button>
                        <button class="btn btn-danger" onclick="processOrder('${
                          order._id
                        }', 'reject')">Reject</button>
                    </td>
                </tr>`;
      ordersBody.innerHTML += row;
    });
  } catch (error) {
    ordersBody.innerHTML = `<tr><td colspan="7" data-label="Error">${error.message}</td></tr>`;
  } finally {
    loader.style.display = "none";
  }
}

// --- (The rest of your admin.js file remains the same) ---
async function processOrder(orderId, action) {
  if (!confirm(`Are you sure you want to ${action.toUpperCase()} this order?`))
    return;
  const token = sessionStorage.getItem("adminToken");
  const url = `/api/admin/${action}-order/${orderId}`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    showToast(`Order ${action}ed successfully!`, "success");
    fetchPendingOrders();
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
  }
}

// --- Analytics Page ---
let salesChart = null;
async function fetchAnalyticsData() {
  const token = sessionStorage.getItem("adminToken");
  try {
    const response = await fetch("/api/admin/analytics", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);

    // Populate KPIs
    document.getElementById(
      "total-revenue"
    ).textContent = `₹${data.totalRevenue.toFixed(2)}`;
    document.getElementById("approved-orders").textContent =
      data.orderStats.approved || 0;
    document.getElementById("pending-orders").textContent =
      data.orderStats.pending || 0;
    document.getElementById("new-users").textContent = data.newUsers;

    // Populate Top Products
    const topProductsBody = document.getElementById("top-products-body");
    topProductsBody.innerHTML = "";
    data.topProducts.forEach((product) => {
      topProductsBody.innerHTML += `<tr><td>${product._id}</td><td>${product.count}</td></tr>`;
    });

    // Render Sales Chart
    const ctx = document.getElementById("salesChart").getContext("2d");
    const chartData = {
      labels: data.salesOverTime.map((d) => d._id),
      datasets: [
        {
          label: "Daily Revenue (₹)",
          data: data.salesOverTime.map((d) => d.dailySales),
          borderColor: "rgba(159, 80, 255, 1)",
          backgroundColor: "rgba(159, 80, 255, 0.2)",
          fill: true,
          tension: 0.3,
        },
      ],
    };
    if (salesChart) salesChart.destroy();
    salesChart = new Chart(ctx, { type: "line", data: chartData });
  } catch (error) {
    showToast(`Error fetching analytics: ${error.message}`, "error");
  }
}

// --- Users Page ---
let allUsers = []; // Store all users to enable client-side searching
async function fetchAllUsers() {
  const token = sessionStorage.getItem("adminToken");
  const usersBody = document.getElementById("users-body");
  usersBody.innerHTML = '<tr><td colspan="4">Loading...</td></tr>';
  try {
    const response = await fetch("/api/admin/users", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    allUsers = data;
    renderUsers(allUsers);
  } catch (error) {
    usersBody.innerHTML = `<tr><td colspan="4">Error: ${error.message}</td></tr>`;
  }
}

function renderUsers(users) {
  const usersBody = document.getElementById("users-body");
  usersBody.innerHTML = "";
  if (users.length === 0) {
    usersBody.innerHTML = '<tr><td colspan="4">No users found.</td></tr>';
    return;
  }
  users.forEach((user) => {
    const row = `
            <tr data-id="${user._id}">
                <td>${user.name}</td>
                <td>${user.phone}</td>
                <td>${new Date(user.createdAt).toLocaleDateString()}</td>
                <td><button class="btn" onclick="viewUserDetails('${
                  user._id
                }')">View History</button></td>
            </tr>`;
    usersBody.innerHTML += row;
  });
}

function filterUsers() {
  const query = document.getElementById("user-search").value.toLowerCase();
  const filteredUsers = allUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(query) || user.phone.includes(query)
  );
  renderUsers(filteredUsers);
}

async function viewUserDetails(userId) {
  const token = sessionStorage.getItem("adminToken");
  const modal = document.getElementById("user-details-modal");
  const ordersDiv = document.getElementById("modal-user-orders");
  ordersDiv.innerHTML = '<div class="loader" style="display:block;"></div>';
  modal.style.display = "block";

  try {
    const response = await fetch(`/api/admin/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);

    document.getElementById(
      "modal-user-name"
    ).textContent = `Order History for ${data.user.name}`;

    let ordersHtml = "<h4>No orders found.</h4>";
    if (data.orders.length > 0) {
      ordersHtml =
        "<table><thead><tr><th>Date</th><th>Product</th><th>Status</th></tr></thead><tbody>";
      data.orders.forEach((order) => {
        ordersHtml += `<tr><td>${new Date(
          order.createdAt
        ).toLocaleDateString()}</td><td>${order.productName}</td><td>${
          order.status
        }</td></tr>`;
      });
      ordersHtml += "</tbody></table>";
    }
    ordersDiv.innerHTML = ordersHtml;
  } catch (error) {
    ordersDiv.innerHTML = `<p>Error: ${error.message}</p>`;
  }
}

function closeUserDetailsModal() {
  document.getElementById("user-details-modal").style.display = "none";
}

// --- Screenshot Modal ---
function viewScreenshot(imageUrl, productName, userName) {
  // Create modal if it doesn't exist
  let modal = document.getElementById("screenshot-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "screenshot-modal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-content screenshot-modal-content">
        <span class="close-btn" onclick="closeScreenshotModal()">&times;</span>
        <div class="screenshot-modal-header">
          <h3>Screenshot - ${productName}</h3>
          <p>Customer: ${userName}</p>
        </div>
        <div class="screenshot-container">
          <img id="screenshot-image" src="" alt="Payment Screenshot" style="max-width: 100%; max-height: 100%; object-fit: contain;">
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Close modal when clicking outside
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeScreenshotModal();
      }
    });
  }

  // Set image source and show modal
  document.getElementById("screenshot-image").src = imageUrl;
  modal.style.display = "flex";
}

function closeScreenshotModal() {
  const modal = document.getElementById("screenshot-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

// --- Mobile Menu Toggle ---
function toggleMobileMenu() {
  const overlay = document.getElementById("mobile-menu-overlay");
  const hamburger = document.querySelector(".hamburger-menu");

  if (overlay.classList.contains("active")) {
    overlay.classList.remove("active");
    hamburger.classList.remove("active");
  } else {
    overlay.classList.add("active");
    hamburger.classList.add("active");
  }
}
