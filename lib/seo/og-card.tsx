import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SOCIAL_IMAGE_ALT =
  "HOA Bud — Where does it say that? I'll show you the page.";

export const SOCIAL_IMAGE_SIZE = {
  width: 1200,
  height: 630
} as const;

export const SOCIAL_IMAGE_CONTENT_TYPE = "image/png";

const HOUSE_PATH = "M122 12 L234 104 V232 H72 L10 282 V104 Z";

let boldFontPromise: Promise<Buffer | null> | null = null;

function loadBoldFont(): Promise<Buffer | null> {
  if (!boldFontPromise) {
    boldFontPromise = readFile(
      join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf")
    ).catch(() => null);
  }
  return boldFontPromise;
}

export async function renderSocialCardImage() {
  const boldFont = await loadBoldFont();
  const fontFamily = boldFont ? "BoldBuddySans" : "sans-serif";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF8F4",
          padding: "40px 44px",
          color: "#152232",
          fontFamily
        }}
      >
        {/* Main Bold Buddy Frame */}
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#F2EFE8",
            border: "3px solid #152232",
            borderRadius: "8px",
            boxShadow: "10px 10px 0px #152232",
            padding: "36px 44px"
          }}
        >
          {/* Top header bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%"
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#86B16C",
                border: "3px solid #152232",
                borderRadius: "8px",
                boxShadow: "4px 4px 0px #152232",
                padding: "10px 18px",
                fontSize: "20px",
                fontWeight: 700,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: "#152232"
              }}
            >
              Page-Cited HOA &amp; CAM AI
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#FFFDF9",
                border: "3px solid #152232",
                borderRadius: "8px",
                boxShadow: "4px 4px 0px #152232",
                padding: "10px 20px",
                fontSize: "22px",
                fontWeight: 700,
                color: "#152232"
              }}
            >
              hoabud.com
            </div>
          </div>

          {/* Center Hero Row */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "44px",
              width: "100%"
            }}
          >
            {/* Mascot sticker card */}
            <div
              style={{
                display: "flex",
                position: "relative",
                width: "280px",
                height: "280px",
                flexShrink: 0
              }}
            >
              {/* Blue offset backing block */}
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  top: "14px",
                  left: "14px",
                  width: "262px",
                  height: "262px",
                  backgroundColor: "#4198CE",
                  border: "3px solid #152232",
                  borderRadius: "8px",
                  boxShadow: "6px 6px 0px #152232"
                }}
              />
              {/* Paper sticker housing Bud */}
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "262px",
                  height: "262px",
                  backgroundColor: "#FFFDF9",
                  border: "3px solid #152232",
                  borderRadius: "8px",
                  padding: "20px"
                }}
              >
                <svg width="214" height="214" viewBox="-33 -9 310 310">
                  <path
                    d={HOUSE_PATH}
                    fill="#152232"
                    stroke="#152232"
                    strokeWidth="28"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    transform="translate(8, 8)"
                  />
                  <path
                    d={HOUSE_PATH}
                    fill="#FFFDF9"
                    stroke="#152232"
                    strokeWidth="28"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={HOUSE_PATH}
                    fill="#FFFDF9"
                    stroke="#4198CE"
                    strokeWidth="15"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle cx="78" cy="146" r="14" fill="#4198CE" />
                  <path
                    d="M152 150 Q169 128 186 150"
                    fill="none"
                    stroke="#4198CE"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path d="M101 169 h44 a22 22 0 0 1 -44 0z" fill="#86B16C" />
                </svg>
              </div>
            </div>

            {/* Brand Title + Tagline Callout */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "84px",
                  fontWeight: 700,
                  lineHeight: 0.96,
                  letterSpacing: "-0.04em",
                  color: "#152232"
                }}
              >
                HOA Bud
              </div>

              <div
                style={{
                  display: "flex",
                  marginTop: "22px",
                  backgroundColor: "#FEF08A",
                  border: "3px solid #152232",
                  borderRadius: "8px",
                  boxShadow: "6px 6px 0px #152232",
                  padding: "18px 24px",
                  fontSize: "34px",
                  fontWeight: 700,
                  lineHeight: 1.22,
                  letterSpacing: "-0.02em",
                  color: "#152232"
                }}
              >
                Where does it say that? I&apos;ll show you the page.
              </div>
            </div>
          </div>

          {/* Bottom value pills */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%"
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "14px"
              }}
            >
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#FFFDF9",
                  border: "3px solid #152232",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#152232"
                }}
              >
                CC&amp;Rs · Bylaws · Amendments
              </div>
              <div
                style={{
                  display: "flex",
                  backgroundColor: "#4198CE",
                  border: "3px solid #152232",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#152232"
                }}
              >
                OCR + Exact Page Highlights
              </div>
            </div>

            <div
              style={{
                display: "flex",
                backgroundColor: "#FFFDF9",
                border: "3px solid #152232",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "20px",
                fontWeight: 700,
                color: "#152232"
              }}
            >
              14-Day Free Trial
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...SOCIAL_IMAGE_SIZE,
      ...(boldFont
        ? {
            fonts: [
              {
                name: "BoldBuddySans",
                data: boldFont,
                style: "normal",
                weight: 700
              }
            ]
          }
        : {})
    }
  );
}
