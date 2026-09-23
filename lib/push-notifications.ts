import Constants from "expo-constants"
import * as Device from "expo-device"
import * as Notifications from "expo-notifications"

import {
  Platform,
} from "react-native"

import {
  supabase,
} from "./supabase"

Notifications.setNotificationHandler({
  handleNotification:
    async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
})

export async function registerForPushNotificationsAsync() {
  if (
    Platform.OS ===
    "android"
  ) {
    await Notifications.setNotificationChannelAsync(
      "default",
      {
        name:
          "Laoac BMS Notifications",

        importance:
          Notifications
            .AndroidImportance
            .MAX,

        vibrationPattern: [
          0,
          250,
          250,
          250,
        ],

        lightColor:
          "#047857",
      }
    )
  }

  if (!Device.isDevice) {
    throw new Error(
      "Push notifications require a physical device."
    )
  }

  const {
    status:
      existingStatus,
  } =
    await Notifications.getPermissionsAsync()

  let finalStatus =
    existingStatus

  if (
    existingStatus !==
    "granted"
  ) {
    const {
      status,
    } =
      await Notifications.requestPermissionsAsync()

    finalStatus =
      status
  }

  if (
    finalStatus !==
    "granted"
  ) {
    throw new Error(
      "Notification permission was not granted."
    )
  }

  const projectId =
    Constants.expoConfig
      ?.extra?.eas
      ?.projectId ??
    Constants.easConfig
      ?.projectId

  if (!projectId) {
    throw new Error(
      "EAS project ID was not found."
    )
  }

  const pushToken =
    (
      await Notifications.getExpoPushTokenAsync(
        {
          projectId,
        }
      )
    ).data

  console.log(
    "[PUSH] Expo Push Token:",
    pushToken
  )

  if (
    Platform.OS !== "android" &&
    Platform.OS !== "ios"
  ) {
    console.log(
      "[PUSH] Token not saved because this platform is not Android or iOS."
    )

    return pushToken
  }

  const {
    data:
      tokenRecordId,
    error:
      saveTokenError,
  } =
    await supabase.rpc(
      "save_my_push_token",
      {
        p_expo_push_token:
          pushToken,
        p_platform:
          Platform.OS,
      }
    )

  if (saveTokenError) {
    console.error(
      "[PUSH] Failed to save token:",
      saveTokenError
    )

    throw saveTokenError
  }

  console.log(
    "[PUSH] Token saved to Supabase:",
    tokenRecordId
  )

  return pushToken
}

export async function deactivatePushTokenAsync(
  pushToken: string
) {
  if (!pushToken) {
    return
  }

  const {
    error,
  } =
    await supabase.rpc(
      "deactivate_my_push_token",
      {
        p_expo_push_token:
          pushToken,
      }
    )

  if (error) {
    console.error(
      "[PUSH] Failed to deactivate token:",
      error
    )

    throw error
  }

  console.log(
    "[PUSH] Token deactivated."
  )
}
