import * as Print from "expo-print"
import QRCode from "qrcode"

export type MobileCertificateRequest = {
  id: string
  request_number: string
  status: string
  requested_at: string | null
  issued_at: string | null
  purpose: string | null
  business_name: string | null
  business_address: string | null
  certificate_number: string | null
  verification_token: string | null

  residents?: {
    first_name?: string | null
    middle_name?: string | null
    last_name?: string | null
    suffix?: string | null
    house_number?: string | null
    street?: string | null

    puroks?: {
      name?: string | null
    } | null
  } | null

  certificate_types?: {
    code?: string | null
    name?: string | null
  } | null
}

const BARANGAY_NAME =
  "Laoac"

const MUNICIPALITY_NAME =
  "Pozorrubio"

const PROVINCE_NAME =
  "Pangasinan"

const COUNTRY_NAME =
  "Republic of the Philippines"

const WEB_APP_URL =
  process.env.EXPO_PUBLIC_WEB_APP_URL
    ?.trim()
    .replace(/\/+$/, "")

function escapeHtml(
  value:
    | string
    | null
    | undefined
) {
  return String(
    value ?? ""
  )
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#039;"
    )
}

function getResidentName(
  request: MobileCertificateRequest
) {
  const resident =
    request.residents

  if (!resident) {
    return "Unknown Resident"
  }

  return [
    resident.first_name,
    resident.middle_name,
    resident.last_name,
    resident.suffix,
  ]
    .filter(Boolean)
    .join(" ")
}

function getResidentAddress(
  request: MobileCertificateRequest
) {
  const resident =
    request.residents

  if (!resident) {
    return BARANGAY_NAME
  }

  return [
    resident.house_number,
    resident.street,
    resident.puroks?.name,
    BARANGAY_NAME,
  ]
    .filter(Boolean)
    .join(", ")
}

function formatDate(
  value:
    | string
    | null
    | undefined
) {
  if (!value) {
    return ""
  }

  const date =
    new Date(value)

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return ""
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

function getCertificateTitle(
  request: MobileCertificateRequest
) {
  return (
    request.certificate_types
      ?.name ??
    "Barangay Certificate"
  ).toUpperCase()
}

function getCertificateBody(
  request: MobileCertificateRequest
) {
  const residentName =
    getResidentName(
      request
    )

  const address =
    getResidentAddress(
      request
    )

  const purpose =
    request.purpose?.trim() ||
    "the stated purpose"

  const code =
    request.certificate_types
      ?.code

  switch (code) {
    case "RESIDENCY":
      return [
        "TO WHOM IT MAY CONCERN:",
        "",
        `This is to certify that ${residentName} is a bona fide resident of ${address}.`,
        "",
        `This certification is issued upon the request of the above-named person for the purpose of ${purpose}.`,
      ]

    case "INDIGENCY":
      return [
        "TO WHOM IT MAY CONCERN:",
        "",
        `This is to certify that ${residentName}, a resident of ${address}, has requested a Certificate of Indigency from this Barangay.`,
        "",
        `This certification is issued for the purpose of ${purpose}.`,
      ]

    case "BUSINESS_CLEARANCE":
      return [
        "TO WHOM IT MAY CONCERN:",
        "",
        `This is to certify that ${residentName}, a resident of ${address}, has applied for Barangay Business Clearance for the business described below.`,
        "",
        `Business Name: ${request.business_name ?? "N/A"}`,
        `Business Address: ${request.business_address ?? "N/A"}`,
        "",
        `This clearance is issued for the purpose of ${purpose}.`,
      ]

    case "GOOD_MORAL":
      return [
        "TO WHOM IT MAY CONCERN:",
        "",
        `This is to certify that ${residentName} is a resident of ${address}.`,
        "",
        `This Certificate of Good Moral Character is issued upon the resident's request for the purpose of ${purpose}.`,
      ]

    case "BARANGAY_CLEARANCE":
    default:
      return [
        "TO WHOM IT MAY CONCERN:",
        "",
        `This is to certify that ${residentName} is a bona fide resident of ${address}.`,
        "",
        `This Barangay Clearance is issued upon request for the purpose of ${purpose}.`,
      ]
  }
}

function buildBodyHtml(
  request: MobileCertificateRequest
) {
  return getCertificateBody(
    request
  )
    .map(
      (paragraph) => {
        if (!paragraph) {
          return '<div class="paragraph-spacer"></div>'
        }

        return `<p>${escapeHtml(
          paragraph
        )}</p>`
      }
    )
    .join("")
}

export async function openCertificatePdf(
  request: MobileCertificateRequest
) {
  if (
    request.status
      .trim()
      .toLowerCase() !==
    "issued"
  ) {
    throw new Error(
      "Only issued certificates can be opened."
    )
  }

  if (
    !request.certificate_number
  ) {
    throw new Error(
      "Certificate number is missing."
    )
  }

  if (
    !request.verification_token
  ) {
    throw new Error(
      "Verification token is missing."
    )
  }

  if (!WEB_APP_URL) {
    throw new Error(
      "EXPO_PUBLIC_WEB_APP_URL is missing from the mobile app environment."
    )
  }

  const verificationUrl =
    `${WEB_APP_URL}/verify/${encodeURIComponent(
      request.verification_token
    )}`

  const qrSvg =
    await QRCode.toString(
      verificationUrl,
      {
        type: "svg",
        width: 150,
        margin: 1,
        errorCorrectionLevel:
          "M",
      }
    )

  const issuedDate =
    formatDate(
      request.issued_at
    )

  const title =
    getCertificateTitle(
      request
    )

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1"
  />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      font-family: Arial, Helvetica, sans-serif;
    }

    .page {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      padding: 20mm;
    }

    .outer-border {
      position: absolute;
      top: 10mm;
      right: 10mm;
      bottom: 10mm;
      left: 10mm;
      border: 1.6px solid #111827;
      pointer-events: none;
    }

    .inner-border {
      position: absolute;
      top: 13mm;
      right: 13mm;
      bottom: 13mm;
      left: 13mm;
      border: 0.8px solid #64748b;
      pointer-events: none;
    }

    .header {
      text-align: center;
      line-height: 1.4;
    }

    .country {
      font-size: 11pt;
    }

    .province,
    .municipality {
      font-size: 12pt;
    }

    .barangay {
      margin-top: 4px;
      font-size: 17pt;
      font-weight: 700;
    }

    .office {
      margin-top: 3px;
      font-size: 11pt;
      font-weight: 700;
    }

    .divider {
      margin: 7mm 0 8mm;
      border-top: 1.4px solid #111827;
    }

    .certificate-title {
      text-align: center;
      font-size: 19pt;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    .body {
      margin-top: 12mm;
      font-size: 12pt;
      line-height: 1.65;
      text-align: justify;
    }

    .body p {
      margin: 0;
    }

    .paragraph-spacer {
      height: 5mm;
    }

    .issued {
      margin-top: 10mm;
      font-size: 12pt;
      line-height: 1.5;
    }

    .signature {
      width: 64mm;
      margin-top: 22mm;
      margin-left: auto;
      text-align: center;
    }

    .signature-line {
      border-top: 1px solid #111827;
      padding-top: 5px;
      font-size: 11pt;
      font-weight: 700;
    }

    .signature-caption {
      margin-top: 4px;
      font-size: 8.5pt;
    }

    .verification {
      position: absolute;
      left: 20mm;
      right: 20mm;
      bottom: 29mm;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 10mm;
    }

    .qr {
      width: 31mm;
      text-align: center;
      font-size: 8pt;
    }

    .qr svg {
      display: block;
      width: 30mm;
      height: 30mm;
      margin: 0 auto 2mm;
    }

    .details {
      flex: 1;
      text-align: right;
      font-size: 8.5pt;
      line-height: 1.6;
      word-break: break-word;
    }

    .footer {
      position: absolute;
      left: 20mm;
      right: 20mm;
      bottom: 17mm;
      text-align: center;
      color: #475569;
      font-size: 7.5pt;
    }
  </style>
</head>
<body>
  <main class="page">
    <div class="outer-border"></div>
    <div class="inner-border"></div>

    <header class="header">
      <div class="country">${escapeHtml(
        COUNTRY_NAME
      )}</div>
      <div class="province">${escapeHtml(
        PROVINCE_NAME
      )}</div>
      <div class="municipality">${escapeHtml(
        MUNICIPALITY_NAME
      )}</div>
      <div class="barangay">${escapeHtml(
        BARANGAY_NAME
      )}</div>
      <div class="office">
        OFFICE OF THE PUNONG BARANGAY
      </div>
    </header>

    <div class="divider"></div>

    <div class="certificate-title">
      ${escapeHtml(title)}
    </div>

    <section class="body">
      ${buildBodyHtml(request)}
    </section>

    <section class="issued">
      Issued this
      ${escapeHtml(
        issuedDate ||
          "__________"
      )}
      at
      ${escapeHtml(
        `${BARANGAY_NAME}, ${MUNICIPALITY_NAME}, ${PROVINCE_NAME}`
      )}.
    </section>

    <section class="signature">
      <div class="signature-line">
        PUNONG BARANGAY
      </div>
      <div class="signature-caption">
        Signature over printed name
      </div>
    </section>

    <section class="verification">
      <div class="qr">
        ${qrSvg}
        <div>Scan to verify</div>
      </div>

      <div class="details">
        <div>
          Certificate No.:
          ${escapeHtml(
            request.certificate_number
          )}
        </div>
        <div>
          Request No.:
          ${escapeHtml(
            request.request_number
          )}
        </div>
        <div>
          Verification ID:
          ${escapeHtml(
            request.verification_token
          )}
        </div>
      </div>
    </section>

    <footer class="footer">
      This document was generated by the Barangay Management System.
    </footer>
  </main>
</body>
</html>
`

  await Print.printAsync({
    html,
  })
}
