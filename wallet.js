async function redeemVoucher() {
  const user = auth.currentUser;
  const userRef = db.collection("users").doc(user.uid);
  const userDoc = await userRef.get();
  const userData = userDoc.data();

  if (userData.rewardPoints < 100) {
    alert("Cần 100 điểm để đổi voucher!");
    return;
  }

  await userRef.update({
    rewardPoints: firebase.firestore.FieldValue.increment(-100)
  });

  await db.collection("vouchers").add({
    userId: user.uid,
    value: 50000,
    status: "unused",
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  alert("Đổi voucher thành công!");
}