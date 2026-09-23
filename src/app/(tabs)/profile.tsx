  import type {
    ReactNode,
  } from "react"

  import {
    useCallback,
    useEffect,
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
  } from "expo-router"

  import {
    supabase,
  } from "../../../lib/supabase"

  type ResidentProfile = {
    id: string
    resident_number: string
    first_name: string
    middle_name: string | null
    last_name: string
    suffix: string | null
    birthday: string
    gender: string
    civil_status: string | null
    birthplace: string | null
    nationality: string | null
    religion: string | null
    house_number: string | null
    street: string | null
    purok_id: string | null
    household_id: string | null
    contact_number: string | null
    email: string | null
    residency_start_date: string | null
    residency_status: string
    occupation: string | null
    educational_attainment: string | null
    is_voter: boolean
    precinct_number: string | null
    is_4ps: boolean
    is_pwd: boolean
    pwd_id_number: string | null
    is_senior_citizen: boolean
    senior_citizen_id_number: string | null
    is_solo_parent: boolean
    solo_parent_id_number: string | null
    is_indigenous_people: boolean
    emergency_contact_name: string | null
    emergency_contact_number: string | null
    emergency_contact_relationship: string | null

    puroks?: {
      name?: string | null
    } | null

    households?: {
      household_number?: string | null
      housing_status?: string | null
    } | null
  }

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
    value: string | null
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
        year: "numeric",
        month: "long",
        day: "numeric",
      }
    ).format(date)
  }

  function calculateAge(
    birthday: string
  ) {
    const birthDate =
      new Date(birthday)

    if (
      Number.isNaN(
        birthDate.getTime()
      )
    ) {
      return null
    }

    const today =
      new Date()

    let age =
      today.getFullYear() -
      birthDate.getFullYear()

    const monthDifference =
      today.getMonth() -
      birthDate.getMonth()

    if (
      monthDifference < 0 ||
      (
        monthDifference === 0 &&
        today.getDate() <
          birthDate.getDate()
      )
    ) {
      age--
    }

    return age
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

    return "Unable to load your profile."
  }

  export default function ProfileScreen() {
    const [
      profile,
      setProfile,
    ] =
      useState<ResidentProfile | null>(
        null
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

    const loadProfile =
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
              router.replace("/")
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
                profileData,
              error:
                profileError,
            } =
              await supabase
                .from("residents")
                .select(
                  `
                  id,
                  resident_number,
                  first_name,
                  middle_name,
                  last_name,
                  suffix,
                  birthday,
                  gender,
                  civil_status,
                  birthplace,
                  nationality,
                  religion,
                  house_number,
                  street,
                  purok_id,
                  household_id,
                  contact_number,
                  email,
                  residency_start_date,
                  residency_status,
                  occupation,
                  educational_attainment,
                  is_voter,
                  precinct_number,
                  is_4ps,
                  is_pwd,
                  pwd_id_number,
                  is_senior_citizen,
                  senior_citizen_id_number,
                  is_solo_parent,
                  solo_parent_id_number,
                  is_indigenous_people,
                  emergency_contact_name,
                  emergency_contact_number,
                  emergency_contact_relationship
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

            let purok:
              | {
                  name?: string | null
                }
              | null = null

            if (
              profileData.purok_id
            ) {
              const {
                data:
                  purokData,
                error:
                  purokError,
              } =
                await supabase
                  .from("puroks")
                  .select("name")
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

            let household:
              | {
                  household_number?: string | null
                  housing_status?: string | null
                }
              | null = null

            if (
              profileData.household_id
            ) {
              const {
                data:
                  householdData,
                error:
                  householdError,
              } =
                await supabase
                  .from("households")
                  .select(
                    `
                    household_number,
                    housing_status
                    `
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

            setProfile({
              ...profileData,
              puroks:
                purok,
              households:
                household,
            } as ResidentProfile)
          } catch (loadError) {
            const message =
              getErrorMessage(
                loadError
              )

            console.error(
              "[PROFILE] Failed:",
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
            setLoading(false)
            setRefreshing(false)
          }
        },
        []
      )

    useEffect(() => {
      void loadProfile()
    }, [loadProfile])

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
            Loading your profile...
          </Text>
        </SafeAreaView>
      )
    }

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
              Unable to load profile
            </Text>

            <Text
              style={
                styles.errorMessage
              }
            >
              {error ??
                "Your resident information could not be loaded."}
            </Text>

            <Pressable
              onPress={() => {
                void loadProfile()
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

    const fullName =
      getFullName(
        profile
      )

    const age =
      calculateAge(
        profile.birthday
      )

    const address = [
      profile.house_number,
      profile.street,
      profile.puroks?.name,
    ]
      .filter(Boolean)
      .join(", ")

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
                void loadProfile(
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
              My Profile
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              View your official resident information.
            </Text>
          </View>

          <View
            style={
              styles.profileCard
            }
          >
            <View
              style={
                styles.avatar
              }
            >
              <Text
                style={
                  styles.avatarText
                }
              >
                {profile.first_name
                  .slice(0, 1)
                  .toUpperCase()}
                {profile.last_name
                  .slice(0, 1)
                  .toUpperCase()}
              </Text>
            </View>

            <Text
              style={
                styles.profileName
              }
            >
              {fullName}
            </Text>

            <Text
              style={
                styles.residentNumber
              }
            >
              {profile.resident_number}
            </Text>

            <View
              style={
                styles.badgeRow
              }
            >
              <Badge
                label={
                  profile.residency_status
                }
                active
              />

              <Badge
                label={
                  profile.puroks
                    ?.name ??
                  "No Purok"
                }
              />

              <Badge
                label={
                  profile
                    .households
                    ?.household_number ??
                  "No Household"
                }
              />
            </View>
          </View>

          <SectionCard
            title="Personal Information"
            subtitle="Basic details from your resident record."
          >
            <View
              style={
                styles.grid
              }
            >
              <InfoItem
                label="Full Name"
                value={
                  fullName
                }
              />

              <InfoItem
                label="Resident Number"
                value={
                  profile.resident_number
                }
              />

              <InfoItem
                label="Birthday"
                value={
                  formatDate(
                    profile.birthday
                  )
                }
              />

              <InfoItem
                label="Age"
                value={
                  age !== null
                    ? String(age)
                    : "—"
                }
              />

              <InfoItem
                label="Gender"
                value={
                  profile.gender
                }
              />

              <InfoItem
                label="Civil Status"
                value={
                  profile.civil_status ??
                  "—"
                }
              />

              <InfoItem
                label="Birthplace"
                value={
                  profile.birthplace ??
                  "—"
                }
              />

              <InfoItem
                label="Nationality"
                value={
                  profile.nationality ??
                  "—"
                }
              />

              <InfoItem
                label="Religion"
                value={
                  profile.religion ??
                  "—"
                }
              />
            </View>
          </SectionCard>

          <SectionCard
            title="Contact & Address"
            subtitle="Your registered contact and residency details."
          >
            <InfoRow
              label="Address"
              value={
                address || "—"
              }
            />

            <InfoRow
              label="Household"
              value={
                profile
                  .households
                  ?.household_number ??
                "Not assigned"
              }
              helper={
                profile
                  .households
                  ?.housing_status ??
                undefined
              }
            />

            <InfoRow
              label="Contact Number"
              value={
                profile.contact_number ??
                "—"
              }
            />

            <InfoRow
              label="Email"
              value={
                profile.email ??
                "—"
              }
            />

            <InfoRow
              label="Residency Start Date"
              value={
                formatDate(
                  profile.residency_start_date
                )
              }
              last
            />
          </SectionCard>

          <View
            style={
              styles.twoColumn
            }
          >
            <MiniCard
              label="Occupation"
              value={
                profile.occupation ??
                "Not specified"
              }
            />

            <MiniCard
              label="Education"
              value={
                profile.educational_attainment ??
                "Not specified"
              }
            />
          </View>

          <SectionCard
            title="Registrations & Special Sectors"
            subtitle="Classifications recorded by the barangay."
          >
            <View
              style={
                styles.sectorGrid
              }
            >
              <SectorCard
                label="Registered Voter"
                active={
                  profile.is_voter
                }
                helper={
                  profile.is_voter &&
                  profile.precinct_number
                    ? `Precinct: ${profile.precinct_number}`
                    : undefined
                }
              />

              <SectorCard
                label="4Ps"
                active={
                  profile.is_4ps
                }
              />

              <SectorCard
                label="PWD"
                active={
                  profile.is_pwd
                }
                helper={
                  profile.is_pwd &&
                  profile.pwd_id_number
                    ? `ID: ${profile.pwd_id_number}`
                    : undefined
                }
              />

              <SectorCard
                label="Senior Citizen"
                active={
                  profile.is_senior_citizen
                }
                helper={
                  profile.is_senior_citizen &&
                  profile.senior_citizen_id_number
                    ? `ID: ${profile.senior_citizen_id_number}`
                    : undefined
                }
              />

              <SectorCard
                label="Solo Parent"
                active={
                  profile.is_solo_parent
                }
                helper={
                  profile.is_solo_parent &&
                  profile.solo_parent_id_number
                    ? `ID: ${profile.solo_parent_id_number}`
                    : undefined
                }
              />

              <SectorCard
                label="Indigenous People"
                active={
                  profile.is_indigenous_people
                }
              />
            </View>
          </SectionCard>

          <SectionCard
            title="Emergency Contact"
            subtitle="Contact information recorded for emergencies."
          >
            <View
              style={
                styles.grid
              }
            >
              <InfoItem
                label="Name"
                value={
                  profile.emergency_contact_name ??
                  "—"
                }
              />

              <InfoItem
                label="Contact Number"
                value={
                  profile.emergency_contact_number ??
                  "—"
                }
              />

              <InfoItem
                label="Relationship"
                value={
                  profile.emergency_contact_relationship ??
                  "—"
                }
              />
            </View>
          </SectionCard>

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
              Need to update your information?
            </Text>

            <Text
              style={
                styles.noticeText
              }
            >
              Contact barangay staff if any official information shown here needs to be corrected.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  function SectionCard({
    title,
    subtitle,
    children,
  }: {
    title: string
    subtitle: string
    children: ReactNode
  }) {
    return (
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
          {title}
        </Text>

        <Text
          style={
            styles.cardSubtitle
          }
        >
          {subtitle}
        </Text>

        {children}
      </View>
    )
  }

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

  function InfoRow({
    label,
    value,
    helper,
    last = false,
  }: {
    label: string
    value: string
    helper?: string
    last?: boolean
  }) {
    return (
      <View
        style={[
          styles.infoRow,
          !last &&
            styles.infoRowBorder,
        ]}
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

        {helper ? (
          <Text
            style={
              styles.helperText
            }
          >
            {helper}
          </Text>
        ) : null}
      </View>
    )
  }

  function MiniCard({
    label,
    value,
  }: {
    label: string
    value: string
  }) {
    return (
      <View
        style={
          styles.miniCard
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
            styles.miniCardValue
          }
        >
          {value}
        </Text>
      </View>
    )
  }

  function SectorCard({
    label,
    active,
    helper,
  }: {
    label: string
    active: boolean
    helper?: string
  }) {
    return (
      <View
        style={
          styles.sectorCard
        }
      >
        <Text
          style={
            styles.sectorTitle
          }
        >
          {label}
        </Text>

        <View
          style={[
            styles.statusBadge,
            active
              ? styles.statusBadgeActive
              : styles.statusBadgeInactive,
          ]}
        >
          <View
            style={[
              styles.statusDot,
              active
                ? styles.statusDotActive
                : styles.statusDotInactive,
            ]}
          />

          <Text
            style={[
              styles.statusBadgeText,
              active
                ? styles.statusTextActive
                : styles.statusTextInactive,
            ]}
          >
            {active
              ? "Yes"
              : "No"}
          </Text>
        </View>

        {helper ? (
          <Text
            style={
              styles.helperText
            }
          >
            {helper}
          </Text>
        ) : null}
      </View>
    )
  }

  function Badge({
    label,
    active = false,
  }: {
    label: string
    active?: boolean
  }) {
    return (
      <View
        style={[
          styles.badge,
          active
            ? styles.badgeActive
            : styles.badgeNeutral,
        ]}
      >
        <Text
          style={[
            styles.badgeText,
            active
              ? styles.badgeTextActive
              : styles.badgeTextNeutral,
          ]}
        >
          {label}
        </Text>
      </View>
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
      },

      profileCard: {
        alignItems: "center",
        marginBottom: 16,
        padding: 22,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 18,
        backgroundColor:
          "#FFFFFF",
      },

      avatar: {
        width: 70,
        height: 70,
        alignItems: "center",
        justifyContent:
          "center",
        borderRadius: 22,
        backgroundColor:
          "#D1FAE5",
      },

      avatarText: {
        color: "#047857",
        fontSize: 24,
        fontWeight: "800",
      },

      profileName: {
        marginTop: 14,
        color: "#0F172A",
        fontSize: 20,
        fontWeight: "700",
        textAlign: "center",
      },

      residentNumber: {
        marginTop: 4,
        color: "#64748B",
        fontSize: 13,
        fontWeight: "600",
      },

      badgeRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent:
          "center",
        gap: 7,
        marginTop: 14,
      },

      badge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
      },

      badgeActive: {
        backgroundColor:
          "#ECFDF5",
      },

      badgeNeutral: {
        backgroundColor:
          "#F1F5F9",
      },

      badgeText: {
        fontSize: 11,
        fontWeight: "700",
      },

      badgeTextActive: {
        color: "#047857",
      },

      badgeTextNeutral: {
        color: "#475569",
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
        marginBottom: 17,
        color: "#64748B",
        fontSize: 12,
        lineHeight: 18,
      },

      grid: {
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
        textTransform:
          "uppercase",
        letterSpacing: 0.7,
      },

      infoValue: {
        marginTop: 5,
        color: "#0F172A",
        fontSize: 14,
        fontWeight: "600",
      },

      infoRow: {
        paddingVertical: 13,
      },

      infoRowBorder: {
        borderBottomWidth: 1,
        borderBottomColor:
          "#F1F5F9",
      },

      helperText: {
        marginTop: 5,
        color: "#94A3B8",
        fontSize: 11,
        textTransform:
          "capitalize",
      },

      twoColumn: {
        flexDirection: "row",
        justifyContent:
          "space-between",
        marginBottom: 16,
      },

      miniCard: {
        width: "48%",
        padding: 16,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 16,
        backgroundColor:
          "#FFFFFF",
      },

      miniCardValue: {
        marginTop: 8,
        color: "#0F172A",
        fontSize: 14,
        fontWeight: "700",
      },

      sectorGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent:
          "space-between",
        rowGap: 10,
      },

      sectorCard: {
        width: "48%",
        minHeight: 110,
        padding: 13,
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 14,
        backgroundColor:
          "#F8FAFC",
      },

      sectorTitle: {
        color: "#334155",
        fontSize: 12,
        fontWeight: "700",
      },

      statusBadge: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        marginTop: 10,
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 999,
      },

      statusBadgeActive: {
        backgroundColor:
          "#ECFDF5",
      },

      statusBadgeInactive: {
        backgroundColor:
          "#E2E8F0",
      },

      statusDot: {
        width: 6,
        height: 6,
        borderRadius: 99,
      },

      statusDotActive: {
        backgroundColor:
          "#10B981",
      },

      statusDotInactive: {
        backgroundColor:
          "#94A3B8",
      },

      statusBadgeText: {
        fontSize: 10,
        fontWeight: "700",
      },

      statusTextActive: {
        color: "#047857",
      },

      statusTextInactive: {
        color: "#475569",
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
        color: "#0F172A",
        fontSize: 14,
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

    })
