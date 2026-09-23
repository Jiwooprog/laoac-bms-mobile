import {
  useCallback,
  useMemo,
  useState,
} from "react"

import {
  ActivityIndicator,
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
  useFocusEffect,
} from "expo-router"

import {
  supabase,
} from "../../../lib/supabase"

type Announcement = {
  id: string
  title: string | null
  content: string | null
  is_pinned: boolean | null
  publish_at: string | null
  created_at: string | null

  puroks?:
    | {
        id?: string
        name?: string | null
        code?: string | null
      }
    | null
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
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  ).format(date)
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

  return "Unable to load announcements."
}

export default function AnnouncementsScreen() {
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

  const loadAnnouncements =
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
            router.replace(
              "/"
            )
            return
          }

          const {
            data,
            error:
              announcementError,
          } =
            await supabase
              .from(
                "announcements"
              )
              .select(
                `
                *,
                puroks:puroks (
                  id,
                  name,
                  code
                )
                `
              )
              .eq(
                "status",
                "published"
              )
              .eq(
                "is_active",
                true
              )
              .is(
                "deleted_at",
                null
              )
              .order(
                "is_pinned",
                {
                  ascending:
                    false,
                }
              )
              .order(
                "publish_at",
                {
                  ascending:
                    false,
                }
              )

          if (
            announcementError
          ) {
            throw announcementError
          }

          setAnnouncements(
            (
              data ??
              []
            ) as Announcement[]
          )
        } catch (loadError) {
          const message =
            getErrorMessage(
              loadError
            )

          console.error(
            "[ANNOUNCEMENTS] Failed:",
            JSON.stringify(
              loadError,
              null,
              2
            )
          )

          console.error(
            "[ANNOUNCEMENTS] Message:",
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

  useFocusEffect(
    useCallback(() => {
      void loadAnnouncements()
    }, [loadAnnouncements])
  )

  const pinnedCount =
    useMemo(
      () =>
        announcements.filter(
          (announcement) =>
            Boolean(
              announcement.is_pinned
            )
        ).length,
      [
        announcements,
      ]
    )

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.centerScreen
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
          Loading announcements...
        </Text>
      </SafeAreaView>
    )
  }

  if (error) {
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
            Unable to load announcements
          </Text>

          <Text
            style={
              styles.errorMessage
            }
          >
            {error}
          </Text>

          <Pressable
            onPress={() => {
              void loadAnnouncements()
            }}
            style={
              styles.primaryButton
            }
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              Try Again
            </Text>
          </Pressable>

        </View>
      </SafeAreaView>
    )
  }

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
              void loadAnnouncements(
                true
              )
            }}
            colors={[
              "#047857",
            ]}
          />
        }
      >
        <View
          style={
            styles.header
          }
        >
          <Text
            style={
              styles.headerLabel
            }
          >
            LAOAC BARANGAY
          </Text>

          <Text
            style={
              styles.title
            }
          >
            Announcements
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            Stay updated with official barangay notices and community announcements.
          </Text>
        </View>

        <View
          style={
            styles.summaryRow
          }
        >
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
              Published
            </Text>

            <Text
              style={
                styles.summaryValue
              }
            >
              {announcements.length}
            </Text>
          </View>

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
              Pinned
            </Text>

            <Text
              style={
                styles.summaryValue
              }
            >
              {pinnedCount}
            </Text>
          </View>
        </View>

        {announcements.length ===
        0 ? (
          <View
            style={
              styles.emptyCard
            }
          >
            <View
              style={
                styles.emptyIcon
              }
            >
              <Text
                style={
                  styles.emptyIconText
                }
              >
                NEWS
              </Text>
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              No announcements yet
            </Text>

            <Text
              style={
                styles.emptyMessage
              }
            >
              Published barangay announcements will appear here.
            </Text>
          </View>
        ) : (
          announcements.map(
            (
              announcement
            ) => (
              <View
                key={
                  announcement.id
                }
                style={[
                  styles.announcementCard,

                  announcement.is_pinned &&
                    styles.announcementCardPinned,
                ]}
              >
                <View
                  style={
                    styles.announcementTop
                  }
                >
                  <View
                    style={
                      styles.announcementTitleWrap
                    }
                  >
                    <Text
                      style={
                        styles.announcementTitle
                      }
                    >
                      {announcement.title ??
                        "Barangay Announcement"}
                    </Text>

                    <Text
                      style={
                        styles.announcementDate
                      }
                    >
                      {formatDate(
                        announcement.publish_at ??
                          announcement.created_at
                      )}
                    </Text>
                  </View>

                  {announcement.is_pinned ? (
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
                  ) : null}
                </View>

                <View
                  style={
                    styles.audienceRow
                  }
                >
                  <Text
                    style={
                      styles.audienceLabel
                    }
                  >
                    {announcement.puroks
                      ?.name
                      ? `For ${announcement.puroks.name}`
                      : "Barangay-wide"}
                  </Text>
                </View>

                <Text
                  style={
                    styles.announcementContent
                  }
                >
                  {announcement.content ??
                    "No additional details were provided."}
                </Text>
              </View>
            )
          )
        )}

        <View
          style={
            styles.notice
          }
        >
          <Text
            style={
              styles.noticeTitle
            }
          >
            Resident notices
          </Text>

          <Text
            style={
              styles.noticeText
            }
          >
            Only announcements available to your resident account are shown here. Pull down anytime to refresh.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },

    centerScreen: {
      flex: 1,
      alignItems: "center",
      justifyContent:
        "center",
      backgroundColor:
        "#F8FAFC",
    },

    content: {
      padding: 18,
      paddingBottom: 40,
    },

    loadingText: {
      marginTop: 12,
      color: "#64748B",
      fontSize: 14,
    },

    header: {
      marginBottom: 20,
    },

    headerLabel: {
      color: "#047857",
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 1.6,
    },

    title: {
      marginTop: 4,
      color: "#0F172A",
      fontSize: 28,
      fontWeight: "700",
    },

    subtitle: {
      marginTop: 6,
      color: "#64748B",
      fontSize: 14,
      lineHeight: 21,
    },

    summaryRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 16,
    },

    summaryCard: {
      flex: 1,
      padding: 16,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 16,
      backgroundColor:
        "#FFFFFF",
    },

    summaryLabel: {
      color: "#64748B",
      fontSize: 11,
      fontWeight: "600",
    },

    summaryValue: {
      marginTop: 6,
      color: "#0F172A",
      fontSize: 26,
      fontWeight: "800",
    },

    announcementCard: {
      marginBottom: 14,
      padding: 18,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
    },

    announcementCardPinned: {
      borderColor:
        "#A7F3D0",
      backgroundColor:
        "#F0FDF4",
    },

    announcementTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
    },

    announcementTitleWrap: {
      flex: 1,
    },

    announcementTitle: {
      color: "#0F172A",
      fontSize: 16,
      fontWeight: "700",
      lineHeight: 22,
    },

    announcementDate: {
      marginTop: 5,
      color: "#94A3B8",
      fontSize: 11,
    },

    pinnedBadge: {
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor:
        "#D1FAE5",
    },

    pinnedText: {
      color: "#047857",
      fontSize: 9,
      fontWeight: "800",
    },

    audienceRow: {
      alignSelf: "flex-start",
      marginTop: 12,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor:
        "#F1F5F9",
    },

    audienceLabel: {
      color: "#475569",
      fontSize: 10,
      fontWeight: "700",
    },

    announcementContent: {
      marginTop: 14,
      color: "#475569",
      fontSize: 14,
      lineHeight: 22,
    },

    emptyCard: {
      alignItems: "center",
      marginBottom: 16,
      paddingVertical: 40,
      paddingHorizontal: 20,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
    },

    emptyIcon: {
      width: 58,
      height: 58,
      alignItems: "center",
      justifyContent:
        "center",
      borderRadius: 18,
      backgroundColor:
        "#ECFDF5",
    },

    emptyIconText: {
      color: "#047857",
      fontSize: 9,
      fontWeight: "800",
    },

    emptyTitle: {
      marginTop: 14,
      color: "#334155",
      fontSize: 15,
      fontWeight: "700",
    },

    emptyMessage: {
      marginTop: 5,
      color: "#94A3B8",
      fontSize: 12,
      lineHeight: 18,
      textAlign: "center",
    },

    notice: {
      padding: 16,
      borderWidth: 1,
      borderColor: "#A7F3D0",
      borderRadius: 16,
      backgroundColor:
        "#ECFDF5",
    },

    noticeTitle: {
      color: "#065F46",
      fontSize: 13,
      fontWeight: "700",
    },

    noticeText: {
      marginTop: 5,
      color: "#475569",
      fontSize: 12,
      lineHeight: 18,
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

    pressed: {
      opacity: 0.7,
    },
  })
