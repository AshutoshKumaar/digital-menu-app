import { auth, db } from "@/firebase";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { onAuthStateChanged } from "firebase/auth";
import { arrayUnion, doc, setDoc, updateDoc } from "firebase/firestore";
import { useEffect } from "react";

export function useOrderPush() {
  useEffect(() => {
    const handleAuthStateChange = async (user : any) => {
      // If no user is logged in, we have nothing to do.
      if (!user) {
        console.log("User logged out, not registering token.");
        return;
      }

      // We only want to run this on a physical device.
      if (!Device.isDevice) {
        console.log("🚫 Not a physical device, push notifications disabled.");
        return;
      }

      let token;
      try {
        // First, check if permission has already been granted.
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        // If not, request it from the user.
        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        // If permission is still not granted, log an error and exit.
        if (finalStatus !== "granted") {
          console.log("🚫 Notification permission not granted!");
          return;
        }

        // Get the Expo push token for this device.
        token = (await Notifications.getExpoPushTokenAsync()).data;
        console.log("📱 Expo Push Token:", token);
      } catch (error) {
        console.error("Failed to get Expo Push Token:", error);
        return;
      }

      // If token generation failed, we can't continue.
      if (!token) {
        console.log("🚫 Token generation failed.");
        return;
      }

      // Now, save the token to Firestore.
      try {
        // Try to add the token to the existing array.
        await updateDoc(doc(db, "owners", user.uid), {
          expoPushTokens: arrayUnion(token),
        });
        console.log("✅ Token successfully updated.");
      } catch (e : any) {
        // If the document doesn't exist, create it.
        // The error object for a non-existent document will have a 'not-found' code.
        if (e.code === "not-found") {
          await setDoc(doc(db, "owners", user.uid), {
            expoPushTokens: [token],
          });
          console.log("✅ Owner document created with token.");
        } else {
          // Log any other errors.
          console.error("Error saving token:", e);
        }
      }
    };

    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, handleAuthStateChange);

    // Return the unsubscribe function to clean up the listener when the component unmounts.
    return unsubscribe;
  }, []);
}