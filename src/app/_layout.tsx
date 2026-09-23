import {
  useEffect,
  useRef,
} from "react"

import * as Notifications from "expo-notifications"

import {
  router,
  Stack,
  useRootNavigationState,
} from "expo-router"

import "../../lib/push-notifications"

function openNotificationDestination(
  response: Notifications.NotificationResponse
) {
  const data =
    response.notification.request.content.data

  if (
    data?.type ===
      "certificate_status" ||
    data?.screen ===
      "certificates"
  ) {
    router.push(
      "/certificates"
    )

    return
  }

  if (
    data?.type ===
      "announcement" ||
    data?.screen ===
      "announcements"
  ) {
    router.push(
      "/announcements"
    )
  }
}

export default function RootLayout() {
  const rootNavigationState =
    useRootNavigationState()

  const handledNotificationIdRef =
    useRef<string | null>(
      null
    )

  useEffect(() => {
    if (
      !rootNavigationState?.key
    ) {
      return
    }

    const handleResponse = (
      response:
        Notifications.NotificationResponse
    ) => {
      const notificationId =
        response.notification.request.identifier

      if (
        handledNotificationIdRef.current ===
        notificationId
      ) {
        return
      }

      handledNotificationIdRef.current =
        notificationId

      openNotificationDestination(
        response
      )
    }

    let active =
      true

    void Notifications
      .getLastNotificationResponseAsync()
      .then(
        (response) => {
          if (
            active &&
            response
          ) {
            handleResponse(
              response
            )
          }
        }
      )

    const subscription =
      Notifications
        .addNotificationResponseReceivedListener(
          handleResponse
        )

    return () => {
      active =
        false

      subscription.remove()
    }
  }, [
    rootNavigationState?.key,
  ])

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="index"
      />

      <Stack.Screen
        name="(tabs)"
      />

      <Stack.Screen
        name="new-certificate-request"
        options={{
          presentation: "card",
        }}
      />
    </Stack>
  )
}
