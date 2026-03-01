// ===== WALLET MANAGEMENT =====

// Lấy số dư ví
async function getWalletBalance() {
  const user = auth.currentUser;
  if (!user) return 0;

  try {
    const userData = await getUserData(user.uid);
    return userData ? userData.wallet : 0;
  } catch (error) {
    console.error("Lỗi lấy số dư:", error);
    return 0;
  }
}

// Nạp tiền vào ví
async function depositMoney(amount) {
  const user = auth.currentUser;
  if (!user) {
    alert("Vui lòng đăng nhập để nạp tiền!");
    return;
  }

  try {
    // Cập nhật số dư
    await db
      .collection("users")
      .doc(user.uid)
      .update({
        wallet: firebase.firestore.FieldValue.increment(amount),
      });

    // Tạo giao dịch
    await db.collection("transactions").add({
      userId: user.uid,
      type: "deposit",
      amount: amount,
      description: "Nạp tiền vào ví",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    alert("Nạp tiền thành công!");
    loadWalletData();
  } catch (error) {
    console.error("Lỗi nạp tiền:", error);
    alert("Lỗi: " + error.message);
  }
}

// Lấy lịch sử giao dịch
async function getTransactions() {
  const user = auth.currentUser;
  if (!user) return [];

  try {
    const snapshot = await db
      .collection("transactions")
      .where("userId", "==", user.uid)
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const transactions = [];
    snapshot.forEach((doc) => {
      transactions.push({ id: doc.id, ...doc.data() });
    });
    return transactions;
  } catch (error) {
    console.error("Lỗi lấy giao dịch:", error);
    return [];
  }
}

// Hiển thị dữ liệu ví
async function loadWalletData() {
  // Load số dư
  const balance = await getWalletBalance();
  document.getElementById("wallet-balance").textContent = formatPrice(balance);

  // Load lịch sử giao dịch
  const transactions = await getTransactions();
  const transactionList = document.getElementById("transaction-list");
  const emptyState = document.getElementById("empty-transactions");

  if (transactions.length === 0) {
    transactionList.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-receipt"></i>
        <p>Chưa có giao dịch nào</p>
      </div>
    `;
    return;
  }

  let html = "";
  transactions.forEach((trans) => {
    const isDeposit = trans.type === "deposit" || trans.type === "refund";
    const amountClass = isDeposit ? "amount-deposit" : "amount-payment";
    const amountPrefix = isDeposit ? "+" : "-";
    const createdAt = trans.createdAt
      ? new Date(trans.createdAt.toDate()).toLocaleString("vi-VN")
      : "N/A";

    const typeText = {
      deposit: "Nạp tiền",
      payment: "Thanh toán",
      refund: "Hoàn tiền",
    };

    html += `
      <div class="transaction-item">
        <div class="transaction-info">
          <h4>${typeText[trans.type] || trans.type}</h4>
          <p>${trans.description} - ${createdAt}</p>
        </div>
        <div class="transaction-amount ${amountClass}">
          ${amountPrefix}${formatPrice(trans.amount)}
        </div>
      </div>
    `;
  });

  transactionList.innerHTML = html;
}

// Format giá tiền
function formatPrice(price) {
  return new Intl.NumberFormat("vi-VN").format(price) + " đ";
}

// Load dữ liệu khi trang được tải
auth.onAuthStateChanged((user) => {
  if (user) {
    loadWalletData();
  }
});
