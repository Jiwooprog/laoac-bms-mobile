import {
  useEffect,
  useRef,
  useState,
} from "react"

import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"

import {
  router,
  useRootNavigationState,
} from "expo-router"

import {
  supabase,
} from "../../lib/supabase"

// ========================================
// LOGIN SCREEN
// ========================================

export default function LoginScreen() {
  const mountedRef =
    useRef(true)

  const rootNavigationState =
    useRootNavigationState()

  const [
    email,
    setEmail,
  ] = useState("")

  const [
    password,
    setPassword,
  ] = useState("")

  const [
    loading,
    setLoading,
  ] = useState(false)

  const [
    checkingSession,
    setCheckingSession,
  ] = useState(true)

  // ========================================
  // EXISTING SESSION
  // ========================================

  useEffect(() => {
    mountedRef.current =
      true

    return () => {
      mountedRef.current =
        false
    }
  }, [])

  useEffect(() => {
    if (
      !rootNavigationState?.key
    ) {
      return
    }

    void checkExistingSession()
  }, [
    rootNavigationState?.key,
  ])

  async function checkExistingSession() {
    try {
      console.log(
        "[SESSION] Checking existing session..."
      )

      const {
        data: {
          session,
        },
        error: sessionError,
      } =
        await supabase.auth.getSession()

      if (sessionError) {
        console.error(
          "[SESSION] Session error:",
          sessionError
        )

        return
      }

      if (!session) {
        console.log(
          "[SESSION] No existing session"
        )

        return
      }

      console.log(
        "[SESSION] Existing session found"
      )

      const {
        data: role,
        error: roleError,
      } =
        await supabase.rpc(
          "get_my_role"
        )

      console.log(
        "[SESSION] Role result:",
        {
          role,
          error:
            roleError?.message ??
            null,
        }
      )

      if (roleError) {
        console.error(
          "[SESSION] Role error:",
          roleError
        )

        await supabase.auth.signOut()

        return
      }

      if (role === "resident") {
        console.log(
          "[SESSION] Resident session confirmed"
        )

        router.replace(
          "/dashboard"
        )

        return
      }

      console.log(
        "[SESSION] Non-resident session. Signing out..."
      )

      await supabase.auth.signOut()
    } catch (error) {
      console.error(
        "[SESSION] Unexpected error:",
        error
      )
    } finally {
      if (
        mountedRef.current
      ) {
        setCheckingSession(
          false
        )
      }
    }
  }

  // ========================================
  // LOGIN
  // ========================================

  async function handleLogin() {
    const cleanEmail =
      email.trim()

    if (
      !cleanEmail ||
      !password
    ) {
      Alert.alert(
        "Missing information",
        "Enter your email and password."
      )

      return
    }

    try {
      if (
        mountedRef.current
      ) {
        setLoading(true)
      }

      console.log(
        "[LOGIN] Starting sign in..."
      )

      const {
        data: authData,
        error: signInError,
      } =
        await supabase.auth.signInWithPassword(
          {
            email: cleanEmail,
            password,
          }
        )

      console.log(
        "[LOGIN] Sign in finished",
        {
          hasUser:
            Boolean(
              authData.user
            ),

          hasSession:
            Boolean(
              authData.session
            ),

          error:
            signInError?.message ??
            null,
        }
      )

      if (signInError) {
        throw signInError
      }

      if (
        !authData.user ||
        !authData.session
      ) {
        throw new Error(
          "No authentication session was returned."
        )
      }

      console.log(
        "[LOGIN] Checking role..."
      )

      const {
        data: role,
        error: roleError,
      } =
        await supabase.rpc(
          "get_my_role"
        )

      console.log(
        "[LOGIN] Role result",
        {
          role,

          error:
            roleError?.message ??
            null,
        }
      )

      if (roleError) {
        throw roleError
      }

      if (role !== "resident") {
        console.log(
          "[LOGIN] Non-resident account"
        )

        await supabase.auth.signOut()

        Alert.alert(
          "Resident access only",
          "This mobile app is only available to resident accounts."
        )

        return
      }

      console.log(
        "[LOGIN] Resident confirmed"
      )

      router.replace(
        "/dashboard"
      )
    } catch (error) {
      console.error(
        "[LOGIN] Failed:",
        error
      )

      Alert.alert(
        "Unable to sign in",
        error instanceof Error
          ? error.message
          : "Please check your credentials and try again."
      )
    } finally {
      console.log(
        "[LOGIN] Finished"
      )

      if (
        mountedRef.current
      ) {
        setLoading(false)
      }
    }
  }

  // ========================================
  // SESSION LOADING
  // ========================================

  if (checkingSession) {
    return (
      <SafeAreaView
        style={
          styles.loadingScreen
        }
      >
        <ActivityIndicator
          size="large"
          color="#047857"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Checking account...
        </Text>
      </SafeAreaView>
    )
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <SafeAreaView
      style={
        styles.screen
      }
    >
      <KeyboardAvoidingView
        style={
          styles.keyboardView
        }
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <View
          style={
            styles.container
          }
        >
          {/* ========================================
              BRAND
          ======================================== */}

          <View
            style={
              styles.brand
            }
          >
            <Image
              source={
                require(
                  "../../assets/images/barangay-logo.png"
                )
              }
              resizeMode="contain"
              style={
                styles.logo
              }
            />

            <Text
              style={
                styles.brandLabel
              }
            >
              LAOAC BARANGAY
            </Text>

            <Text
              style={
                styles.title
              }
            >
              Resident Portal
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              Sign in to access your barangay information, certificates, and announcements.
            </Text>
          </View>

          {/* ========================================
              LOGIN CARD
          ======================================== */}

          <View
            style={
              styles.card
            }
          >
            <Text
              style={
                styles.cardTitle
              }
            >
              Welcome back
            </Text>

            <Text
              style={
                styles.cardSubtitle
              }
            >
              Enter your resident account credentials.
            </Text>

            {/* EMAIL */}

            <View
              style={
                styles.field
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Email
              </Text>

              <TextInput
                value={email}
                onChangeText={
                  setEmail
                }
                placeholder="resident@email.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={
                  !loading
                }
                style={
                  styles.input
                }
              />
            </View>

            {/* PASSWORD */}

            <View
              style={
                styles.field
              }
            >
              <Text
                style={
                  styles.label
                }
              >
                Password
              </Text>

              <TextInput
                value={password}
                onChangeText={
                  setPassword
                }
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={
                  !loading
                }
                onSubmitEditing={() => {
                  void handleLogin()
                }}
                style={
                  styles.input
                }
              />
            </View>

            {/* SIGN IN */}

            <Pressable
              onPress={() => {
                void handleLogin()
              }}
              disabled={
                loading
              }
              style={({ pressed }) => [
                styles.button,

                pressed &&
                  !loading &&
                  styles.buttonPressed,

                loading &&
                  styles.buttonDisabled,
              ]}
            >
              {loading ? (
                <View
                  style={
                    styles.buttonLoading
                  }
                >
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.buttonText
                    }
                  >
                    Signing in...
                  </Text>
                </View>
              ) : (
                <Text
                  style={
                    styles.buttonText
                  }
                >
                  Sign In
                </Text>
              )}
            </Pressable>
          </View>

          {/* ========================================
              FOOTER
          ======================================== */}

          <Text
            style={
              styles.footer
            }
          >
            Laoac Barangay Management System
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

// ========================================
// STYLES
// ========================================

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },

    keyboardView: {
      flex: 1,
    },

    loadingScreen: {
      flex: 1,
      alignItems: "center",
      justifyContent:
        "center",
      backgroundColor:
        "#F8FAFC",
    },

    loadingText: {
      marginTop: 12,
      color: "#64748B",
      fontSize: 14,
    },

    container: {
      flex: 1,
      justifyContent:
        "center",
      paddingHorizontal: 24,
      paddingVertical: 32,
    },

    brand: {
      alignItems: "center",
      marginBottom: 28,
    },

    logo: {
      width: 76,
      height: 76,
      marginBottom: 16,
    },

    brandLabel: {
      color: "#047857",
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 2,
    },

    title: {
      marginTop: 6,
      color: "#0F172A",
      fontSize: 30,
      fontWeight: "700",
    },

    subtitle: {
      marginTop: 8,
      maxWidth: 380,
      color: "#64748B",
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
    },

    card: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
      padding: 22,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 20,
      backgroundColor: "#FFFFFF",
    },

    cardTitle: {
      color: "#0F172A",
      fontSize: 20,
      fontWeight: "700",
    },

    cardSubtitle: {
      marginTop: 4,
      marginBottom: 22,
      color: "#64748B",
      fontSize: 13,
    },

    field: {
      marginBottom: 16,
    },

    label: {
      marginBottom: 7,
      color: "#334155",
      fontSize: 13,
      fontWeight: "600",
    },

    input: {
      height: 50,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: "#CBD5E1",
      borderRadius: 12,
      backgroundColor: "#FFFFFF",
      color: "#0F172A",
      fontSize: 15,
    },

    button: {
      height: 50,
      alignItems: "center",
      justifyContent:
        "center",
      marginTop: 4,
      borderRadius: 12,
      backgroundColor: "#047857",
    },

    buttonPressed: {
      backgroundColor:
        "#065F46",
    },

    buttonDisabled: {
      opacity: 0.75,
    },

    buttonLoading: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },

    buttonText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "700",
    },

    footer: {
      marginTop: 24,
      color: "#94A3B8",
      fontSize: 12,
      textAlign: "center",
    },
  })