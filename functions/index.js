const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const fetch = require("node-fetch"); // npm install node-fetch@2

admin.initializeApp();

exports.onOrderCreated = onDocumentCreated("orders/{orderId}", async (event) => {
  const snap = event.data;
  if (!snap) {
    console.log("No data found in event.");
    return null;
  }

  const order = snap.data();
  const ownerId = order.ownerId;
  if (!ownerId) {
    console.log("🚫 ownerId not found in order data.");
    return null;
  }

  // ✅ Get owner's tokens
  const ownerDoc = await admin.firestore().collection("owners").doc(ownerId).get();
  const tokens = (ownerDoc.data()?.expoPushTokens || []).filter(Boolean);

  if (!tokens.length) {
    console.log("⚠️ No valid tokens found for owner:", ownerId);
    return null;
  }

  // ✅ Prepare Notification
  const title = "🛒 New Order Received!";
  const firstItem = order?.orderDetails?.items?.[0]?.name || "New item";
  const body = `${order.fullName || "Customer"} ordered ${firstItem}`;

  const messages = tokens.map((to) => ({
    to,
    sound: "default",
    title,
    body,
    data: {
      type: "NEW_ORDER",
      orderId: event.params.orderId,
    },
    channelId: "orders",
    priority: "high",
  }));

  // ✅ Send to Expo Push API
  try {
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });

    const result = await res.json();
    console.log("📩 Push Response:", result);
    
    // Yahan par aap error handling aur token cleanup kar sakte hain
    // jaise ki agar token invalid hai toh usko Firestore se remove karna
    
  } catch (error) {
    console.error("Error sending push notification:", error);
  }

  return null;
});