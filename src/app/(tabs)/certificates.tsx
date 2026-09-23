import {
  useCallback,
  useMemo,
  useState,
} from "react"

import {
  ActivityIndicator,
  Alert,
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
  Ionicons,
} from "@expo/vector-icons"

import {
  supabase,
} from "../../../lib/supabase"

import {
  openCertificatePdf,
  type MobileCertificateRequest,
} from "../../../lib/certificate-pdf"

type CertificateRequest =
  MobileCertificateRequest

type FilterValue =
  | "all"
  | "pending"
  | "approved"
  | "issued"
  | "rejected"
  | "cancelled"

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

  return "Unable to load certificate requests."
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
        border:
          "#FDE68A",
        text:
          "#92400E",
      }

    case "approved":
      return {
        background:
          "#DBEAFE",
        border:
          "#BFDBFE",
        text:
          "#1D4ED8",
      }

    case "issued":
      return {
        background:
          "#D1FAE5",
        border:
          "#A7F3D0",
        text:
          "#047857",
      }

    case "rejected":
      return {
        background:
          "#FEE2E2",
        border:
          "#FECACA",
        text:
          "#B91C1C",
      }

    case "cancelled":
      return {
        background:
          "#F1F5F9",
        border:
          "#E2E8F0",
        text:
          "#475569",
      }

    default:
      return {
        background:
          "#F1F5F9",
        border:
          "#E2E8F0",
        text:
          "#475569",
      }
  }
}

function normalizeStatus(
  status: string
) {
  return status
    .trim()
    .toLowerCase()
}

export default function CertificatesScreen() {
  const [
    requests,
    setRequests,
  ] =
    useState<CertificateRequest[]>(
      []
    )

  const [
    filter,
    setFilter,
  ] =
    useState<FilterValue>(
      "all"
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

  const [
    generatingPdfId,
    setGeneratingPdfId,
  ] =
    useState<string | null>(
      null
    )

  const loadRequests =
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

          const {
            data:
              requestData,
            error:
              requestError,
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
                issued_at,
                purpose,
                business_name,
                business_address,
                certificate_number,
                verification_token,
                residents:residents!certificate_requests_resident_id_fkey (
                  first_name,
                  middle_name,
                  last_name,
                  suffix,
                  house_number,
                  street,
                  puroks:puroks!residents_purok_id_fkey (
                    name
                  )
                ),
                certificate_types:certificate_types!certificate_requests_certificate_type_id_fkey (
                  code,
                  name
                )
                `
              )
              .eq(
                "resident_id",
                residentId
              )
              .is(
                "deleted_at",
                null
              )
              .order(
                "requested_at",
                {
                  ascending:
                    false,
                }
              )

          if (
            requestError
          ) {
            throw requestError
          }

          setRequests(
            (
              requestData ??
              []
            ) as CertificateRequest[]
          )
        } catch (loadError) {
          const message =
            getErrorMessage(
              loadError
            )

          console.error(
            "[CERTIFICATES] Failed:",
            JSON.stringify(
              loadError,
              null,
              2
            )
          )

          console.error(
            "[CERTIFICATES] Message:",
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

  const handleOpenPdf =
    useCallback(
      async (
        request:
          CertificateRequest
      ) => {
        try {
          setGeneratingPdfId(
            request.id
          )

          await openCertificatePdf(
            request
          )
        } catch (pdfError) {
          console.error(
            "[CERTIFICATE PDF] Failed:",
            pdfError
          )

          Alert.alert(
            "Unable to open certificate",
            getErrorMessage(
              pdfError
            )
          )
        } finally {
          setGeneratingPdfId(
            null
          )
        }
      },
      []
    )

  useFocusEffect(
    useCallback(() => {
      void loadRequests()
    }, [loadRequests])
  )

  const counts =
    useMemo(
      () => {
        const pending =
          requests.filter(
            (request) =>
              normalizeStatus(
                request.status
              ) ===
              "pending"
          ).length

        const approved =
          requests.filter(
            (request) =>
              normalizeStatus(
                request.status
              ) ===
              "approved"
          ).length

        const issued =
          requests.filter(
            (request) =>
              normalizeStatus(
                request.status
              ) ===
              "issued"
          ).length

        return {
          total:
            requests.length,
          pending,
          approved,
          issued,
        }
      },
      [requests]
    )

  const filteredRequests =
    useMemo(
      () => {
        if (
          filter ===
          "all"
        ) {
          return requests
        }

        return requests.filter(
          (request) =>
            normalizeStatus(
              request.status
            ) === filter
        )
      },
      [
        filter,
        requests,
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
          Loading certificate requests...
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
            Unable to load certificates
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
              void loadRequests()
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
              void loadRequests(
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
            My Certificates
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            Track your barangay certificate requests and their current status.
          </Text>
        </View>

        <View
          style={
            styles.summaryGrid
          }
        >
          <SummaryCard
            label="All Requests"
            value={
              counts.total
            }
          />

          <SummaryCard
            label="Pending"
            value={
              counts.pending
            }
          />

          <SummaryCard
            label="Approved"
            value={
              counts.approved
            }
          />

          <SummaryCard
            label="Issued"
            value={
              counts.issued
            }
          />
        </View>

        <View
          style={
            styles.requestCard
          }
        >
          <View
            style={
              styles.requestHeader
            }
          >
            <View
              style={
                styles.requestHeaderText
              }
            >
              <Text
                style={
                  styles.cardTitle
                }
              >
                Certificate Requests
              </Text>

              <Text
                style={
                  styles.cardSubtitle
                }
              >
                {filteredRequests.length}
                {" "}
                {filteredRequests.length === 1
                  ? "request"
                  : "requests"}
              </Text>
            </View>

            <Pressable
              onPress={() =>
                router.push(
                  "/new-certificate-request"
                )
              }
              style={({ pressed }) => [
                styles.newRequestButton,
                pressed &&
                  styles.pressed,
              ]}
            >
              <Text
                style={
                  styles.newRequestButtonText
                }
              >
                New Request
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
              false
            }
            contentContainerStyle={
              styles.filterRow
            }
          >
            <FilterButton
              label="All"
              value="all"
              selected={
                filter ===
                "all"
              }
              onPress={
                setFilter
              }
            />

            <FilterButton
              label="Pending"
              value="pending"
              selected={
                filter ===
                "pending"
              }
              onPress={
                setFilter
              }
            />

            <FilterButton
              label="Approved"
              value="approved"
              selected={
                filter ===
                "approved"
              }
              onPress={
                setFilter
              }
            />

            <FilterButton
              label="Issued"
              value="issued"
              selected={
                filter ===
                "issued"
              }
              onPress={
                setFilter
              }
            />

            <FilterButton
              label="Rejected"
              value="rejected"
              selected={
                filter ===
                "rejected"
              }
              onPress={
                setFilter
              }
            />

            <FilterButton
              label="Cancelled"
              value="cancelled"
              selected={
                filter ===
                "cancelled"
              }
              onPress={
                setFilter
              }
            />
          </ScrollView>

          {filteredRequests.length ===
          0 ? (
            <View
              style={
                styles.emptyState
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
                  DOC
                </Text>
              </View>

              <Text
                style={
                  styles.emptyTitle
                }
              >
                No certificate requests
              </Text>

              <Text
                style={
                  styles.emptyMessage
                }
              >
                {filter ===
                "all"
                  ? "You have not submitted a certificate request yet."
                  : `You do not have any ${filter} requests.`}
              </Text>
            </View>
          ) : (
            <View>
              {filteredRequests.map(
                (
                  request,
                  index
                ) => {
                  const colors =
                    getStatusColors(
                      request.status
                    )

                  return (
                    <View
                      key={
                        request.id
                      }
                      style={[
                        styles.requestRow,

                        index !==
                          filteredRequests.length -
                            1 &&
                          styles.requestRowBorder,
                      ]}
                    >
                      <View
                        style={
                          styles.requestIcon
                        }
                      >
                        <Text
                          style={
                            styles.requestIconText
                          }
                        >
                          DOC
                        </Text>
                      </View>

                      <View
                        style={
                          styles.requestInfo
                        }
                      >
                        <Text
                          style={
                            styles.requestTitle
                          }
                        >
                          {request
                            .certificate_types
                            ?.name ??
                            "Barangay Certificate"}
                        </Text>

                        <Text
                          style={
                            styles.requestNumber
                          }
                        >
                          {request.request_number}
                        </Text>

                        <Text
                          style={
                            styles.requestDate
                          }
                        >
                          Requested{" "}
                          {formatDate(
                            request.requested_at
                          )}
                        </Text>

                        {request.certificate_number ? (
                          <Text
                            style={
                              styles.certificateNumber
                            }
                          >
                            Certificate:{" "}
                            {request.certificate_number}
                          </Text>
                        ) : null}

                        {normalizeStatus(
                          request.status
                        ) === "issued" ? (
                          <Pressable
                            disabled={
                              generatingPdfId ===
                              request.id
                            }
                            onPress={() => {
                              void handleOpenPdf(
                                request
                              )
                            }}
                            style={({ pressed }) => [
                              styles.pdfButton,

                              pressed &&
                                styles.pressed,

                              generatingPdfId ===
                                request.id &&
                                styles.pdfButtonDisabled,
                            ]}
                          >
                            {generatingPdfId ===
                            request.id ? (
                              <ActivityIndicator
                                size="small"
                                color="#047857"
                              />
                            ) : (
                              <Ionicons
                                name="document-text-outline"
                                size={15}
                                color="#047857"
                              />
                            )}

                            <Text
                              style={
                                styles.pdfButtonText
                              }
                            >
                              {generatingPdfId ===
                              request.id
                                ? "Preparing PDF..."
                                : "Open / Save PDF"}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              colors.background,
                            borderColor:
                              colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                colors.text,
                            },
                          ]}
                        >
                          {request.status}
                        </Text>
                      </View>
                    </View>
                  )
                }
              )}
            </View>
          )}
        </View>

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
            Certificate request workflow
          </Text>

          <Text
            style={
              styles.noticeText
            }
          >
            Pending requests are reviewed by barangay staff. Approved requests are prepared before they are marked as issued.
          </Text>
        </View>

        <Text
          style={
            styles.footer
          }
        >
          Pull down to refresh your request status.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

function SummaryCard({
  label,
  value,
}: {
  label: string
  value: number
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
    </View>
  )
}

function FilterButton({
  label,
  value,
  selected,
  onPress,
}: {
  label: string
  value: FilterValue
  selected: boolean
  onPress:
    (
      value:
        FilterValue
    ) => void
}) {
  return (
    <Pressable
      onPress={() =>
        onPress(
          value
        )
      }
      style={({ pressed }) => [
        styles.filterButton,

        selected
          ? styles.filterButtonActive
          : styles.filterButtonInactive,

        pressed &&
          styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.filterText,

          selected
            ? styles.filterTextActive
            : styles.filterTextInactive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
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

    pressed: {
      opacity: 0.7,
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

    summaryGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent:
        "space-between",
      marginBottom: 4,
    },

    summaryCard: {
      width: "48%",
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
      fontSize: 11,
      fontWeight: "600",
    },

    summaryValue: {
      marginTop: 7,
      color: "#0F172A",
      fontSize: 26,
      fontWeight: "800",
    },

    requestCard: {
      marginBottom: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
    },

    requestHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      gap: 12,
    },

    requestHeaderText: {
      flex: 1,
    },

    cardTitle: {
      color: "#0F172A",
      fontSize: 16,
      fontWeight: "700",
    },

    cardSubtitle: {
      marginTop: 3,
      color: "#64748B",
      fontSize: 12,
    },

    newRequestButton: {
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor:
        "#047857",
    },

    newRequestButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "700",
    },

    filterRow: {
      gap: 8,
      paddingVertical: 18,
    },

    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderRadius: 999,
    },

    filterButtonActive: {
      borderColor:
        "#047857",
      backgroundColor:
        "#047857",
    },

    filterButtonInactive: {
      borderColor:
        "#E2E8F0",
      backgroundColor:
        "#FFFFFF",
    },

    filterText: {
      fontSize: 11,
      fontWeight: "700",
    },

    filterTextActive: {
      color: "#FFFFFF",
    },

    filterTextInactive: {
      color: "#64748B",
    },

    requestRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      paddingVertical: 15,
    },

    requestRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor:
        "#F1F5F9",
    },

    requestIcon: {
      width: 42,
      height: 42,
      alignItems: "center",
      justifyContent:
        "center",
      borderRadius: 12,
      backgroundColor:
        "#ECFDF5",
    },

    requestIconText: {
      color: "#047857",
      fontSize: 9,
      fontWeight: "800",
    },

    requestInfo: {
      flex: 1,
    },

    requestTitle: {
      color: "#0F172A",
      fontSize: 14,
      fontWeight: "700",
    },

    requestNumber: {
      marginTop: 3,
      color: "#475569",
      fontSize: 11,
      fontWeight: "600",
    },

    requestDate: {
      marginTop: 3,
      color: "#94A3B8",
      fontSize: 10,
    },

    certificateNumber: {
      marginTop: 4,
      color: "#475569",
      fontSize: 10,
      fontWeight: "600",
    },

    pdfButton: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 9,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderWidth: 1,
      borderColor: "#A7F3D0",
      borderRadius: 9,
      backgroundColor:
        "#ECFDF5",
    },

    pdfButtonDisabled: {
      opacity: 0.6,
    },

    pdfButtonText: {
      color: "#047857",
      fontSize: 10,
      fontWeight: "800",
    },

    statusBadge: {
      maxWidth: 92,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderWidth: 1,
      borderRadius: 999,
    },

    statusText: {
      fontSize: 9,
      fontWeight: "800",
      textTransform:
        "capitalize",
    },

    emptyState: {
      alignItems: "center",
      paddingVertical: 35,
      paddingHorizontal: 10,
    },

    emptyIcon: {
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent:
        "center",
      borderRadius: 18,
      backgroundColor:
        "#F1F5F9",
    },

    emptyIconText: {
      color: "#64748B",
      fontSize: 10,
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

    footer: {
      marginTop: 14,
      color: "#94A3B8",
      fontSize: 11,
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

  })
