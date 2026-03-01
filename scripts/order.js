// ===== ORDER MANAGEMENT =====

// Lấy danh sách đơn hàng của user hiện tại
async function getMyOrders() {
  const user = auth.currentUser;
  if (!user) return [];

  try {
    const snapshot = await db
      .collection("orders")
      .where("userId", "==", user.uid)
      .orderBy("createdAt", "desc")
      .get();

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

// Tạo đơn hàng mới
async function createOrder(items, totalAmount) {
  const user = auth.currentUser;
  if (!user) {
    alert("Vui lòng đăng nhập để đặt hàng!");
    return null;
  }

  try {
    // Kiểm tra số dư ví
    const userData = await getUserData(user.uid);
    if (userData.wallet < totalAmount) {
      alert("Số dư ví không đủ! Vui lòng nạp thêm tiền.");
      return null;
    }

    // Trừ tiền từ ví
    await db
      .collection("users")
      .doc(user.uid)
      .update({
        wallet: firebase.firestore.FieldValue.increment(-totalAmount),
      });

    // Tạo giao dịch thanh toán
    await db.collection("transactions").add({
      userId: user.uid,
      type: "payment",
      amount: totalAmount,
      description: "Thanh toán đơn hàng",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    // Tạo đơn hàng
    const orderRef = await db.collection("orders").add({
      userId: user.uid,
      items: items,
      totalAmount: totalAmount,
      status: "pending",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    alert("Đặt hàng thành công!");
    return orderRef.id;
  } catch (error) {
    console.error("Lỗi tạo đơn hàng:", error);
    alert("Lỗi: " + error.message);
    return null;
  }
}

// Hủy đơn hàng
async function cancelOrder(orderId) {
  const user = auth.currentUser;
  if (!user) return;

  try {
    const orderDoc = await db.collection("orders").doc(orderId).get();
    const orderData = orderDoc.data();

    if (orderData.status !== "pending") {
      alert("Chỉ có thể hủy đơn hàng đang chờ xác nhận!");
      return;
    }

    // Hoàn tiền vào ví
    await db
      .collection("users")
      .doc(user.uid)
      .update({
        wallet: firebase.firestore.FieldValue.increment(orderData.totalAmount),
      });

    // Tạo giao dịch hoàn tiền
    await db.collection("transactions").add({
      userId: user.uid,
      type: "refund",
      amount: orderData.totalAmount,
      description: "Hoàn tiền đơn hàng #" + orderId.slice(-6),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    // Cập nhật trạng thái đơn hàng
    await db.collection("orders").doc(orderId).update({
      status: "cancelled",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    alert("Đã hủy đơn hàng và hoàn tiền vào ví!");
    loadOrders();
  } catch (error) {
    console.error("Lỗi hủy đơn:", error);
    alert("Lỗi: " + error.message);
  }
}

// Hiển thị danh sách đơn hàng
async function loadOrders() {
  const orderList = document.getElementById("order-list");
  const emptyState = document.getElementById("empty-state");

  const orders = await getMyOrders();

  if (orders.length === 0) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  let html = "";
  orders.forEach((order) => {
    const statusClass = getStatusClass(order.status);
    const statusText = getStatusText(order.status);
    const createdAt = order.createdAt
      ? new Date(order.createdAt.toDate()).toLocaleString("vi-VN")
      : "N/A";

    // Lấy thông tin item đầu tiên để hiển thị
    const firstItem = order.items[0];
    const itemCount = order.items.length;

    html += `
      <div class="order-card">
        <img src="${firstItem.productImage}" alt="${firstItem.productName}" class="order-image" />
        <div class="order-details">
          <h3 class="order-name">${firstItem.productName}${itemCount > 1 ? ` (+${itemCount - 1} sản phẩm khác)` : ""}</h3>
          <p class="order-info"><strong>Tổng tiền:</strong> ${formatPrice(order.totalAmount)}</p>
          <p class="order-info"><strong>Ngày đặt:</strong> ${createdAt}</p>
          <span class="order-status ${statusClass}">Trạng thái: ${statusText}</span>
        </div>
        <div class="order-actions">
          ${order.status === "pending" ? `<button class="btn-cancel" onclick="cancelOrder('${order.id}')">Hủy đơn</button>` : ""}
        </div>
      </div>
    `;
  });

  orderList.innerHTML = html;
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

// Load orders khi trang được tải
auth.onAuthStateChanged((user) => {
  if (user) {
    loadOrders();
  }
});
