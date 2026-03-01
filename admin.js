requireAuth();

auth.onAuthStateChanged(async user => {
  const userDoc = await db.collection("users").doc(user.uid).get();
  if (userDoc.data().role !== "admin") {
    alert("Bạn không có quyền truy cập!");
    window.location.href = "index.html";
  }
});

async function loadRevenueChart() {
  const snapshot = await db.collection("orders").get();
  let totalRevenue = 0;
  snapshot.forEach(doc => {
    totalRevenue += doc.data().price;
  });

  new Chart(document.getElementById("revenueChart"), {
    type: 'bar',
    data: {
      labels: ["Doanh thu"],
      datasets: [{
        label: "VND",
        data: [totalRevenue],
        backgroundColor: "#C21833"
      }]
    }
  });
}