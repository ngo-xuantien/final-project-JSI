// ===== ADMIN ORDER MANAGEMENT =====

// Lấy tất cả đơn hàng (Admin)
async function getAllOrders(statusFilter = "all") {
  try {
    let query = db.collection("orders").orderBy("createdAt", "desc");

    if (statusFilter !== "all") {
      query = db
        .collection("orders")
        .where("status", "==", statusFilter)
        .orderBy("createdAt", "desc");
    }

    const snapshot = await query.get();
    const orders = [];
    snapshot.forEach((doc) => {
      orders.push({ id: doc.id, ...doc.data() });
    });
    return orders;
  } catch (error) {
    console.error("Lỗi lấy đơn hàng:", error);
    return [];
  }
}

// Xác nhận đơn hàng
async function confirmOrder(orderId) {
  try {
    await db.collection("orders").doc(orderId).update({
      status: "confirmed",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    alert("Đã xác nhận đơn hàng!");
    loadAdminOrders(getCurrentFilter());
    loadStats();
  } catch (error) {
    console.error("Lỗi xác nhận đơn:", error);
    alert("Lỗi: " + error.message);
  }
}

// Hoàn thành đơn hàng
async function completeOrder(orderId) {
  try {
    await db.collection("orders").doc(orderId).update({
      status: "completed",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    alert("Đã hoàn thành đơn hàng!");
    loadAdminOrders(getCurrentFilter());
    loadStats();
  } catch (error) {
    console.error("Lỗi hoàn thành đơn:", error);
    alert("Lỗi: " + error.message);
  }
}

// Hủy đơn hàng (Admin)
async function adminCancelOrder(orderId) {
  try {
    const orderDoc = await db.collection("orders").doc(orderId).get();
    const orderData = orderDoc.data();

    // Hoàn tiền cho user
    await db
      .collection("users")
      .doc(orderData.userId)
      .update({
        wallet: firebase.firestore.FieldValue.increment(orderData.totalAmount),
      });

    // Tạo giao dịch hoàn tiền
    await db.collection("transactions").add({
      userId: orderData.userId,
      type: "refund",
      amount: orderData.totalAmount,
      description: "Admin hoàn tiền đơn hàng #" + orderId.slice(-6),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    // Cập nhật trạng thái
    await db.collection("orders").doc(orderId).update({
      status: "cancelled",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    alert("Đã hủy đơn và hoàn tiền cho khách!");
    loadAdminOrders(getCurrentFilter());
    loadStats();
  } catch (error) {
    console.error("Lỗi hủy đơn:", error);
    alert("Lỗi: " + error.message);
  }
}

// Hiển thị đơn hàng (Admin)
async function loadAdminOrders(statusFilter = "pending") {
  const orderList = document.getElementById("admin-order-list");
  const orders = await getAllOrders(statusFilter);

  if (orders.length === 0) {
    orderList.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-clipboard-list"></i>
        <p>Không có đơn hàng nào</p>
      </div>
    `;
    return;
  }

  let html = "";
  for (const order of orders) {
    const statusClass = getStatusClass(order.status);
    const statusText = getStatusText(order.status);
    const createdAt = order.createdAt
      ? new Date(order.createdAt.toDate()).toLocaleString("vi-VN")
      : "N/A";

    // Lấy thông tin user
    const userData = await getUserDataById(order.userId);
    const userName = userData ? userData.displayName || userData.email : "N/A";

    const firstItem = order.items[0];
    const itemCount = order.items.length;

    html += `
      <div class="order-card">
        <img src="${firstItem.productImage}" alt="${firstItem.productName}" class="order-image" />
        <div class="order-details">
          <h3 class="order-name">${firstItem.productName}${itemCount > 1 ? ` (+${itemCount - 1} sản phẩm khác)` : ""}</h3>
          <p class="order-info"><strong>Khách hàng:</strong> ${userName}</p>
          <p class="order-info"><strong>Tổng tiền:</strong> ${formatPrice(order.totalAmount)}</p>
          <p class="order-info"><strong>Ngày đặt:</strong> ${createdAt}</p>
          <span class="order-status ${statusClass}">${statusText}</span>
        </div>
        <div class="order-actions">
          ${order.status === "pending" ? `<button class="btn-confirm" onclick="confirmOrder('${order.id}')">Xác nhận</button>` : ""}
          ${order.status === "confirmed" ? `<button class="btn-complete" onclick="completeOrder('${order.id}')">Hoàn thành</button>` : ""}
          ${order.status !== "cancelled" && order.status !== "completed" ? `<button class="btn-cancel" onclick="adminCancelOrder('${order.id}')">Hủy đơn</button>` : ""}
        </div>
      </div>
    `;
  }

  orderList.innerHTML = html;
}

// Lấy thông tin user theo ID
async function getUserDataById(userId) {
  try {
    const doc = await db.collection("users").doc(userId).get();
    return doc.exists ? doc.data() : null;
  } catch (error) {
    return null;
  }
}

// Load thống kê
async function loadStats() {
  const allOrders = await getAllOrders("all");

  const stats = {
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  };

  allOrders.forEach((order) => {
    if (stats.hasOwnProperty(order.status)) {
      stats[order.status]++;
    }
  });

  document.getElementById("stat-pending").textContent = stats.pending;
  document.getElementById("stat-confirmed").textContent = stats.confirmed;
  document.getElementById("stat-completed").textContent = stats.completed;
  document.getElementById("stat-cancelled").textContent = stats.cancelled;
}

// Lấy filter hiện tại
function getCurrentFilter() {
  const activeTab = document.querySelector(".tab-btn.active");
  return activeTab ? activeTab.dataset.status : "pending";
}

// Helper functions
function getStatusClass(status) {
  const classes = {
    pending: "status-pending",
    confirmed: "status-confirmed",
    completed: "status-completed",
    cancelled: "status-cancelled",
  };
  return classes[status] || "status-pending";
}

function getStatusText(status) {
  const texts = {
    pending: "Chờ xác nhận",
    confirmed: "Đã xác nhận",
    completed: "Đã hoàn thành",
    cancelled: "Đã hủy",
  };
  return texts[status] || "Không xác định";
}

function formatPrice(price) {
  return new Intl.NumberFormat("vi-VN").format(price) + " đ";
}

// Load data khi trang được tải
auth.onAuthStateChanged(async (user) => {
  if (user) {
    const admin = await isAdmin(user.uid);
    if (admin) {
      loadStats();
      loadAdminOrders("pending");
    }
  }
});
