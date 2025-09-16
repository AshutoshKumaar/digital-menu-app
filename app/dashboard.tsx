import { useOrderPush } from "@/hooks/useOrderPush";
import { Ionicons } from "@expo/vector-icons"; // icons ke liye
import { useRouter } from "expo-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../firebase"; // apna config import karo

export default function OrdersScreen() {
  useOrderPush(); // 
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    let unsubscribeFirestore = () => {};
    if (user) {
      const ordersQuery = query(
        collection(db, "orders"),
        where("ownerId", "==", user.uid)
      );
      unsubscribeFirestore = onSnapshot(
        ordersQuery,
        (querySnapshot) => {
          const ordersList = querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setOrders(ordersList);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching orders:", error);
          setLoading(false);
        }
      );
    } else {
      setOrders([]);
      setLoading(false);
    }

    return () => {
      unsubscribeAuth();
      unsubscribeFirestore();
    };
  }, [user]);

  // ✅ Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/"); // logout ke baad login page par bhej do
    } catch (error) {
      Alert.alert("Error", "Logout failed. Try again!");
    }
  };

  // ✅ Update order status
  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const orderRef = doc(db, "orders", orderId);
      await updateDoc(orderRef, { status });
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  // ✅ Delete order
  const confirmDelete = async () => {
    if (!orderToDelete) return;
    try {
      const orderRef = doc(db, "orders", orderToDelete);
      await deleteDoc(orderRef);
      setOrderToDelete(null);
      setShowDeleteModal(false);
    } catch (error) {
      console.error("Error deleting order:", error);
    }
  };

  // ✅ Phone call
  const makePhoneCall = (phone: string) => {
    if (!phone) {
      Alert.alert("Error", "Phone number not available");
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  // ✅ WhatsApp
  const sendWhatsAppMessage = (phone: string, message: string) => {
    if (!phone) {
      Alert.alert("Error", "Phone number not available");
      return;
    }
    const url = `whatsapp://send?phone=${phone}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "WhatsApp not installed on your device");
    });
  };

  const sortedOrders = [...orders].sort((a, b) => {
    const orderPriority = (status: string) => (status === "cancelled" ? 1 : 0);
    const priorityDiff = orderPriority(a.status) - orderPriority(b.status);
    if (priorityDiff !== 0) return priorityDiff;

    const timeA = a.createdAt?.toMillis
      ? a.createdAt.toMillis()
      : new Date(a.createdAt).getTime();
    const timeB = b.createdAt?.toMillis
      ? b.createdAt.toMillis()
      : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  if (loading) return <ActivityIndicator size="large" color="#007bff" style={{ marginTop: 50 }} />;
  if (!user) return <Text style={styles.loading}>Please login to see your orders.</Text>;

  return (
    <View style={styles.container}>
      {/* ✅ Header with logout */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📦 Orders Dashboard</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>Logged in as: {user.email}</Text>

      {sortedOrders.length === 0 ? (
        <Text style={styles.noOrders}>No orders found.</Text>
      ) : (
        <FlatList
          data={sortedOrders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.field}>👤 {item.fullName || "N/A"}</Text>
              <Text style={styles.field}>📞 {item.mobile || "N/A"}</Text>
              <Text style={styles.field}>
                🛒 {item.orderType === "inside" ? "Table" : "Address"}:{" "}
                {item.orderType === "inside"
                  ? item.tableNumber || "N/A"
                  : item.address || "N/A"}
              </Text>

              {/* Order Items */}
              <View style={styles.itemBox}>
                <Text style={styles.itemTitle}>
                  {item.orderDetails?.items?.[0]?.name || "Item"}
                </Text>
                <Text>Qty: {item.orderDetails?.items?.[0]?.quantity || 0}</Text>
                <Text>Price: ₹{item.orderDetails?.items?.[0]?.totalPrice || 0}</Text>
                <Text>Delivery: ₹{item.orderDetails?.deliveryCharge || 0}</Text>
                <Text style={styles.totalPrice}>
                  Total: ₹{item.orderDetails?.total || 0}
                </Text>
              </View>

              {/* Status Badge */}
              <Text
                style={[
                  styles.status,
                  item.status === "confirmed"
                    ? styles.confirmed
                    : item.status === "cancelled"
                    ? styles.cancelled
                    : styles.pending,
                ]}
              >
                {item.status}
              </Text>

              {/* Action Buttons */}
              <View style={styles.actions}>
                {item.status === "pending" && (
                  <>
                    <TouchableOpacity
                      style={[styles.btn, styles.confirmBtn]}
                      onPress={() => updateOrderStatus(item.id, "confirmed")}
                    >
                      <Text style={styles.btnText}>✅ Confirm</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.btn, styles.cancelBtn]}
                      onPress={() => updateOrderStatus(item.id, "cancelled")}
                    >
                      <Text style={styles.btnText}>❌ Cancel</Text>
                    </TouchableOpacity>
                  </>
                )}

                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#007bff" }]}
                  onPress={() => makePhoneCall(item.mobile)}
                >
                  <Text style={styles.btnText}>📞 Call</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#25D366" }]}
                  onPress={() =>
                    sendWhatsAppMessage(
                      item.mobile,
                      `Hello ${item.fullName}, regarding your order (${item.orderDetails?.items?.[0]?.name || "N/A"}).`
                    )
                  }
                >
                  <Text style={styles.btnText}>💬 WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btn, styles.deleteBtn]}
                  onPress={() => {
                    setOrderToDelete(item.id);
                    setShowDeleteModal(true);
                  }}
                >
                  <Text style={styles.btnText}>🗑 Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalText}>Are you sure to delete this order?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.deleteBtn]}
                onPress={confirmDelete}
              >
                <Text style={styles.btnText}>Yes, Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f1f5f9", paddingTop: 30 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#007bff",
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    elevation: 5,
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "#fff" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ff4757",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  logoutText: { color: "#fff", fontWeight: "bold", marginLeft: 5 },

  subtitle: { textAlign: "center", marginVertical: 10, color: "#555" },
  loading: { textAlign: "center", marginTop: 50, fontSize: 18 },
  noOrders: { textAlign: "center", fontSize: 18, marginTop: 50, color: "#888" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    margin: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  field: { fontSize: 14, marginBottom: 4, color: "#333" },
  itemBox: { backgroundColor: "#f8fafc", padding: 10, borderRadius: 8, marginTop: 8 },
  itemTitle: { fontSize: 16, fontWeight: "bold", color: "#000" },
  totalPrice: { fontSize: 16, fontWeight: "bold", color: "green", marginTop: 4 },

  status: {
    marginTop: 8,
    padding: 6,
    borderRadius: 6,
    textAlign: "center",
    fontWeight: "bold",
    textTransform: "capitalize",
  },
  confirmed: { backgroundColor: "#d4edda", color: "#155724" },
  cancelled: { backgroundColor: "#f8d7da", color: "#721c24" },
  pending: { backgroundColor: "#fff3cd", color: "#856404" },

  actions: { flexDirection: "row", flexWrap: "wrap", marginTop: 10 },
  btn: {
    flexBasis: "30%",
    margin: 5,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  confirmBtn: { backgroundColor: "#28a745" },
  cancelBtn: { backgroundColor: "#dc3545" },
  deleteBtn: { backgroundColor: "#6c757d" },
  btnText: { color: "#fff", fontWeight: "bold", textAlign: "center" },

  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: { backgroundColor: "#fff", padding: 20, borderRadius: 10, width: "80%", alignItems: "center" },
  modalText: { fontSize: 16, marginBottom: 20, color: "#000", textAlign: "center" },
  modalActions: { flexDirection: "row", justifyContent: "space-around", width: "100%", marginTop: 10 },
  modalBtn: { flex: 1, marginHorizontal: 5, paddingVertical: 12, borderRadius: 8, alignItems: "center" },
});
