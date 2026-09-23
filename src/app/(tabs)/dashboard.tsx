import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"

import {
  router,
} from "expo-router"

import {
  Ionicons,
} from "@expo/vector-icons"

import {
  supabase,
} from "../../../lib/supabase"

import {
  deactivatePushTokenAsync,
  registerForPushNotificationsAsync,
} from "../../../lib/push-notifications"

// ========================================
// TYPES
// ========================================

type ResidentProfile = {
  id: string
  resident_number: string
  first_name: string
  middle_name: string | null
  last_name: string
  suffix: string | null
  residency_status: string

  purok_id: string | null
  household_id: string | null

  puroks?: {
    name?: string | null
  } | null

  households?: {
    household_number?: string | null
  } | null
}

type CertificateRequest = {
  id: string
  request_number: string
  status: string
  requested_at: string | null

  certificate_types?: {
    name?: string | null
  } | null
}

type Announcement = {
  id: string
  title?: string | null
  content?: string | null
  created_at?: string | null
  publish_at?: string | null
  published_at?: string | null
  is_pinned?: boolean | null
}

// ========================================
// HELPERS
// ========================================

function getFullName(
  profile: ResidentProfile
) {
  return [
    profile.first_name,
    profile.middle_name,
    profile.last_name,
    profile.suffix,
  ]
    .filter(Boolean)
    .join(" ")
}

function formatDate(
  value:
    | string
    | null
    | undefined
) {
  if (!value) {
    return "—"
  }

  const date =
    new Date(value)

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—"
  }

  return new Intl.DateTimeFormat(
    "en-PH",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  ).format(date)
}

function getStatusColors(
  status: string
) {
  switch (
    status.toLowerCase()
  ) {
    case "pending":
      return {
        background:
          "#FEF3C7",
        text:
          "#92400E",
      }

    case "approved":
      return {
        background:
          "#DBEAFE",
        text:
          "#1D4ED8",
      }

    case "issued":
      return {
        background:
          "#D1FAE5",
        text:
          "#047857",
      }

    case "rejected":
      return {
        background:
          "#FEE2E2",
        text:
          "#B91C1C",
      }

    case "cancelled":
      return {
        background:
          "#F1F5F9",
        text:
          "#475569",
      }

    default:
      return {
        background:
          "#F1F5F9",
        text:
          "#475569",
      }
  }
}

function getErrorMessage(
  error: unknown
) {
  if (
    error &&
    typeof error === "object" &&
    "message" in error
  ) {
    return String(
      error.message
    )
  }

  return "Unable to load dashboard."
}

// ========================================
// DASHBOARD
// ========================================

export default function DashboardScreen() {
  const pushTokenRef =
    useRef<string | null>(
      null
    )

  const [
    profile,
    setProfile,
  ] =
    useState<ResidentProfile | null>(
      null
    )

  const [
    certificateRequests,
    setCertificateRequests,
  ] =
    useState<
      CertificateRequest[]
    >([])

  const [
    announcements,
    setAnnouncements,
  ] =
    useState<Announcement[]>(
      []
    )

  const [
    loading,
    setLoading,
  ] =
    useState(true)

  const [
    refreshing,
    setRefreshing,
  ] =
    useState(false)

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null
    )

  // ========================================
  // LOAD DASHBOARD
  // ========================================

  const loadDashboard =
    useCallback(
      async (
        isRefresh = false
      ) => {
        try {
          if (isRefresh) {
            setRefreshing(true)
          } else {
            setLoading(true)
          }

          setError(null)

          // ----------------------------------------
          // SESSION
          // ----------------------------------------

          console.log(
            "[DASHBOARD] Checking session..."
          )

          const {
            data: {
              session,
            },
            error:
              sessionError,
          } =
            await supabase.auth.getSession()

          if (sessionError) {
            throw sessionError
          }

          if (!session) {
            console.log(
              "[DASHBOARD] No session"
            )

            router.replace(
              "/"
            )

            return
          }

          console.log(
            "[DASHBOARD] Session found"
          )

          // ----------------------------------------
          // CURRENT RESIDENT ID
          // ----------------------------------------

          console.log(
            "[DASHBOARD] Getting resident ID..."
          )

          const {
            data:
              residentId,
            error:
              residentIdError,
          } =
            await supabase.rpc(
              "current_resident_id"
            )

          if (
            residentIdError
          ) {
            throw residentIdError
          }

          if (!residentId) {
            throw new Error(
              "This account is not linked to a resident record."
            )
          }

          console.log(
            "[DASHBOARD] Resident ID:",
            residentId
          )

          // ----------------------------------------
          // RESIDENT PROFILE
          // ----------------------------------------

          console.log(
            "[DASHBOARD] Loading resident profile..."
          )

          const {
            data:
              profileData,
            error:
              profileError,
          } =
            await supabase
              .from(
                "residents"
              )
              .select(
                `
                id,
                resident_number,
                first_name,
                middle_name,
                last_name,
                suffix,
                residency_status,
                purok_id,
                household_id
                `
              )
              .eq(
                "id",
                residentId
              )
              .single()

          if (
            profileError
          ) {
            throw profileError
          }

          // ----------------------------------------
          // PUROK
          // ----------------------------------------

          let purok:
            | {
                name?: string | null
              }
            | null =
            null

          if (
            profileData.purok_id
          ) {
            console.log(
              "[DASHBOARD] Loading purok..."
            )

            const {
              data:
                purokData,
              error:
                purokError,
            } =
              await supabase
                .from(
                  "puroks"
                )
                .select(
                  "name"
                )
                .eq(
                  "id",
                  profileData.purok_id
                )
                .maybeSingle()

            if (
              purokError
            ) {
              throw purokError
            }

            purok =
              purokData
          }

          // ----------------------------------------
          // HOUSEHOLD
          // ----------------------------------------

          let household:
            | {
                household_number?:
                  | string
                  | null
              }
            | null =
            null

          if (
            profileData.household_id
          ) {
            console.log(
              "[DASHBOARD] Loading household..."
            )

            const {
              data:
                householdData,
              error:
                householdError,
            } =
              await supabase
                .from(
                  "households"
                )
                .select(
                  "household_number"
                )
                .eq(
                  "id",
                  profileData.household_id
                )
                .maybeSingle()

            if (
              householdError
            ) {
              throw householdError
            }

            household =
              householdData
          }

          // ----------------------------------------
          // COMBINE PROFILE
          // ----------------------------------------

          const residentProfile:
            ResidentProfile = {
              ...profileData,

              puroks:
                purok,

              households:
                household,
            }

          setProfile(
            residentProfile
          )

          console.log(
            "[DASHBOARD] Profile loaded"
          )

          // ----------------------------------------
          // CERTIFICATE REQUESTS
          // ----------------------------------------

          console.log(
            "[DASHBOARD] Loading certificates..."
          )

          const {
            data:
              certificateData,
            error:
              certificateError,
          } =
            await supabase
              .from(
                "certificate_requests"
              )
              .select(
                `
                id,
                request_number,
                status,
                requested_at,
                certificate_types (
                  name
                )
                `
              )
              .eq(
                "resident_id",
                residentId
              )
              .order(
                "requested_at",
                {
                  ascending:
                    false,
                }
              )

          if (
            certificateError
          ) {
            throw certificateError
          }

          setCertificateRequests(
            (
              certificateData ??
              []
            ) as CertificateRequest[]
          )

          console.log(
            "[DASHBOARD] Certificates loaded"
          )

          // ----------------------------------------
          // ANNOUNCEMENTS
          // ----------------------------------------

          console.log(
            "[DASHBOARD] Loading announcements..."
          )

          const {
            data:
              announcementData,
            error:
              announcementError,
          } =
            await supabase
              .from(
                "announcements"
              )
              .select("*")
              .order(
                "created_at",
                {
                  ascending:
                    false,
                }
              )
              .limit(3)

          if (
            announcementError
          ) {
            throw announcementError
          }

          setAnnouncements(
            (
              announcementData ??
              []
            ) as Announcement[]
          )

          console.log(
            "[DASHBOARD] Announcements loaded"
          )

          console.log(
            "[DASHBOARD] Load complete"
          )
        } catch (loadError) {
          const message =
            getErrorMessage(
              loadError
            )

          console.error(
            "[DASHBOARD] Failed:",
            JSON.stringify(
              loadError,
              null,
              2
            )
          )

          console.error(
            "[DASHBOARD] Message:",
            message
          )

          setError(
            message
          )
        } finally {
          setLoading(false)
          setRefreshing(false)
        }
      },
      []
    )

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    const registerPushNotifications =
      async () => {
        try {
          const token =
            await registerForPushNotificationsAsync()

          pushTokenRef.current =
            token

          console.log(
            "[DASHBOARD] Push notifications ready:",
            token
          )
        } catch (
          pushError
        ) {
          console.warn(
            "[DASHBOARD] Push registration skipped:",
            pushError
          )
        }
      }

    void registerPushNotifications()
  }, [])

  // ========================================
  // LOGOUT
  // ========================================

  function handleLogout() {
    Alert.alert(
      "Log out?",
      "You will need to sign in again to access the Resident Portal.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log out",
          style: "destructive",
          onPress: async () => {
            try {
              const pushToken =
                pushTokenRef.current

              if (pushToken) {
                try {
                  await deactivatePushTokenAsync(
                    pushToken
                  )

                  pushTokenRef.current =
                    null

                  console.log(
                    "[DASHBOARD] Push token deactivated before logout."
                  )
                } catch (
                  deactivateError
                ) {
                  console.warn(
                    "[DASHBOARD] Push token deactivation failed:",
                    deactivateError
                  )
                }
              }

              const {
                error:
                  signOutError,
              } =
                await supabase.auth.signOut()

              if (signOutError) {
                throw signOutError
              }

              router.replace("/")
            } catch (
              logoutError
            ) {
              console.error(
                "[DASHBOARD] Logout failed:",
                logoutError
              )

              Alert.alert(
                "Unable to log out",
                "Please try again."
              )
            }
          },
        },
      ]
    )
  }

  // ========================================
  // COUNTS
  // ========================================

  const pendingCount =
    certificateRequests.filter(
      (request) =>
        request.status ===
        "pending"
    ).length

  const issuedCount =
    certificateRequests.filter(
      (request) =>
        request.status ===
        "issued"
    ).length

  const recentRequests =
    certificateRequests.slice(
      0,
      3
    )

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loadingScreen
        }
      >
        <Image
          source={
            require(
              "../../../assets/images/barangay-logo.png"
            )
          }
          resizeMode="contain"
          style={
            styles.loadingLogo
          }
        />

        <ActivityIndicator
          size="large"
          color="#047857"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Loading resident dashboard...
        </Text>
      </SafeAreaView>
    )
  }

  // ========================================
  // ERROR
  // ========================================

  if (
    error ||
    !profile
  ) {
    return (
      <SafeAreaView
        style={
          styles.screen
        }
      >
        <View
          style={
            styles.errorContainer
          }
        >
          <Text
            style={
              styles.errorTitle
            }
          >
            Unable to load dashboard
          </Text>

          <Text
            style={
              styles.errorMessage
            }
          >
            {error ??
              "Resident information could not be loaded."}
          </Text>

          <Pressable
            style={
              styles.primaryButton
            }
            onPress={() => {
              void loadDashboard()
            }}
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              Try Again
            </Text>
          </Pressable>

          <Pressable
            style={
              styles.secondaryButton
            }
            onPress={
              handleLogout
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              Logout
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  const fullName =
    getFullName(
      profile
    )

  // ========================================
  // RENDER
  // ========================================

  return (
    <SafeAreaView
      style={
        styles.screen
      }
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={() => {
              void loadDashboard(
                true
              )
            }}
            colors={[
              "#047857",
            ]}
          />
        }
      >
        {/* ========================================
            HEADER
        ======================================== */}

        <View
          style={
            styles.header
          }
        >
          <View
            style={
              styles.headerBrand
            }
          >
            <View
              style={
                styles.logoWrap
              }
            >
              <Image
                source={
                  require(
                    "../../../assets/images/barangay-logo.png"
                  )
                }
                resizeMode="contain"
                style={
                  styles.logo
                }
              />
            </View>

            <View
              style={
                styles.brandText
              }
            >
              <Text
                style={
                  styles.brandLabel
                }
              >
                LAOAC BARANGAY
              </Text>

              <Text
                style={
                  styles.portalLabel
                }
              >
                Resident Portal
              </Text>

              <Text
                style={
                  styles.portalSubtitle
                }
              >
                Official resident services
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log out"
            onPress={
              handleLogout
            }
            style={({ pressed }) => [
              styles.logoutButton,

              pressed &&
                styles.pressed,
            ]}
          >
            <Ionicons
              name="log-out-outline"
              size={17}
              color="#B91C1C"
            />

            <Text
              style={
                styles.logoutText
              }
            >
              Log out
            </Text>
          </Pressable>
        </View>

        {/* ========================================
            WELCOME
        ======================================== */}

        <View
          style={
            styles.welcome
          }
        >
          <Text
            style={
              styles.welcomeLabel
            }
          >
            Welcome back
          </Text>

          <Text
            style={
              styles.name
            }
          >
            {fullName}
          </Text>

          <Text
            style={
              styles.welcomeMessage
            }
          >
            View your barangay information, certificate requests, and announcements.
          </Text>

        </View>

        {/* ========================================
            RESIDENT INFORMATION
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
            Resident Information
          </Text>

          <Text
            style={
              styles.cardSubtitle
            }
          >
            Your registered barangay record.
          </Text>

          <View
            style={
              styles.infoGrid
            }
          >
            <InfoItem
              label="RESIDENT NUMBER"
              value={
                profile.resident_number
              }
            />

            <InfoItem
              label="PUROK"
              value={
                profile
                  .puroks
                  ?.name ??
                "Not assigned"
              }
            />

            <InfoItem
              label="HOUSEHOLD"
              value={
                profile
                  .households
                  ?.household_number ??
                "Not assigned"
              }
            />

            <InfoItem
              label="STATUS"
              value={
                profile.residency_status
              }
            />
          </View>
        </View>

        {/* ========================================
            SUMMARY
        ======================================== */}

        <View
          style={
            styles.summaryGrid
          }
        >
          <SummaryCard
            label="Certificate Requests"
            value={
              certificateRequests.length
            }
            helper="All requests"
          />

          <SummaryCard
            label="Pending"
            value={
              pendingCount
            }
            helper="Awaiting review"
          />

          <SummaryCard
            label="Issued"
            value={
              issuedCount
            }
            helper="Completed"
          />

          <SummaryCard
            label="My Purok"
            value={
              profile
                .puroks
                ?.name ??
              "—"
            }
            helper="Registered area"
          />
        </View>

        {/* ========================================
            RECENT CERTIFICATES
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
            Recent Certificate Requests
          </Text>

          <Text
            style={
              styles.cardSubtitle
            }
          >
            Your latest request activity.
          </Text>

          {recentRequests.length ===
          0 ? (
            <View
              style={
                styles.emptyState
              }
            >
              <Text
                style={
                  styles.emptyTitle
                }
              >
                No certificate requests yet
              </Text>

              <Text
                style={
                  styles.emptyMessage
                }
              >
                Your requests will appear here.
              </Text>
            </View>
          ) : (
            recentRequests.map(
              (
                request,
                index
              ) => {
                const status =
                  getStatusColors(
                    request.status
                  )

                return (
                  <View
                    key={
                      request.id
                    }
                    style={[
                      styles.listRow,

                      index !==
                        recentRequests.length -
                          1 &&
                        styles.listBorder,
                    ]}
                  >
                    <View
                      style={
                        styles.listContent
                      }
                    >
                      <Text
                        style={
                          styles.listTitle
                        }
                      >
                        {request
                          .certificate_types
                          ?.name ??
                          "Certificate"}
                      </Text>

                      <Text
                        style={
                          styles.listMeta
                        }
                      >
                        {
                          request.request_number
                        }
                        {" • "}
                        {formatDate(
                          request.requested_at
                        )}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            status.background,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              status.text,
                          },
                        ]}
                      >
                        {request.status}
                      </Text>
                    </View>
                  </View>
                )
              }
            )
          )}
        </View>

        {/* ========================================
            ANNOUNCEMENTS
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
            Recent Announcements
          </Text>

          <Text
            style={
              styles.cardSubtitle
            }
          >
            Latest barangay notices for you.
          </Text>

          {announcements.length ===
          0 ? (
            <View
              style={
                styles.emptyState
              }
            >
              <Text
                style={
                  styles.emptyTitle
                }
              >
                No announcements
              </Text>

              <Text
                style={
                  styles.emptyMessage
                }
              >
                New barangay announcements will appear here.
              </Text>
            </View>
          ) : (
            announcements.map(
              (
                announcement,
                index
              ) => (
                <View
                  key={
                    announcement.id
                  }
                  style={[
                    styles.announcement,

                    index !==
                      announcements.length -
                        1 &&
                      styles.listBorder,
                  ]}
                >
                  <View
                    style={
                      styles.announcementHeader
                    }
                  >
                    <Text
                      style={
                        styles.listTitle
                      }
                    >
                      {announcement.title ??
                        "Barangay Announcement"}
                    </Text>

                    {announcement.is_pinned && (
                      <View
                        style={
                          styles.pinnedBadge
                        }
                      >
                        <Text
                          style={
                            styles.pinnedText
                          }
                        >
                          PINNED
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text
                    numberOfLines={
                      2
                    }
                    style={
                      styles.announcementContent
                    }
                  >
                    {announcement.content ??
                      "No details provided."}
                  </Text>

                  <Text
                    style={
                      styles.listMeta
                    }
                  >
                    {formatDate(
                      announcement.publish_at ??
                        announcement.published_at ??
                        announcement.created_at
                    )}
                  </Text>
                </View>
              )
            )
          )}
        </View>

        <Text
          style={
            styles.footer
          }
        >
          Laoac Barangay Management System
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

// ========================================
// SMALL COMPONENTS
// ========================================

function InfoItem({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <View
      style={
        styles.infoItem
      }
    >
      <Text
        style={
          styles.infoLabel
        }
      >
        {label}
      </Text>

      <Text
        style={
          styles.infoValue
        }
      >
        {value}
      </Text>
    </View>
  )
}

function SummaryCard({
  label,
  value,
  helper,
}: {
  label: string
  value:
    | string
    | number
  helper: string
}) {
  return (
    <View
      style={
        styles.summaryCard
      }
    >
      <Text
        style={
          styles.summaryLabel
        }
      >
        {label}
      </Text>

      <Text
        style={
          styles.summaryValue
        }
      >
        {value}
      </Text>

      <Text
        style={
          styles.summaryHelper
        }
      >
        {helper}
      </Text>
    </View>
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

    content: {
      padding: 18,
      paddingBottom: 40,
    },

    loadingScreen: {
      flex: 1,
      alignItems: "center",
      justifyContent:
        "center",
      backgroundColor:
        "#F8FAFC",
    },

    loadingLogo: {
      width: 70,
      height: 70,
      marginBottom: 20,
    },

    loadingText: {
      marginTop: 14,
      color: "#64748B",
      fontSize: 14,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      gap: 12,
      marginBottom: 22,
      padding: 12,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
      shadowColor: "#0F172A",
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },

    headerBrand: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      minWidth: 0,
    },

    logoWrap: {
      width: 50,
      height: 50,
      alignItems: "center",
      justifyContent:
        "center",
      borderWidth: 1,
      borderColor: "#A7F3D0",
      borderRadius: 15,
      backgroundColor:
        "#ECFDF5",
    },

    logo: {
      width: 40,
      height: 40,
    },

    brandText: {
      flex: 1,
      minWidth: 0,
    },

    brandLabel: {
      color: "#047857",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.45,
    },

    portalLabel: {
      marginTop: 2,
      color: "#0F172A",
      fontSize: 15,
      fontWeight: "800",
    },

    portalSubtitle: {
      marginTop: 2,
      color: "#94A3B8",
      fontSize: 10,
      fontWeight: "600",
    },

    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: "#FECACA",
      borderRadius: 11,
      backgroundColor:
        "#FEF2F2",
    },

    logoutText: {
      color: "#B91C1C",
      fontSize: 12,
      fontWeight: "700",
    },

    pressed: {
      opacity: 0.7,
    },

    welcome: {
      marginBottom: 20,
    },

    welcomeLabel: {
      color: "#047857",
      fontSize: 12,
      fontWeight: "700",
      textTransform:
        "uppercase",
      letterSpacing: 1.4,
    },

    name: {
      marginTop: 4,
      color: "#0F172A",
      fontSize: 28,
      fontWeight: "700",
    },

    welcomeMessage: {
      marginTop: 6,
      color: "#64748B",
      fontSize: 14,
      lineHeight: 21,
    },

    card: {
      marginBottom: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
    },

    cardTitle: {
      color: "#0F172A",
      fontSize: 16,
      fontWeight: "700",
    },

    cardSubtitle: {
      marginTop: 3,
      marginBottom: 16,
      color: "#64748B",
      fontSize: 12,
    },

    infoGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: 18,
    },

    infoItem: {
      width: "50%",
      paddingRight: 10,
    },

    infoLabel: {
      color: "#64748B",
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.8,
    },

    infoValue: {
      marginTop: 5,
      color: "#0F172A",
      fontSize: 14,
      fontWeight: "600",
    },

    summaryGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent:
        "space-between",
      marginBottom: 4,
    },

    summaryCard: {
      width: "48%",
      minHeight: 122,
      marginBottom: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 16,
      backgroundColor:
        "#FFFFFF",
    },

    summaryLabel: {
      color: "#64748B",
      fontSize: 12,
      fontWeight: "600",
    },

    summaryValue: {
      marginTop: 8,
      color: "#0F172A",
      fontSize: 25,
      fontWeight: "700",
    },

    summaryHelper: {
      marginTop: 4,
      color: "#94A3B8",
      fontSize: 11,
    },

    listRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      paddingVertical: 13,
      gap: 10,
    },

    listBorder: {
      borderBottomWidth: 1,
      borderBottomColor:
        "#F1F5F9",
    },

    listContent: {
      flex: 1,
    },

    listTitle: {
      color: "#0F172A",
      fontSize: 14,
      fontWeight: "600",
    },

    listMeta: {
      marginTop: 5,
      color: "#94A3B8",
      fontSize: 11,
    },

    statusBadge: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 999,
    },

    statusText: {
      fontSize: 10,
      fontWeight: "700",
      textTransform:
        "capitalize",
    },

    announcement: {
      paddingVertical: 13,
    },

    announcementHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      gap: 8,
    },

    announcementContent: {
      marginTop: 6,
      color: "#64748B",
      fontSize: 13,
      lineHeight: 19,
    },

    pinnedBadge: {
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor:
        "#D1FAE5",
    },

    pinnedText: {
      color: "#047857",
      fontSize: 9,
      fontWeight: "700",
    },

    emptyState: {
      paddingVertical: 20,
      alignItems: "center",
    },

    emptyTitle: {
      color: "#334155",
      fontSize: 14,
      fontWeight: "600",
    },

    emptyMessage: {
      marginTop: 4,
      color: "#94A3B8",
      fontSize: 12,
      textAlign: "center",
    },

    errorContainer: {
      flex: 1,
      justifyContent:
        "center",
      padding: 24,
    },

    errorTitle: {
      color: "#991B1B",
      fontSize: 20,
      fontWeight: "700",
    },

    errorMessage: {
      marginTop: 8,
      color: "#64748B",
      fontSize: 14,
      lineHeight: 21,
    },

    primaryButton: {
      height: 48,
      alignItems: "center",
      justifyContent:
        "center",
      marginTop: 24,
      borderRadius: 12,
      backgroundColor:
        "#047857",
    },

    primaryButtonText: {
      color: "#FFFFFF",
      fontWeight: "700",
    },

    secondaryButton: {
      height: 48,
      alignItems: "center",
      justifyContent:
        "center",
      marginTop: 10,
      borderWidth: 1,
      borderColor: "#CBD5E1",
      borderRadius: 12,
      backgroundColor:
        "#FFFFFF",
    },

    secondaryButtonText: {
      color: "#475569",
      fontWeight: "600",
    },

    footer: {
      marginTop: 8,
      color: "#94A3B8",
      fontSize: 11,
      textAlign: "center",
    },
  })