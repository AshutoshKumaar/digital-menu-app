import messaging from "@react-native-firebase/messaging";
import { useEffect } from "react";

export function useOrderPush() {
  // Permission request function
  async function requestUserPermission() {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    return enabled;
  }

  useEffect(() => {
    async function setupPush() {
      const permissionGranted = await requestUserPermission();

      if (permissionGranted) {
        // 🔹 Get FCM token
        const token = await messaging().getToken();
        console.log("FCM Token:", token);

        // 🔹 Foreground listener
        const unsubscribeOnMessage = messaging().onMessage(
          async remoteMessage => {
            console.log("📩 Foreground notification:", remoteMessage);
          }
        );

        // 🔹 Background listener
        const unsubscribeOnNotificationOpened = messaging().onNotificationOpenedApp(
          remoteMessage => {
            console.log("📩 Opened from background:", remoteMessage);
          }
        );

        // 🔹 Quit state listener
        messaging()
          .getInitialNotification()
          .then(remoteMessage => {
            if (remoteMessage) {
              console.log("📩 Opened from quit state:", remoteMessage);
            }
          });

        // cleanup
        return () => {
          unsubscribeOnMessage();
          unsubscribeOnNotificationOpened();
        };
      } else {
        console.log("🚫 Notification permission denied");
      }
    }

    setupPush();
  }, []);
}
