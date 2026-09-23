import "react-native-url-polyfill/auto"

import { createClient } from "@supabase/supabase-js"

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL

const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase environment variables"
  )
}

const webStorage = {
  getItem: async (
    key: string
  ) => {
    if (
      typeof window === "undefined"
    ) {
      return null
    }

    return window.localStorage.getItem(
      key
    )
  },

  setItem: async (
    key: string,
    value: string
  ) => {
    if (
      typeof window === "undefined"
    ) {
      return
    }

    window.localStorage.setItem(
      key,
      value
    )
  },

  removeItem: async (
    key: string
  ) => {
    if (
      typeof window === "undefined"
    ) {
      return
    }

    window.localStorage.removeItem(
      key
    )
  },
}

export const supabase =
  createClient(
    supabaseUrl,
    supabaseKey,
    {
      auth: {
        storage: webStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    }
  )