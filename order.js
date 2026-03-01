requireAuth();

async function placeOrder(productName, price, image) {
  const user = auth.currentUser;
  const userRef = db.collection("users").doc(user.uid);
  const userDoc = await userRef.get();
  const userData = userDoc.data();

  if (userData.wallet < price) {
    alert("Ví không đủ tiền!");
    return;
  }

  const rewardEarned = Math.floor(price / 10000);

  await userRef.update({
    wallet: firebase.firestore.FieldValue.increment(-price),
    rewardPoints: firebase.firestore.FieldValue.increment(rewardEarned)
  });

  await db.collection("orders").add({
    userId: user.uid,
    productName,
    price,
    image,
    status: "pending",
    rewardEarned,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  alert(`Đặt hàng thành công! +${rewardEarned} điểm`);
}