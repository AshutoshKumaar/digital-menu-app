const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const fetch = require("node-fetch"); // npm i node-fetch@2

admin.initializeApp();

exports.onOrderCreated = onDocumentCreated("orders/{orderId}", async (event) => {
  const snap = event.data;
  if (!snap) return null;

  const order = snap.data();
  const vendorId = order.ownerId;
  if (!vendorId) return null;

  const vendorDoc = await admin.firestore().collection("vendors").doc(vendorId).get();
  const tokens = (vendorDoc.data()?.expoPushTokens || []).filter(Boolean);
  if (!tokens.length) return null;

  const title = "New Order";
  const itemName = order?.orderDetails?.items?.[0]?.name || "New item";
  const body = `${order.fullName || "Customer"} ordered ${itemName}`;

  const messages = tokens.map((to) => ({
    to,
    sound: "mysound.wav", // must match app.json + channel
    title,
    body,
    data: { type: "NEW_ORDER", orderId: event.params.orderId },
    channelId: "orders",
    priority: "high",
  }));

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(messages),
  });

  return null;
});
