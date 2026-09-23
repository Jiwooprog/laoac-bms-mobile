import {
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"

import {
  router,
} from "expo-router"

import {
  supabase,
} from "../../lib/supabase"

type CertificateType = {
  id: string
  code: string
  name: string
  description: string | null
  fee: number | string | null
  is_active: boolean
  deleted_at: string | null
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

  return "Unable to submit certificate request."
}

function formatFee(
  value:
    | number
    | string
    | null
) {
  const amount =
    Number(
      value ?? 0
    )

  if (
    Number.isNaN(
      amount
    )
  ) {
    return "₱0.00"
  }

  return `₱${amount.toFixed(2)}`
}

export default function NewCertificateRequestScreen() {
  const [
    certificateTypes,
    setCertificateTypes,
  ] =
    useState<CertificateType[]>(
      []
    )

  const [
    certificateTypeId,
    setCertificateTypeId,
  ] =
    useState("")

  const [
    purpose,
    setPurpose,
  ] =
    useState("")

  const [
    businessName,
    setBusinessName,
  ] =
    useState("")

  const [
    businessAddress,
    setBusinessAddress,
  ] =
    useState("")

  const [
    notes,
    setNotes,
  ] =
    useState("")

  const [
    loadingTypes,
    setLoadingTypes,
  ] =
    useState(true)

  const [
    submitting,
    setSubmitting,
  ] =
    useState(false)

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null
    )

  useEffect(() => {
    async function loadCertificateTypes() {
      try {
        setLoadingTypes(
          true
        )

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
          router.replace("/")
          return
        }

        const {
          data,
          error:
            typesError,
        } =
          await supabase
            .from(
              "certificate_types"
            )
            .select("*")
            .is(
              "deleted_at",
              null
            )
            .order(
              "name",
              {
                ascending:
                  true,
              }
            )

        if (typesError) {
          throw typesError
        }

        setCertificateTypes(
          (
            data ??
            []
          ) as CertificateType[]
        )
      } catch (loadError) {
        const message =
          getErrorMessage(
            loadError
          )

        console.error(
          "[NEW CERTIFICATE] Types failed:",
          JSON.stringify(
            loadError,
            null,
            2
          )
        )

        setError(
          message
        )
      } finally {
        setLoadingTypes(
          false
        )
      }
    }

    void loadCertificateTypes()
  }, [])

  const activeCertificateTypes =
    useMemo(
      () =>
        certificateTypes.filter(
          (type) =>
            type.is_active &&
            !type.deleted_at
        ),
      [
        certificateTypes,
      ]
    )

  const selectedCertificateType =
    useMemo(
      () =>
        certificateTypes.find(
          (type) =>
            type.id ===
            certificateTypeId
        ) ?? null,
      [
        certificateTypes,
        certificateTypeId,
      ]
    )

  const isBusinessClearance =
    selectedCertificateType?.code ===
    "BUSINESS_CLEARANCE"

  function handleTypeChange(
    value: string
  ) {
    setCertificateTypeId(
      value
    )

    const selected =
      certificateTypes.find(
        (type) =>
          type.id === value
      )

    if (
      selected?.code !==
      "BUSINESS_CLEARANCE"
    ) {
      setBusinessName("")
      setBusinessAddress("")
    }

    setError(null)
  }

  async function handleSubmit() {
    if (submitting) {
      return
    }

    if (!certificateTypeId) {
      setError(
        "Please select a certificate type."
      )
      return
    }

    if (!purpose.trim()) {
      setError(
        "Purpose is required."
      )
      return
    }

    if (
      isBusinessClearance &&
      !businessName.trim()
    ) {
      setError(
        "Business name is required."
      )
      return
    }

    if (
      isBusinessClearance &&
      !businessAddress.trim()
    ) {
      setError(
        "Business address is required."
      )
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      const {
        data,
        error:
          requestError,
      } =
        await supabase.rpc(
          "create_my_certificate_request",
          {
            p_certificate_type_id:
              certificateTypeId,

            p_purpose:
              purpose.trim(),

            p_business_name:
              isBusinessClearance
                ? businessName.trim()
                : null,

            p_business_address:
              isBusinessClearance
                ? businessAddress.trim()
                : null,

            p_notes:
              notes.trim() ||
              null,
          }
        )

      if (requestError) {
        throw requestError
      }

      if (
        !data ||
        data.length === 0
      ) {
        throw new Error(
          "Certificate request was not created."
        )
      }

      const created =
        data[0] as {
          id: string
          request_number: string
        }

      Alert.alert(
        "Request submitted",
        `Your certificate request ${created.request_number} was submitted successfully.`,
        [
          {
            text:
              "View My Certificates",
            onPress: () =>
              router.back(),
          },
        ],
        {
          cancelable:
            false,
        }
      )
    } catch (requestError) {
      const message =
        getErrorMessage(
          requestError
        )

      console.error(
        "[NEW CERTIFICATE] Submit failed:",
        JSON.stringify(
          requestError,
          null,
          2
        )
      )

      setError(
        message
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView
      style={
        styles.screen
      }
    >
      <KeyboardAvoidingView
        style={
          styles.flex
        }
        behavior={
          Platform.OS ===
          "ios"
            ? "padding"
            : undefined
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            styles.content
          }
        >
          <View
            style={
              styles.header
            }
          >
            <Pressable
              disabled={
                submitting
              }
              onPress={() =>
                router.back()
              }
              style={({ pressed }) => [
                styles.backButton,

                pressed &&
                  styles.pressed,

                submitting &&
                  styles.disabled,
              ]}
            >
              <Text
                style={
                  styles.backButtonText
                }
              >
                ‹ My Certificates
              </Text>
            </Pressable>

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
              Request Certificate
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              Submit a barangay certificate request using your resident account.
            </Text>
          </View>

          <View
            style={
              styles.card
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Certificate Type
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Choose the certificate you want to request.
            </Text>

            {loadingTypes ? (
              <View
                style={
                  styles.loadingBox
                }
              >
                <ActivityIndicator
                  color="#047857"
                />

                <Text
                  style={
                    styles.loadingText
                  }
                >
                  Loading certificate types...
                </Text>
              </View>
            ) : activeCertificateTypes.length ===
              0 ? (
              <View
                style={
                  styles.emptyBox
                }
              >
                <Text
                  style={
                    styles.emptyTitle
                  }
                >
                  No certificate types available
                </Text>

                <Text
                  style={
                    styles.emptyText
                  }
                >
                  Please contact barangay staff.
                </Text>
              </View>
            ) : (
              <View
                style={
                  styles.typeList
                }
              >
                {activeCertificateTypes.map(
                  (
                    type
                  ) => {
                    const selected =
                      type.id ===
                      certificateTypeId

                    return (
                      <Pressable
                        key={
                          type.id
                        }
                        disabled={
                          submitting
                        }
                        onPress={() =>
                          handleTypeChange(
                            type.id
                          )
                        }
                        style={({ pressed }) => [
                          styles.typeCard,

                          selected &&
                            styles.typeCardSelected,

                          pressed &&
                            styles.pressed,

                          submitting &&
                            styles.disabled,
                        ]}
                      >
                        <View
                          style={
                            styles.typeHeader
                          }
                        >
                          <View
                            style={
                              styles.typeText
                            }
                          >
                            <Text
                              style={[
                                styles.typeName,

                                selected &&
                                  styles.typeNameSelected,
                              ]}
                            >
                              {type.name}
                            </Text>

                            {type.description ? (
                              <Text
                                style={
                                  styles.typeDescription
                                }
                              >
                                {type.description}
                              </Text>
                            ) : null}
                          </View>

                          <View
                            style={[
                              styles.radio,

                              selected &&
                                styles.radioSelected,
                            ]}
                          >
                            {selected ? (
                              <View
                                style={
                                  styles.radioDot
                                }
                              />
                            ) : null}
                          </View>
                        </View>

                        <Text
                          style={[
                            styles.typeFee,

                            selected &&
                              styles.typeFeeSelected,
                          ]}
                        >
                          {formatFee(
                            type.fee
                          )}
                        </Text>
                      </Pressable>
                    )
                  }
                )}
              </View>
            )}
          </View>

          {selectedCertificateType ? (
            <View
              style={
                styles.feeCard
              }
            >
              <View>
                <Text
                  style={
                    styles.feeLabel
                  }
                >
                  Certificate Fee
                </Text>

                <Text
                  style={
                    styles.feeValue
                  }
                >
                  {formatFee(
                    selectedCertificateType.fee
                  )}
                </Text>
              </View>

              <Text
                style={
                  styles.feeNote
                }
              >
                Payment status will be handled by barangay staff.
              </Text>
            </View>
          ) : null}

          <View
            style={
              styles.card
            }
          >
            <FieldLabel
              label="Purpose"
              required
            />

            <TextInput
              editable={
                !submitting
              }
              value={
                purpose
              }
              onChangeText={
                setPurpose
              }
              placeholder="Example: Employment requirement"
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.purposeInput,
              ]}
            />
          </View>

          {isBusinessClearance ? (
            <View
              style={
                styles.card
              }
            >
              <Text
                style={
                  styles.sectionTitle
                }
              >
                Business Information
              </Text>

              <Text
                style={
                  styles.sectionSubtitle
                }
              >
                Required for Barangay Business Clearance.
              </Text>

              <FieldLabel
                label="Business Name"
                required
              />

              <TextInput
                editable={
                  !submitting
                }
                value={
                  businessName
                }
                onChangeText={
                  setBusinessName
                }
                placeholder="Business name"
                placeholderTextColor="#94A3B8"
                style={
                  styles.input
                }
              />

              <View
                style={
                  styles.fieldGap
                }
              />

              <FieldLabel
                label="Business Address"
                required
              />

              <TextInput
                editable={
                  !submitting
                }
                value={
                  businessAddress
                }
                onChangeText={
                  setBusinessAddress
                }
                placeholder="Business address"
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.addressInput,
                ]}
              />
            </View>
          ) : null}

          <View
            style={
              styles.card
            }
          >
            <FieldLabel
              label="Additional Notes"
            />

            <TextInput
              editable={
                !submitting
              }
              value={
                notes
              }
              onChangeText={
                setNotes
              }
              placeholder="Optional notes"
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.notesInput,
              ]}
            />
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
              What happens next?
            </Text>

            <Text
              style={
                styles.noticeText
              }
            >
              Your request will be submitted as Pending. Barangay staff will review the request before approval and issuance.
            </Text>
          </View>

          {error ? (
            <View
              style={
                styles.errorBox
              }
            >
              <Text
                style={
                  styles.errorText
                }
              >
                {error}
              </Text>
            </View>
          ) : null}

          <View
            style={
              styles.actions
            }
          >
            <Pressable
              disabled={
                submitting
              }
              onPress={() =>
                router.back()
              }
              style={({ pressed }) => [
                styles.cancelButton,

                pressed &&
                  styles.pressed,

                submitting &&
                  styles.disabled,
              ]}
            >
              <Text
                style={
                  styles.cancelButtonText
                }
              >
                Cancel
              </Text>
            </Pressable>

            <Pressable
              disabled={
                submitting ||
                loadingTypes
              }
              onPress={() => {
                void handleSubmit()
              }}
              style={({ pressed }) => [
                styles.submitButton,

                pressed &&
                  styles.pressed,

                (
                  submitting ||
                  loadingTypes
                ) &&
                  styles.submitButtonDisabled,
              ]}
            >
              {submitting ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : null}

              <Text
                style={
                  styles.submitButtonText
                }
              >
                {submitting
                  ? "Submitting..."
                  : "Submit Request"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function FieldLabel({
  label,
  required = false,
}: {
  label: string
  required?: boolean
}) {
  return (
    <Text
      style={
        styles.fieldLabel
      }
    >
      {label}
      {required ? (
        <Text
          style={
            styles.required
          }
        >
          {" "}*
        </Text>
      ) : null}
    </Text>
  )
}

const styles =
  StyleSheet.create({
    flex: {
      flex: 1,
    },

    screen: {
      flex: 1,
      backgroundColor:
        "#F8FAFC",
    },

    content: {
      padding: 18,
      paddingBottom: 40,
    },

    header: {
      marginBottom: 20,
    },

    backButton: {
      alignSelf: "flex-start",
      marginBottom: 18,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: "#CBD5E1",
      borderRadius: 10,
      backgroundColor:
        "#FFFFFF",
    },

    backButtonText: {
      color: "#475569",
      fontSize: 13,
      fontWeight: "600",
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

    card: {
      marginBottom: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 18,
      backgroundColor:
        "#FFFFFF",
    },

    sectionTitle: {
      color: "#0F172A",
      fontSize: 16,
      fontWeight: "700",
    },

    sectionSubtitle: {
      marginTop: 4,
      marginBottom: 16,
      color: "#64748B",
      fontSize: 12,
      lineHeight: 18,
    },

    loadingBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 16,
    },

    loadingText: {
      color: "#64748B",
      fontSize: 13,
    },

    emptyBox: {
      alignItems: "center",
      paddingVertical: 20,
    },

    emptyTitle: {
      color: "#334155",
      fontSize: 14,
      fontWeight: "700",
    },

    emptyText: {
      marginTop: 4,
      color: "#94A3B8",
      fontSize: 12,
    },

    typeList: {
      gap: 10,
    },

    typeCard: {
      padding: 14,
      borderWidth: 1,
      borderColor: "#E2E8F0",
      borderRadius: 14,
      backgroundColor:
        "#FFFFFF",
    },

    typeCardSelected: {
      borderColor:
        "#10B981",
      backgroundColor:
        "#ECFDF5",
    },

    typeHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
    },

    typeText: {
      flex: 1,
    },

    typeName: {
      color: "#334155",
      fontSize: 14,
      fontWeight: "700",
    },

    typeNameSelected: {
      color: "#065F46",
    },

    typeDescription: {
      marginTop: 4,
      color: "#64748B",
      fontSize: 12,
      lineHeight: 18,
    },

    typeFee: {
      marginTop: 10,
      color: "#475569",
      fontSize: 13,
      fontWeight: "700",
    },

    typeFeeSelected: {
      color: "#047857",
    },

    radio: {
      width: 20,
      height: 20,
      alignItems: "center",
      justifyContent:
        "center",
      borderWidth: 2,
      borderColor: "#CBD5E1",
      borderRadius: 999,
    },

    radioSelected: {
      borderColor:
        "#047857",
    },

    radioDot: {
      width: 10,
      height: 10,
      borderRadius: 999,
      backgroundColor:
        "#047857",
    },

    feeCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      gap: 16,
      marginBottom: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: "#A7F3D0",
      borderRadius: 16,
      backgroundColor:
        "#ECFDF5",
    },

    feeLabel: {
      color: "#64748B",
      fontSize: 10,
      fontWeight: "700",
      textTransform:
        "uppercase",
      letterSpacing: 0.7,
    },

    feeValue: {
      marginTop: 4,
      color: "#047857",
      fontSize: 22,
      fontWeight: "800",
    },

    feeNote: {
      flex: 1,
      color: "#475569",
      fontSize: 11,
      lineHeight: 17,
      textAlign: "right",
    },

    fieldLabel: {
      marginBottom: 8,
      color: "#334155",
      fontSize: 13,
      fontWeight: "700",
    },

    required: {
      color: "#DC2626",
    },

    input: {
      minHeight: 48,
      paddingHorizontal: 13,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: "#CBD5E1",
      borderRadius: 12,
      backgroundColor:
        "#FFFFFF",
      color: "#0F172A",
      fontSize: 14,
    },

    purposeInput: {
      minHeight: 110,
    },

    addressInput: {
      minHeight: 82,
    },

    notesInput: {
      minHeight: 90,
    },

    fieldGap: {
      height: 16,
    },

    notice: {
      marginBottom: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: "#BFDBFE",
      borderRadius: 16,
      backgroundColor:
        "#EFF6FF",
    },

    noticeTitle: {
      color: "#1E3A8A",
      fontSize: 13,
      fontWeight: "700",
    },

    noticeText: {
      marginTop: 5,
      color: "#475569",
      fontSize: 12,
      lineHeight: 18,
    },

    errorBox: {
      marginBottom: 16,
      padding: 13,
      borderWidth: 1,
      borderColor: "#FECACA",
      borderRadius: 12,
      backgroundColor:
        "#FEF2F2",
    },

    errorText: {
      color: "#B91C1C",
      fontSize: 12,
      lineHeight: 18,
      fontWeight: "600",
    },

    actions: {
      flexDirection: "row",
      gap: 10,
    },

    cancelButton: {
      flex: 1,
      minHeight: 50,
      alignItems: "center",
      justifyContent:
        "center",
      borderWidth: 1,
      borderColor: "#CBD5E1",
      borderRadius: 12,
      backgroundColor:
        "#FFFFFF",
    },

    cancelButtonText: {
      color: "#475569",
      fontSize: 14,
      fontWeight: "700",
    },

    submitButton: {
      flex: 1.5,
      minHeight: 50,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "center",
      gap: 8,
      borderRadius: 12,
      backgroundColor:
        "#047857",
    },

    submitButtonDisabled: {
      backgroundColor:
        "#94A3B8",
    },

    submitButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
    },

    pressed: {
      opacity: 0.7,
    },

    disabled: {
      opacity: 0.6,
    },
  })
