import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
/* Standalone (Render) build: Muse SDK helpers/actions are shimmed
   locally — see api.ts (server.mjs routes), sdk-shim.tsx, fields.ts. */
import { SafeAreaTopScrim, setFailureNoticeText, fileToBase64 } from "./sdk-shim";
import { FIELDS } from "./fields";
import { api, type ApiResponse } from "./api";
import latteImg from "./assets/latte.jpg";
import frappeImg from "./assets/frappe.jpg";
import coffeeFrappeImg from "./assets/coffeefrappe.jpg";
import caramelFrappeImg from "./assets/caramelfrappe.jpg";
import mojitoImg from "./assets/mojito.jpg";
import cakeImg from "./assets/cake.jpg";
import cheesecakeImg from "./assets/cheesecake.jpg";
import sandwichImg from "./assets/sandwich.jpg";
import promoTresRedImg from "./assets/promo-tres-red.jpg";
import promoTresGreenImg from "./assets/promo-tres-green.jpg";
import promoMatchaImg from "./assets/promo-matcha.jpg";
import promoTresGreenHdImg from "./assets/promo-tres-green-hd.jpg";
import promoBelgianImg from "./assets/promo-belgian.jpg";
import promoHelloDecemberImg from "./assets/promo-hello-december.jpg";
import promoOrderSaysImg from "./assets/promo-order-says.jpg";
import promoTalabatImg from "./assets/promo-talabat.jpg";
import promoStrawberryMojitoImg from "./assets/promo-strawberry-mojito.jpg";
import promoGrandOpeningVideo from "./assets/promo-grand-opening.mp4";
import promoGrandOpeningPoster from "./assets/promo-grand-opening-poster.jpg";
import mokaLogoImg from "./assets/moka-logo.png";
import heroBgVideo from "./assets/hero-bg.mp4";
import heroBgPoster from "./assets/hero-bg-poster.jpg";
import voiceExecutingClip from "./assets/voice-executing.mp3";
import voicePreparingClip from "./assets/voice-preparing.mp3";
import voiceReadyClip from "./assets/voice-ready.mp3";
import voicePickedClip from "./assets/voice-picked.mp3";
import voiceCancelledClip from "./assets/voice-cancelled.mp3";
import voiceTestClip from "./assets/voice-test.mp3";
import voiceAddedClip from "./assets/voice-added.mp3";
import voiceOrderOpenClip from "./assets/voice-order-open.mp3";
import voiceOrderReviewClip from "./assets/voice-order-review.mp3";
import voiceOrderRetryClip from "./assets/voice-order-retry.mp3";

const CAT_PHOTO: Record<string, string> = {
  "قهوة ساخنة": latteImg, "قهوة مثلجة": caramelFrappeImg, "ماتشا": mojitoImg,
  "فرابيه": frappeImg, "موهيتو": mojitoImg, "سموذي": mojitoImg,
  "مشروبات أخرى": latteImg, "معجنات": cakeImg, "حلويات": cheesecakeImg,
  "ساندويتشات": sandwichImg, "سلطات": sandwichImg, "كوكيز": cakeImg,
  "شاي وعصير": mojitoImg, "مشروبات غازية": mojitoImg,
};
const ITEM_PHOTO: Record<string, string> = {
  "كابتشينو": latteImg, "لاتيه كراميل مملح مثلج": caramelFrappeImg,
  "قهوة فرابيه": coffeeFrappeImg, "كراميل فرابيه": caramelFrappeImg,
  "تشيز كيك التوت الأزرق": cheesecakeImg, "كيك ماتيلدا": cakeImg,
};
const photoFor = (i: MenuItem) => ITEM_PHOTO[i.nameAr] ?? CAT_PHOTO[i.category] ?? latteImg;

/* Instagram highlight covers: thin white line icons on red circles */
function HighlightIcon({ name }: { name: string }) {
  const L = { fill: "none", stroke: "#ffffff", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const body = (() => {
    switch (name) {
      case "camera": return (<>
        <rect x="7" y="15" width="30" height="22" rx="4" {...L} />
        <path d="M16 15l3-5h8l3 5" {...L} />
        <circle cx="22" cy="26" r="6" {...L} />
        <path d="M37.5 12.5s-4.5-3-4.5-6a2.6 2.6 0 0 1 4.5-1.8A2.6 2.6 0 0 1 42 6.5c0 3-4.5 6-4.5 6z" fill="#ffffff" /></>);
      case "drink": return (<>
        <path d="M29 5L25 15" {...L} />
        <path d="M13 15h22l-2.6 27H15.6z" {...L} />
        <path d="M14.5 23h19" {...L} />
        <circle cx="21" cy="31" r="1.6" fill="#ffffff" /><circle cx="28" cy="36" r="1.6" fill="#ffffff" /></>);
      case "balloon": return (<>
        <path d="M24 34S10 25 10 15.5A7.5 7.5 0 0 1 24 10a7.5 7.5 0 0 1 14 5.5C38 25 24 34 24 34z" {...L} />
        <path d="M24 34c0 4-3 4-3 8" {...L} /></>);
      case "fireworks": return (<>
        <path d="M24 24V8M24 24L13 13M24 24l11-11M24 24H9M24 24h15M24 24l-9 10M24 24l9 10M24 24v13" {...L} />
        <circle cx="24" cy="5" r="1.7" fill="#ffffff" /><circle cx="10" cy="10" r="1.7" fill="#ffffff" />
        <circle cx="38" cy="10" r="1.7" fill="#ffffff" /><circle cx="6" cy="24" r="1.7" fill="#ffffff" />
        <circle cx="42" cy="24" r="1.7" fill="#ffffff" /></>);
      case "pin": return (<>
        <path d="M24 42S11 31 11 19.5a13 13 0 0 1 26 0C37 31 24 42 24 42z" {...L} />
        <circle cx="24" cy="19" r="5" {...L} /></>);
      case "sandwich": return (<>
        <path d="M8 20a16 9 0 0 1 32 0z" {...L} />
        <path d="M9 25c3 3 6-2 9 0s6-2 9 0 6-2 9 0" {...L} />
        <path d="M9 31h30M10 37h28" {...L} /></>);
      default: return (<text x="24" y="31" textAnchor="middle" fontSize="17" fontWeight="700" fill="#ffffff">سحور</text>);
    }
  })();
  return <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden focusable="false">{body}</svg>;
}

/* Golden smiley disc — the reference's playful face motif, in Moka wheat */
function Smiley({ size = 56, bg = "var(--wheat)" }: { size?: number; bg?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="anim-bounce-soft shrink-0">
      <circle cx="50" cy="50" r="47" fill={bg} />
      <ellipse cx="36" cy="42" rx="5" ry="11" fill="#3b2314" />
      <ellipse cx="64" cy="42" rx="5" ry="11" fill="#3b2314" />
      <path d="M28 62a26 20 0 0 0 44 0" fill="none" stroke="#3b2314" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* Rotating circular-text badge (branch stamp), wheat heart in the middle */
function RotatingBadge({ size = 132 }: { size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 120 120" className="anim-spin-slow w-full h-full">
        <circle cx="60" cy="60" r="58" fill="#fff8ec" />
        <defs><path id="badge-circle" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" /></defs>
        <text fontFamily="Montserrat, sans-serif" fontWeight="600" fontSize="11.5" letterSpacing="3.5" fill="#3b2314">
          <textPath href="#badge-circle">ZAHRAA EL MAADI • MOKA BISTRO • OPEN NOW •</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[var(--brand-red)]">
        <FlatIcon name="heart" className="w-9 h-9 anim-bounce-soft" />
      </span>
    </div>
  );
}



setFailureNoticeText(() => "حصلت مشكلة، حاول تاني");

type MenuItem = ApiResponse<typeof api, "getMenu">["items"][number];
type Order = ApiResponse<typeof api, "getOrders">["orders"][number];
type Status = Order["status"];

const CAT_META: Record<string, { icon: string; color: string }> = {
  "قهوة ساخنة": { icon: "cup", color: "#d90429" },
  "قهوة مثلجة": { icon: "iced", color: "#077a3d" },
  "ماتشا": { icon: "matcha", color: "#0e9f4e" },
  "فرابيه": { icon: "frappe", color: "#d90429" },
  "موهيتو": { icon: "mojito", color: "#0e9f4e" },
  "سموذي": { icon: "smoothie", color: "#d90429" },
  "مشروبات أخرى": { icon: "choc", color: "#8a4b2a" },
  "معجنات": { icon: "donut", color: "#c07f13" },
  "حلويات": { icon: "cake", color: "#d90429" },
  "ساندويتشات": { icon: "sandwich", color: "#077a3d" },
  "سلطات": { icon: "salad", color: "#0e9f4e" },
  "كوكيز": { icon: "cookie", color: "#c97b2d" },
  "شاي وعصير": { icon: "tea", color: "#c07f13" },
  "مشروبات غازية": { icon: "soda", color: "#077a3d" },
};
/* Promo background rotation: vivid red / vivid green sections, alternating */
const POSTERS = ["poster-red", "poster-green"] as const;
/* Every category gets its own ambient motion in its section header */
const CAT_ANIM: Record<string, { cls: string; deco: string }> = {
  "قهوة ساخنة": { cls: "anim-sway", deco: "bean" },
  "قهوة مثلجة": { cls: "anim-twinkle", deco: "sparkle" },
  "ماتشا": { cls: "anim-sway", deco: "leaf" },
  "فرابيه": { cls: "anim-swirl", deco: "cookie" },
  "موهيتو": { cls: "anim-sway", deco: "leaf" },
  "سموذي": { cls: "anim-floaty", deco: "heart" },
  "مشروبات أخرى": { cls: "anim-bounce-soft", deco: "choc" },
  "معجنات": { cls: "anim-wiggle", deco: "donut" },
  "حلويات": { cls: "anim-bounce-soft", deco: "cake" },
  "ساندويتشات": { cls: "anim-floaty", deco: "sandwich" },
  "سلطات": { cls: "anim-sway", deco: "leaf" },
  "كوكيز": { cls: "anim-swirl", deco: "cookie" },
  "شاي وعصير": { cls: "anim-floaty", deco: "tea" },
  "مشروبات غازية": { cls: "anim-bubble", deco: "soda" },
};
const REVEAL_VARIANTS = ["rise", "right", "zoom", "left", "tilt"] as const;
const NOTE_HINT: Record<string, string> = {
  "قهوة ساخنة": "سكر قليل، شوت زيادة، لبن شوفان…",
  "قهوة مثلجة": "من غير ثلج، سكر قليل، شوت زيادة…",
  "ماتشا": "سكر قليل، لبن شوفان، ثلج قليل…",
  "فرابيه": "كريمة زيادة، من غير كريمة، سكر قليل…",
  "موهيتو": "نعناع زيادة، سكر قليل، ثلج قليل…",
  "سموذي": "من غير سكر، عسل زيادة…",
  "ساندويتشات": "من غير بصل، صوص زيادة، محمّص أكتر…",
  "سلطات": "من غير جبنة، دريسنج على جنب…",
};
const STATUS_AR: Record<Status, string> = {
  new: "RECEIVED · تم استلام الطلب", preparing: "PREPARING · جاري التجهيز", ready: "READY · جاهز للاستلام",
  picked: "PICKED UP · تم الاستلام", cancelled: "CANCELLED · اتلغى",
};
/* English category names — bilingual labels everywhere, Instagram style */
const CAT_EN: Record<string, string> = {
  "قهوة ساخنة": "Hot Coffee", "قهوة مثلجة": "Iced Coffee", "ماتشا": "Matcha",
  "فرابيه": "Frappe", "موهيتو": "Mojito", "سموذي": "Smoothie",
  "مشروبات أخرى": "More Drinks", "معجنات": "Bakery", "حلويات": "Desserts",
  "ساندويتشات": "Sandwiches", "سلطات": "Salads", "كوكيز": "Cookies",
  "شاي وعصير": "Tea & Juice", "مشروبات غازية": "Soft Drinks",
};
/* Small tracked-capital English accent that sits beside Arabic text */
function En({ children, className = "" }: { children: string; className?: string }) {
  return <span dir="ltr" className={`en-tag ${className}`}>{children}</span>;
}

/* ===== Flat illustration icon set: solid shapes, clean lines, two tones ===== */
function FlatIcon({ name, className = "w-6 h-6", style }: {
  name: string; className?: string; style?: CSSProperties;
}) {
  const S = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const W = { fill: "#ffffff", opacity: 0.55 } as const;
  const body = (() => {
    switch (name) {
      case "iced": return (<>
        <path d="M31 5 L26 17" {...S} stroke="#e3a72f" />
        <path d="M14 16h20l-2.5 26h-15z" fill="currentColor" />
        <rect x="19" y="22" width="7" height="7" rx="1.5" {...W} transform="rotate(-12 22 25)" />
        <rect x="26" y="31" width="7" height="7" rx="1.5" {...W} transform="rotate(14 29 34)" />
        <path d="M12 16h24" {...S} /></>);
      case "matcha": return (<>
        <path d="M24 6c5.5 1 9 5 9 11-5.5-1-9-5-9-11z" fill="#e3a72f" />
        <path d="M8 25h32a16 13 0 0 1-32 0z" fill="currentColor" />
        <ellipse cx="24" cy="25" rx="16" ry="3.5" {...W} />
        <path d="M17 43h14" {...S} /></>);
      case "frappe": return (<>
        <path d="M32 5 L27 16" {...S} stroke="#e3a72f" />
        <circle cx="17" cy="16" r="6" fill="currentColor" opacity=".55" />
        <circle cx="25" cy="12" r="7" fill="currentColor" opacity=".75" />
        <circle cx="32" cy="16" r="6" fill="currentColor" opacity=".55" />
        <path d="M14 20h20l-2.5 22h-15z" fill="currentColor" />
        <path d="M17 29h14" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".5" /></>);
      case "mojito": return (<>
        <path d="M17 15c-4-5-3-10 1-13 3 4 3 9-1 13z" fill="#0e9f4e" />
        <path d="M24 14c0-6 4-10 9-11 0 6-4 10-9 11z" fill="#12b76a" />
        <circle cx="35" cy="17" r="6" fill="none" stroke="#e3a72f" strokeWidth="3" />
        <path d="M14 19h20l-2.5 23h-15z" fill="currentColor" />
        <circle cx="21" cy="30" r="2.4" {...W} /><circle cx="28" cy="36" r="2.4" {...W} /></>);
      case "smoothie": return (<>
        <path d="M31 5 L26 17" {...S} stroke="#e3a72f" />
        <path d="M14 16h20l-2.5 26h-15z" fill="currentColor" />
        <circle cx="24" cy="31" r="6.5" {...W} />
        <path d="M24 25c1-3 4-4 6-4-1 3-3 4-6 4z" fill="#0e9f4e" /></>);
      case "choc": return (<>
        <path d="M18 12c-2-3 2-4 0-7M27 12c-2-3 2-4 0-7" {...S} opacity=".6" />
        <rect x="11" y="17" width="23" height="22" rx="5" fill="currentColor" />
        <path d="M34 22h3a6 6 0 0 1 0 12h-3" {...S} />
        <path d="M22.5 33s-5-3.4-5-7a2.9 2.9 0 0 1 5-2 2.9 2.9 0 0 1 5 2c0 3.6-5 7-5 7z" fill="#ffffff" opacity=".85" /></>);
      case "donut": return (<>
        <circle cx="24" cy="24" r="16" fill="currentColor" />
        <circle cx="24" cy="24" r="6" fill="rgba(59,35,20,.22)" />
        <path d="M15 16l3 2M30 13l2 3M34 27l-3 2M16 32l3-1" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity=".8" /></>);
      case "cake": return (<>
        <circle cx="34" cy="12" r="4.5" fill="#e3a72f" />
        <path d="M34 8c1-3 3-4 5-4" {...S} stroke="#0e9f4e" />
        <path d="M9 39h30V17L9 29z" fill="currentColor" />
        <path d="M9 34h30" stroke="#ffffff" strokeWidth="3" opacity=".55" />
        <path d="M7 43h34" {...S} /></>);
      case "sandwich": return (<>
        <path d="M8 21a16 9 0 0 1 32 0z" fill="currentColor" />
        <rect x="9" y="25" width="30" height="6" rx="3" fill="#0e9f4e" />
        <rect x="8" y="34" width="32" height="7" rx="3.5" fill="currentColor" opacity=".7" /></>);
      case "salad": return (<>
        <circle cx="15" cy="19" r="6" fill="currentColor" opacity=".6" />
        <circle cx="25" cy="15" r="7" fill="currentColor" />
        <circle cx="34" cy="20" r="6" fill="currentColor" opacity=".75" />
        <path d="M7 27h34a17 13 0 0 1-34 0z" fill="#e3a72f" /></>);
      case "cookie": return (<>
        <circle cx="24" cy="24" r="16" fill="currentColor" />
        <circle cx="18" cy="18" r="2.6" fill="rgba(59,35,20,.4)" /><circle cx="29" cy="16" r="2.2" fill="rgba(59,35,20,.4)" />
        <circle cx="31" cy="28" r="2.6" fill="rgba(59,35,20,.4)" /><circle cx="19" cy="30" r="2.2" fill="rgba(59,35,20,.4)" />
        <circle cx="24" cy="23" r="2" fill="rgba(59,35,20,.4)" /></>);
      case "tea": return (<>
        <path d="M31 20v-9" {...S} opacity=".7" />
        <rect x="28" y="7" width="7" height="7" rx="1.5" fill="#e3a72f" transform="rotate(12 31 10)" />
        <path d="M11 21h23l-3 17H14z" fill="currentColor" />
        <path d="M34 25h2.5a5.5 5.5 0 0 1 0 11H33" {...S} />
        <circle cx="22" cy="30" r="4" {...W} /></>);
      case "soda": return (<>
        <rect x="16" y="7" width="16" height="34" rx="4" fill="currentColor" />
        <rect x="16" y="19" width="16" height="9" {...W} />
        <path d="M20 12h8" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity=".7" /></>);
      case "mic": return (<>
        <rect x="19" y="5" width="10" height="21" rx="5" fill="currentColor" />
        <path d="M13 21a11 11 0 0 0 22 0" {...S} />
        <path d="M24 32v8M16 43h16" {...S} /></>);
      case "cart": return (<>
        <path d="M4 9h6l2.5 5" {...S} />
        <path d="M12 14h32l-4.5 18H16z" fill="currentColor" />
        <path d="M20 20v7M28 20v7M36 20v7" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity=".55" />
        <circle cx="19" cy="39" r="3.5" fill="currentColor" /><circle cx="36" cy="39" r="3.5" fill="currentColor" /></>);
      case "bell": return (<>
        <path d="M14 35V24a10 10 0 0 1 20 0v11l3.5 6h-27z" fill="currentColor" />
        <circle cx="24" cy="44" r="3" fill="currentColor" /></>);
      case "check": return (<>
        <circle cx="24" cy="24" r="17" fill="currentColor" />
        <path d="M16 24.5l5.5 5.5L32 19" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></>);
      case "receipt": return (<>
        <path d="M14 5h20v38l-3.3-2.6L27.4 43l-3.4-2.6L20.6 43l-3.3-2.6L14 43z" fill="currentColor" />
        <path d="M19 14h10M19 21h10M19 28h6" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity=".8" /></>);
      case "wheat": return (<>
        <path d="M24 44V20" {...S} />
        <ellipse cx="24" cy="11" rx="4.5" ry="8" fill="currentColor" />
        <ellipse cx="15" cy="19" rx="4.5" ry="8" fill="currentColor" transform="rotate(-38 15 19)" />
        <ellipse cx="33" cy="19" rx="4.5" ry="8" fill="currentColor" transform="rotate(38 33 19)" />
        <ellipse cx="14" cy="30" rx="4.5" ry="8" fill="currentColor" transform="rotate(-42 14 30)" />
        <ellipse cx="34" cy="30" rx="4.5" ry="8" fill="currentColor" transform="rotate(42 34 30)" /></>);
      case "bean": return (<>
        <ellipse cx="24" cy="24" rx="13" ry="17" fill="currentColor" transform="rotate(20 24 24)" />
        <path d="M19 10c7 8-3 12 3 20" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".55" transform="rotate(20 24 24)" /></>);
      case "leaf": return (<>
        <path d="M39 9C22 11 11 22 10 39c17-1 28-12 29-30z" fill="currentColor" />
        <path d="M14 35C20 26 28 18 36 13" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity=".6" /></>);
      case "sparkle": return (<path d="M24 5l4.5 14.5L43 24l-14.5 4.5L24 43l-4.5-14.5L5 24l14.5-4.5z" fill="currentColor" />);
      case "star": return (<path d="M24 6l5.2 11.6L42 19.4l-9.4 8.6 2.6 12.5L24 34.3l-11.2 6.2 2.6-12.5L6 19.4l12.8-1.8z" fill="currentColor" />);
      case "heart": return (<path d="M24 41S7 30 7 18.5A8.5 8.5 0 0 1 24 13a8.5 8.5 0 0 1 17 5.5C41 30 24 41 24 41z" fill="currentColor" />);
      case "pencil": return (<path d="M33 7l8 8L19 37l-11 3 3-11z" fill="currentColor" />);
      case "pin": return (<>
        <path d="M24 43S10 31 10 19.5a14 14 0 0 1 28 0C38 31 24 43 24 43z" fill="currentColor" />
        <circle cx="24" cy="19" r="5.5" fill="#ffffff" opacity=".9" /></>);
      case "phone": return (<path d="M14 6h6l3 11-5 4a26 26 0 0 0 9 9l4-5 11 3v6a4 4 0 0 1-4 4C22 38 10 26 10 10a4 4 0 0 1 4-4z" fill="currentColor" />);
      case "instagram": return (<>
        <rect x="9" y="9" width="30" height="30" rx="9" {...S} />
        <circle cx="24" cy="24" r="7" {...S} />
        <circle cx="33.5" cy="14.5" r="2.2" fill="currentColor" /></>);
      case "lock": return (<>
        <path d="M15 21v-5a9 9 0 0 1 18 0v5" {...S} />
        <rect x="11" y="21" width="26" height="21" rx="5" fill="currentColor" />
        <circle cx="24" cy="31" r="3.4" fill="#ffffff" opacity=".9" /></>);
      case "sound": return (<>
        <path d="M9 19v10h7l12 10V9L16 19z" fill="currentColor" />
        <path d="M33 17a10 10 0 0 1 0 14M37 13a16 16 0 0 1 0 22" {...S} /></>);
      case "qr": return (<>
        <rect x="7" y="7" width="13" height="13" rx="2" fill="currentColor" />
        <rect x="11" y="11" width="5" height="5" fill="#ffffff" opacity=".9" />
        <rect x="28" y="7" width="13" height="13" rx="2" fill="currentColor" />
        <rect x="32" y="11" width="5" height="5" fill="#ffffff" opacity=".9" />
        <rect x="7" y="28" width="13" height="13" rx="2" fill="currentColor" />
        <rect x="11" y="32" width="5" height="5" fill="#ffffff" opacity=".9" />
        <path d="M28 28h6v6h-6zM38 34h3v7h-7v-3M28 38h3v3h-3z" fill="currentColor" /></>);
      case "money": return (<>
        <rect x="5" y="13" width="38" height="22" rx="4" fill="currentColor" />
        <circle cx="24" cy="24" r="7" fill="#ffffff" opacity=".85" />
        <circle cx="11" cy="19" r="2" {...W} /><circle cx="37" cy="29" r="2" {...W} /></>);
      case "bolt": return (<path d="M27 4L11 28h10l-3 16 17-25H24z" fill="currentColor" />);
      case "play": return (<>
        <circle cx="24" cy="24" r="17" fill="currentColor" />
        <path d="M20 16.5v15l13-7.5z" fill="#ffffff" /></>);
      case "clock": return (<>
        <circle cx="24" cy="24" r="17" {...S} />
        <path d="M24 15v9l7 4" {...S} /></>);
      case "user": return (<>
        <circle cx="24" cy="16" r="8" fill="currentColor" />
        <path d="M8 42a16 12 0 0 1 32 0z" fill="currentColor" /></>);
      case "table": return (<>
        <rect x="6" y="16" width="36" height="5" rx="2.5" fill="currentColor" />
        <path d="M13 21v19M35 21v19" {...S} />
        <path d="M18 12c0-3 3-3 3-6M27 12c0-3 3-3 3-6" {...S} opacity=".6" /></>);
      default: return (<>
        <path d="M17 13c-2.5-3.5 2.5-5 0-8.5M27 13c-2.5-3.5 2.5-5 0-8.5" {...S} opacity=".65" />
        <path d="M9 19h25l-3 18H12z" fill="currentColor" />
        <path d="M34 22h2.5a6 6 0 0 1 0 12H32" {...S} />
        <path d="M13 27h17" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        <path d="M7 43h30" {...S} /></>);
    }
  })();
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} aria-hidden focusable="false">{body}</svg>
  );
}

/* One shared AudioContext for every alert tone. Browsers only let it make
   sound after a real tap, so the cashier primes it once with the
   «فعّل صوت التنبيه» button (primeAlarmAudio) and every later new-order
   alarm reuses that unlocked context — a fresh context per beep, created
   outside a tap, stays suspended and silent. */
let alarmCtx: AudioContext | null = null;
function getAlarmCtx(): AudioContext | null {
  try {
    if (!alarmCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      alarmCtx = new Ctx();
    }
    if (alarmCtx.state === "suspended") void alarmCtx.resume().catch(() => {});
    return alarmCtx;
  } catch { return null; }
}
function tone(ctx: AudioContext, freq: number, at: number, dur: number, peak: number, type: OscillatorType = "triangle") {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.frequency.value = freq; o.type = type;
  g.gain.setValueAtTime(0.001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.02);
  g.gain.setValueAtTime(peak, at + Math.max(0.02, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(at); o.stop(at + dur + 0.02);
}
function beep(times = 2, freq = 880) {
  const ctx = getAlarmCtx();
  if (!ctx) return;
  for (let i = 0; i < times; i++) tone(ctx, freq, ctx.currentTime + i * 0.28, 0.24, 0.5, "sine");
}
/* Loud two-tone cashier alarm: six alternating high pulses (~1.7s) at full
   gain, impossible to miss across the counter. Repeats from CashierView
   until the cashier taps «تمام، شفته». */
function cashierAlarm() {
  const ctx = getAlarmCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.02;
  for (let i = 0; i < 6; i++) {
    tone(ctx, i % 2 === 0 ? 988 : 1319, t0 + i * 0.27, 0.25, 0.9);
    tone(ctx, (i % 2 === 0 ? 988 : 1319) * 2, t0 + i * 0.27, 0.25, 0.25, "sine");
  }
  try { navigator.vibrate?.([300, 120, 300, 120, 300]); } catch { /* optional */ }
}
/* Called inside the cashier's «فعّل صوت التنبيه» tap: unlocks the shared
   context and proves it with the real alarm. Resolves true when running. */
async function primeAlarmAudio(audible = true): Promise<boolean> {
  const ctx = getAlarmCtx();
  if (!ctx) return false;
  try { await ctx.resume(); } catch { /* checked below */ }
  if (ctx.state !== "running") return false;
  if (audible) cashierAlarm();
  return true;
}
function notify(title: string, body: string) {
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body });
  } catch { /* optional */ }
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* optional */ }
}

/* ===== Spoken feedback (النظام الصوتي): the page talks back in Arabic =====
   EVERY spoken prompt on the site is one of the recorded clips below, all
   in the SAME Egyptian-colloquial woman's voice (owner 2026-12-23:
   «عينة مصرية 1 أحلى، ركبها» + «عايزها فى كل حاجه داخل الموقع»).
   There is NO device speech synthesis anywhere: a phone's built-in Arabic
   voice can sound Gulf or robotic, so dynamic text (order number, total,
   the understood voice order) is shown on screen only, never spoken.
   The cashier alarm stays a separate WebAudio tone, untouched by this.
   A real <audio> element primed inside the customer's tap plays reliably.
   Default ON; mute choice kept on this device. */
const VOICE_FEEDBACK_KEY = "moka-voice-feedback";
function voiceFeedbackOn(): boolean {
  try { return localStorage.getItem(VOICE_FEEDBACK_KEY) !== "off"; } catch { return true; }
}
function setVoiceFeedback(on: boolean) {
  try { localStorage.setItem(VOICE_FEEDBACK_KEY, on ? "on" : "off"); } catch { /* private mode */ }
  if (!on) {
    try { voiceAudio?.pause(); } catch { /* optional */ }
  }
}
type VoiceClip = { src: string; text: string };
const CLIP_EXECUTING: VoiceClip = { src: voiceExecutingClip, text: "طلبك وصلنا، وجاري تنفيذه. لو سمحت ادفع عند الكاشير دلوقتي عشان نبدأ نجهّزهولك." };
const CLIP_TEST: VoiceClip = { src: voiceTestClip, text: "أهلاً بيك في موكا بيسترو." };
const CLIP_ADDED: VoiceClip = { src: voiceAddedClip, text: "ضفنا طلبك للسلة." };
/* Inside «اطلب بصوتك» too (owner 2026-12-23: «عايز صوتها كمان فى خانه
   اطلب اوردر بصوتك») — same recorded Egyptian voice: greet/instruct when
   the sheet opens, invite review once the order is understood, and ask
   for another try on no-speech / unmatched / blocked-mic fallback.
   Never while the mic is listening (it would hear itself). */
const CLIP_ORDER_OPEN: VoiceClip = { src: voiceOrderOpenClip, text: "(ترحيب وإرشاد عند فتح الطلب الصوتي)" };
const CLIP_ORDER_REVIEW: VoiceClip = { src: voiceOrderReviewClip, text: "(دعوة لمراجعة الطلب بعد فهمه)" };
const CLIP_ORDER_RETRY: VoiceClip = { src: voiceOrderRetryClip, text: "(طلب إعادة المحاولة أو الكتابة)" };
const STATUS_CLIPS: Record<Status, VoiceClip> = {
  new: CLIP_EXECUTING,
  preparing: { src: voicePreparingClip, text: "طلبك بيتحضّر دلوقتي." },
  ready: { src: voiceReadyClip, text: "طلبك جاهز للاستلام، اتفضل استلمه من الكاشير." },
  picked: { src: voicePickedClip, text: "تم الاستلام، بالهنا والشفا." },
  cancelled: { src: voiceCancelledClip, text: "تم إلغاء الطلب." },
};
let voiceAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
function getVoiceAudio(): HTMLAudioElement {
  if (!voiceAudio) {
    voiceAudio = new Audio();
    voiceAudio.preload = "auto";
  }
  return voiceAudio;
}
/* Prepare the audio element inside a real tap WITHOUT playing anything:
   a muted play/pause prime can stall webviews (and the page) while the
   clip loads. The audible «جرّب الصوت» tap itself unlocks the element for
   the status clips that follow; browsers also allow audible playback
   after the customer has interacted with the page. */
const SILENT_PRIME = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
function unlockAudio() {
  try {
    const a = getVoiceAudio();
    if (audioUnlocked || (!a.paused && !a.muted)) return;
    a.muted = true;
    a.src = SILENT_PRIME;
    void a.play().then(() => {
      a.pause(); a.muted = false; audioUnlocked = true;
      a.src = CLIP_EXECUTING.src; a.load();
    }).catch(() => { a.muted = false; });
  } catch { /* audio optional */ }
}
function playVoiceClip(clip: VoiceClip, force = false, onEnded?: () => void): boolean {
  if (!force && !voiceFeedbackOn()) return false;
  try {
    const a = getVoiceAudio();
    a.onended = onEnded ?? null;
    if (!a.src.endsWith(clip.src)) a.src = clip.src;
    a.muted = false; a.volume = 1; a.currentTime = 0;
    void a.play().then(() => { audioUnlocked = true; }).catch(() => {
      /* Autoplay refused (no tap yet): stay silent rather than speak in
         a different (device) voice; the status is on screen anyway. */
      onEnded?.();
    });
    return true;
  } catch {
    onEnded?.();
    return false;
  }
}
/* «طلبك وصلنا، وجاري تنفيذه» right after confirming, then بيتحضّر / جاهز
   as the cashier moves it: always the recorded Egyptian clip for that
   status. The order number and total stay on screen, never spoken in a
   device voice. */
function speakStatus(order: Order, force = false) {
  playVoiceClip(STATUS_CLIPS[order.status], force);
}
/* Cut any clip mid-sentence: the mic must never listen to our own voice,
   and closing the voice sheet silences its greeting. */
function stopVoiceClip() {
  try { voiceAudio?.pause(); } catch { /* optional */ }
}
/* Sheet close: silence only the sheet's own clips — «ضفنا طلبك للسلة»
   starts as the sheet closes on add-to-cart and must keep playing. */
function stopSheetVoiceClip() {
  try {
    const src = voiceAudio?.src ?? "";
    if ([CLIP_ORDER_OPEN, CLIP_ORDER_REVIEW, CLIP_ORDER_RETRY].some((c) => src.endsWith(c.src))) {
      voiceAudio?.pause();
    }
  } catch { /* optional */ }
}
const minsAgo = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
const timeAr = (iso: string) => new Date(iso).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" });

export function App() {
  const [view, setView] = useState<"customer" | "cashier">("customer");
  return (
    <div dir="rtl" className="relative min-h-screen bg-[var(--bg)] text-[var(--text)] overflow-x-clip">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <AnimatedBackdrop />
      <div className="relative z-10">
        {view === "customer"
          ? <CustomerView onCashier={() => setView("cashier")} />
          : <CashierView onBack={() => setView("customer")} />}
      </div>
    </div>
  );
}

/* Living flat background: solid circles, flat beans / wheat / leaves /
   sparkles drifting behind the content. Decorative only. */
function AnimatedBackdrop() {
  const beans = [
    { left: "6%", top: "18%", delay: "0s", r: "-24deg", cls: "w-7 h-7 text-[#8a4b2a]" },
    { left: "84%", top: "30%", delay: "1.6s", r: "18deg", cls: "w-6 h-6 text-[#8a4b2a]" },
    { left: "12%", top: "62%", delay: "3s", r: "30deg", cls: "w-6 h-6 text-[var(--brand-red)]" },
    { left: "86%", top: "74%", delay: ".8s", r: "-14deg", cls: "w-8 h-8 text-[#8a4b2a]" },
    { left: "45%", top: "88%", delay: "2.2s", r: "12deg", cls: "w-5 h-5 text-[var(--green)]" },
  ];
  const bubbles = [
    { left: "22%", bottom: "4%", size: 14, delay: "0s" },
    { left: "70%", bottom: "2%", size: 10, delay: "3.5s" },
    { left: "84%", bottom: "8%", size: 16, delay: "6s" },
    { left: "34%", bottom: "1%", size: 9, delay: "8s" },
  ];
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden>
      <div className="bg-blob w-[46vw] h-[46vw] -top-[18vw] -left-[14vw] bg-[var(--wheat)] opacity-[.10]" />
      <div className="bg-blob w-[52vw] h-[52vw] top-[38%] -right-[20vw] bg-[var(--green)] opacity-[.10]" style={{ animationDelay: "-6s" }} />
      <div className="bg-blob w-[38vw] h-[38vw] -bottom-[16vw] left-[18%] bg-[var(--wheat)] opacity-[.12]" style={{ animationDelay: "-11s" }} />
      {beans.map((b, i) => (
        <span key={i} className="anim-bean absolute opacity-20 select-none" style={{ left: b.left, top: b.top, animationDelay: b.delay, ["--r" as string]: b.r }}>
          <FlatIcon name="bean" className={b.cls} />
        </span>
      ))}
      <span className="anim-sway absolute left-[3%] top-[42%] opacity-25 select-none"><FlatIcon name="wheat" className="w-9 h-9 text-[var(--wheat)]" /></span>
      <span className="anim-sway absolute right-[4%] top-[12%] opacity-25 select-none" style={{ animationDelay: "1.4s" }}><FlatIcon name="wheat" className="w-7 h-7 text-[var(--wheat)]" /></span>
      <span className="anim-sway absolute left-[90%] top-[55%] opacity-20 select-none" style={{ animationDelay: ".7s" }}><FlatIcon name="leaf" className="w-9 h-9 text-[var(--green)]" /></span>
      <span className="anim-twinkle absolute left-[16%] top-[8%] opacity-50 select-none"><FlatIcon name="sparkle" className="w-5 h-5 text-[var(--wheat)]" /></span>
      <span className="anim-twinkle absolute left-[78%] top-[48%] opacity-40 select-none" style={{ animationDelay: "1.2s" }}><FlatIcon name="sparkle" className="w-4 h-4 text-[var(--brand-red)]" /></span>
      <span className="anim-twinkle absolute left-[55%] top-[24%] opacity-40 select-none" style={{ animationDelay: "2s" }}><FlatIcon name="sparkle" className="w-4 h-4 text-[var(--green)]" /></span>
      {bubbles.map((b, i) => (
        <span key={i} className="anim-bubble absolute rounded-full border-2 border-[var(--green)]/40" style={{ left: b.left, bottom: b.bottom, width: b.size, height: b.size, animationDelay: b.delay }} />
      ))}
      <span className="steam-wisp" style={{ left: "9%", bottom: "6%", background: "rgba(217,4,41,.28)" }} />
      <span className="steam-wisp" style={{ right: "8%", bottom: "12%", animationDelay: "1.5s", background: "rgba(14,159,78,.3)" }} />
    </div>
  );
}

/* Section entrance: reveals with its own motion when scrolled into view */
function Reveal({ variant = "rise", className = "", children }: {
  variant?: (typeof REVEAL_VARIANTS)[number]; className?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); } },
      { threshold: 0.05, rootMargin: "0px 0px 18% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-variant={variant} className={`reveal ${inView ? "in" : ""} ${className}`}>
      {children}
    </div>
  );
}

/* ===== Moka Bistro logo — owner-supplied, red background removed:
   assets/moka-logo.png is transparent (bold white "moka" over pink cursive
   "bistro", no red behind it anywhere). Single swap point: every surface
   (nav, hero, footer, voice panel, cashier lock/board, table cards, ready
   popup) renders through these two components. On light surfaces (voice
   panel mint, cashier lock cream) the logo sits on a deep-green shape so
   the white wordmark stays readable. Pink exists only inside the logo. ===== */
function MokaLogoMark({ width = 96 }: { width?: number }) {
  return (
    <img src={mokaLogoImg} alt="شعار موكا بيسترو — moka bistro" width={width}
      className="shrink-0 drop-shadow-[0_2px_6px_rgba(59,35,20,.35)]"
      style={{ width }} />
  );
}

function LogoLockup({ small = false }: { small?: boolean }) {
  return (
    <img src={mokaLogoImg} alt="شعار موكا بيسترو — moka bistro"
      className={`anim-pop max-w-full drop-shadow-[0_4px_10px_rgba(59,35,20,.30)] ${small ? "w-48 sm:w-56" : "w-64 sm:w-80"}`} />
  );
}

/* ================= INSTAGRAM PROMOS SLIDE =================
   Their Instagram ads/designs/reels in an auto slide moving right-to-left.
   Seeded with flat-style placeholder cards (incl. the two Tres Leches
   designs the owner supplied); owner replaces each card with the real
   Instagram image/video from the cashier admin (tab: الإعلانات). */
type Promo = ApiResponse<typeof api, "getPromos">["promos"][number];
const PROMO_ASSETS: Record<string, string> = {
  "tres-red": promoTresRedImg, "tres-green": promoTresGreenImg,
  "matcha-design": promoMatchaImg, "tres-green-hd": promoTresGreenHdImg,
  "belgian-design": promoBelgianImg, "hello-december": promoHelloDecemberImg,
  "order-says": promoOrderSaysImg, "talabat-design": promoTalabatImg,
  "strawberry-mojito": promoStrawberryMojitoImg,
  "grand-opening-video": promoGrandOpeningVideo,
  "iced-photo": caramelFrappeImg, "frappe-photo": frappeImg,
  "cake-photo": cakeImg, "sandwich-photo": sandwichImg, "latte-photo": latteImg,
  "mojito-photo": mojitoImg, "cheesecake-photo": cheesecakeImg,
  "coffee-frappe-photo": coffeeFrappeImg,
};
const PROMO_POSTERS: Record<string, string> = { "grand-opening-video": promoGrandOpeningPoster };
const PROMO_BG: Record<string, string> = {
  red: "poster-red text-white", green: "poster-green text-white",
  brown: "poster-brown text-white", wheat: "poster-wheat text-[var(--brown)]",
  mint: "poster-mint text-[var(--brown)]",
};
const PROMO_PRICE_ITEM: Record<string, string> = {
  "Tres Leches": "تريس ليشيس", "New Tres Leches": "تريس ليشيس",
  "The one everyone orders": "لاتيه كراميل مملح مثلج", "Matcha": "ماتشا مثلجة",
  "Bagel & Iced Coffee": "بيجل سلمون مدخن", "Ramadan Frappes": "قهوة فرابيه",
  "Belgian Chocolate": "هوت شوكلت", "New Matcha": "ماتشا مثلجة",
  "Strawberry Mojito": "موهيتو الفراولة", "Hello December": "تريس ليشيس",
};
const IG_URL = "https://www.instagram.com/mokabistroegypt/?hl=en";

function PromoSlide({ items, onPickCat }: { items: MenuItem[]; onPickCat: (c: string) => void }) {
  const promosQ = useQuery({ queryKey: ["promos"], queryFn: () => api.getPromos({}) });
  const promos = promosQ.data?.promos ?? [];
  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const stateRef = useRef({ hover: false, focus: false, drag: false, resumeAt: 0 });
  const dragRef = useRef({ startX: 0, startOffset: 0, moved: 0 });

  const apply = () => {
    const half = groupRef.current?.offsetWidth ?? 0;
    if (half > 0) {
      while (offsetRef.current <= -half) offsetRef.current += half;
      while (offsetRef.current > 0) offsetRef.current -= half;
    }
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${offsetRef.current}px,0,0)`;
  };
  useEffect(() => {
    if (promos.length === 0) return;
    apply();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0; let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last); last = now;
      const s = stateRef.current;
      if (!s.hover && !s.focus && !s.drag && now >= s.resumeAt) {
        offsetRef.current -= dt * 0.045; /* cards travel right -> left */
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promos.length]);

  const card = (p: Promo, dup: boolean) => {
    const priceItem = items.find((i) => i.nameAr === PROMO_PRICE_ITEM[p.titleEn]);
    const src = PROMO_ASSETS[p.mediaSrc] ?? p.mediaSrc;
    const isReel = p.mediaType === "video" || p.badgeEn.toUpperCase().includes("REEL");
    return (
      <article key={`${p.id}-${dup ? "b" : "a"}`} aria-hidden={dup || undefined}
        className="klane-card relative shrink-0 w-[15rem] sm:w-72 rounded-[1.6rem] overflow-hidden bg-white shadow-xl flex flex-col select-none">
        <a href={p.linkUrl || IG_URL} target="_blank" rel="noreferrer" tabIndex={dup ? -1 : undefined}
          aria-label={`${p.titleEn} ${p.titleAr} — شوفه على إنستجرام موكا`}
          className="relative block h-[19rem] sm:h-[22rem] overflow-hidden" draggable={false}>
          {p.mediaType === "video" && src ? (
            <video src={src} poster={PROMO_POSTERS[p.mediaSrc]} className="absolute inset-0 w-full h-full object-cover" autoPlay muted loop playsInline preload="metadata" />
          ) : src ? (
            <img src={src} alt={`${p.titleAr} — ${p.titleEn}`} className="absolute inset-0 w-full h-full object-cover" loading="lazy" draggable={false} />
          ) : (
            <span className={`absolute inset-0 ${PROMO_BG[p.bg] ?? PROMO_BG.red} pattern-dots grid place-items-center`}>
              <span className="text-center px-4">
                <span className="anim-floaty inline-block"><FlatIcon name={p.icon} className="w-24 h-24 sm:w-28 sm:h-28" /></span>
                <span dir="ltr" className="font-display block uppercase text-3xl sm:text-4xl leading-[.95] mt-2">{p.titleEn}</span>
              </span>
            </span>
          )}
          {p.badgeEn && (
            <span dir="ltr" className="absolute top-3 left-3 bg-[var(--wheat)] text-[var(--brown)] en-tag text-[10px] px-3 py-1.5 rounded-full shadow rotate-[-4deg]">{p.badgeEn}</span>
          )}
          <span className="absolute top-3 right-3 bg-black/45 text-white rounded-full p-2" aria-hidden>
            <FlatIcon name="instagram" className="w-4 h-4" />
          </span>
          {isReel && p.mediaType !== "video" && (
            <span className="absolute inset-0 grid place-items-center" aria-hidden>
              <span className="anim-pulse-ring text-white drop-shadow-lg"><FlatIcon name="play" className="w-16 h-16" /></span>
            </span>
          )}
          {isReel && (
            <span dir="ltr" className="absolute bottom-3 left-3 bg-[var(--brand-red)] text-white en-tag text-[9px] px-2.5 py-1 rounded-full">Watch reel</span>
          )}
        </a>
        <div className={`p-4 flex flex-col flex-1 ${PROMO_BG[p.bg] ?? PROMO_BG.red}`}>
          <div dir="ltr" className="en-tag text-[10px] opacity-85 text-left">{p.titleEn}</div>
          <h3 className="headline-tight text-2xl font-black mt-0.5">{p.titleAr}</h3>
          {p.subtitleAr && <p className="text-sm font-bold opacity-90 mt-1 leading-snug">{p.subtitleAr}</p>}
          <div className="mt-auto pt-3.5 flex items-center justify-between gap-2">
            {priceItem
              ? <span className="price-pill text-base">{priceItem.price} ج</span>
              : <span dir="ltr" className="en-tag text-[9px] opacity-80">@mokabistroegypt</span>}
            <a href="#menu" tabIndex={dup ? -1 : undefined} onClick={() => onPickCat(p.category)}
              className="bg-white text-[var(--brand-red)] font-black text-sm px-4 py-2.5 rounded-full shadow active:scale-95 transition whitespace-nowrap">
              اطلب دلوقتي <En className="text-[8px] opacity-75">Order</En>
            </a>
          </div>
        </div>
      </article>
    );
  };

  return (
    <Reveal variant="zoom">
      <section id="promos" aria-label="إعلانات موكا على إنستجرام" className="klane-panel max-w-6xl mx-auto mt-3 bg-[#14181d] text-white relative overflow-hidden scroll-mt-24">
        <span aria-hidden className="anim-twinkle absolute top-6 left-6 text-[var(--wheat)]"><FlatIcon name="sparkle" className="w-6 h-6" /></span>
        <span aria-hidden className="anim-sway absolute bottom-8 right-5 opacity-70"><FlatIcon name="wheat" className="w-9 h-9 text-[var(--wheat)]" /></span>
        {promos.length === 0 ? (
          <p className="relative py-16 text-center font-bold text-white/80 anim-bounce-soft">بنجهّز الإعلانات… <En className="text-[10px]">Loading promos</En></p>
        ) : (
          <div dir="ltr" className="promo-viewport relative overflow-hidden py-6"
            onMouseEnter={() => { stateRef.current.hover = true; }}
            onMouseLeave={() => { stateRef.current.hover = false; }}
            onFocus={() => { stateRef.current.focus = true; }}
            onBlur={() => { stateRef.current.focus = false; }}
            onPointerDown={(e) => {
              stateRef.current.drag = true;
              dragRef.current = { startX: e.clientX, startOffset: offsetRef.current, moved: 0 };
            }}
            onPointerMove={(e) => {
              if (!stateRef.current.drag) return;
              const dx = e.clientX - dragRef.current.startX;
              dragRef.current.moved = Math.max(dragRef.current.moved, Math.abs(dx));
              offsetRef.current = dragRef.current.startOffset + dx;
              apply();
            }}
            onPointerUp={() => { stateRef.current.drag = false; stateRef.current.resumeAt = performance.now() + 2500; }}
            onPointerCancel={() => { stateRef.current.drag = false; }}
            onClickCapture={(e) => { if (dragRef.current.moved > 8) { e.preventDefault(); e.stopPropagation(); dragRef.current.moved = 0; } }}>
            <div ref={trackRef} className="promo-track flex w-max will-change-transform">
              <div ref={groupRef} className="flex gap-4 pe-4 ps-4 sm:ps-7">
                {promos.map((p) => card(p, false))}
              </div>
              <div className="flex gap-4 pe-4" aria-hidden>
                {promos.map((p) => card(p, true))}
              </div>
            </div>
          </div>
        )}
        <p className="relative px-4 sm:px-7 pb-7 text-center text-white/65 text-sm font-bold">
          اسحب بإيدك أو سيبه يتحرك لوحده من اليمين لليسار <En className="text-[9px]">Swipe · auto slide</En>
        </p>
      </section>
    </Reveal>
  );
}


/* ===== Category tiles: the menu's front door. Large flat-illustrator
   tiles alternating vivid red / vivid green, each with its own drawn
   icon, ambient motion, bilingual name and item count. Tap = open. ===== */
function CategoryTile({ cat, en, count, index, active, wide = false, onPick }: {
  cat: string; en: string; count: number; index: number;
  active: boolean; wide?: boolean; onPick: (c: string) => void;
}) {
  const meta = CAT_META[cat] ?? { icon: "receipt", color: "#d90429" };
  const anim = CAT_ANIM[cat] ?? { cls: "anim-sway", deco: "wheat" };
  /* checkerboard on the 2-column phone grid */
  const isRed = wide ? false : (index + Math.floor(index / 2)) % 2 === 0;
  const steamy = ["قهوة ساخنة", "شاي وعصير", "مشروبات أخرى"].includes(cat);
  const bubbly = ["مشروبات غازية", "موهيتو", "قهوة مثلجة", "سموذي"].includes(cat);
  return (
    <Reveal variant={REVEAL_VARIANTS[index % REVEAL_VARIANTS.length]} className={wide ? "col-span-2 h-full" : "h-full"}>
      <button type="button" onClick={() => onPick(cat)} aria-pressed={active}
        aria-label={`${en} ${cat} — ${count} صنف`}
        className={`cat-tile group relative w-full h-full overflow-hidden text-start text-white rounded-[1.8rem] p-4 sm:p-5 shadow-lg
          ${wide ? "poster-brown min-h-36 sm:min-h-44" : isRed ? "poster-red min-h-44 sm:min-h-52" : "poster-green min-h-44 sm:min-h-52"}
          ${active ? "cat-tile-active" : ""}`}>
        <span className="absolute inset-0 pattern-dots opacity-35" aria-hidden />
        <span dir="ltr" aria-hidden className="cat-ghost font-display absolute -bottom-3 left-2 uppercase whitespace-nowrap">{en}</span>
        {/* ambient deco, per category */}
        <span aria-hidden className={`absolute top-3 left-3 opacity-70 ${anim.cls}`} style={{ animationDelay: `${index * 0.3}s` }}>
          <FlatIcon name={anim.deco} className="w-7 h-7 text-white" />
        </span>
        <span aria-hidden className={`absolute bottom-14 left-4 opacity-40 ${anim.cls}`} style={{ animationDelay: `${index * 0.3 + 1.2}s` }}>
          <FlatIcon name={anim.deco} className="w-5 h-5 text-[var(--wheat)]" />
        </span>
        {steamy && (<span aria-hidden className="absolute top-10 right-12 sm:right-16">
          <span className="steam-wisp" style={{ right: 0, top: -30 }} />
          <span className="steam-wisp" style={{ right: 14, top: -30, animationDelay: "1.1s" }} />
        </span>)}
        {bubbly && (<span aria-hidden>
          <span className="anim-bubble absolute bottom-6 left-10 w-3.5 h-3.5 rounded-full border-2 border-white/60" />
          <span className="anim-bubble absolute bottom-4 left-20 w-2.5 h-2.5 rounded-full border-2 border-white/50" style={{ animationDelay: "2.4s" }} />
          <span className="anim-bubble absolute bottom-8 left-28 w-2 h-2 rounded-full border-2 border-white/40" style={{ animationDelay: "4.5s" }} />
        </span>)}
        {active && (
          <span className="anim-pop absolute top-3 right-3 z-10 bg-[var(--wheat)] text-[var(--brown)] text-[11px] font-black px-3 py-1.5 rounded-full rotate-[-4deg] shadow inline-flex items-center gap-1">
            <FlatIcon name="check" className="w-3.5 h-3.5" /> مفتوح <En className="text-[8px] opacity-75">Open</En>
          </span>
        )}
        <span className="relative flex flex-col h-full">
          <span className={`cat-tile-icon ${anim.cls} grid place-items-center w-16 h-16 sm:w-20 sm:h-20 rounded-full shadow-lg ${active ? "bg-[var(--wheat)]" : "bg-[var(--cream)]"}`}
            style={{ color: active ? "#3b2314" : meta.color, animationDelay: `${index * 0.25}s` }} aria-hidden>
            <FlatIcon name={meta.icon} className="w-10 h-10 sm:w-12 sm:h-12" />
          </span>
          <span dir="ltr" className="eyebrow text-left text-white/85 mt-4">{en}</span>
          <span className="headline-tight text-2xl sm:text-3xl font-black mt-1.5">{cat}</span>
          <span className="mt-auto pt-3 flex items-center justify-between gap-2">
            <span className={`text-xs font-black px-3 py-1.5 rounded-full shadow ${wide ? "bg-[var(--wheat)] text-[var(--brown)]" : isRed ? "bg-white text-[var(--brand-red)]" : "bg-white text-[var(--green-deep)]"}`}>
              {count} صنف <En className="text-[8px] opacity-75">Items</En>
            </span>
            <span aria-hidden className="cat-arrow grid place-items-center w-10 h-10 rounded-full bg-white/20 border-2 border-white/60 text-lg font-black">↓</span>
          </span>
        </span>
      </button>
    </Reveal>
  );
}

/* ===== BEST SELLER strip: one slim editorial row under the hero —
   arch thumbnail, tracked eyebrow, bilingual name, plain red price and a
   single round add button. No stickers, no overlapping pills. ===== */
function BestSellerStrip({ item, qty, onChange }: {
  item: MenuItem; qty: number; onChange: (q: number) => void;
}) {
  return (
    <Reveal variant="rise">
      <section id="best-seller" aria-label={`الأكثر طلباً — ${item.nameAr} ${item.nameEn}`}
        className="best-seller-strip max-w-6xl mx-auto mt-3 bg-white text-[var(--brown)] rounded-[1.6rem] sm:rounded-full border border-[var(--brown)]/10 px-4 py-4 sm:px-7">
        <div className="flex items-center gap-3 sm:gap-6">
          <img src={photoFor(item)} alt={item.nameAr} loading="lazy"
            className="best-seller-thumb w-14 h-[4.5rem] sm:w-[4.5rem] sm:h-[5.5rem] shrink-0 object-cover rounded-t-[999px] rounded-b-[1rem]" />
          <div className="flex-1 min-w-0">
            <p className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
              <FlatIcon name="star" className="w-3.5 h-3.5 text-[var(--wheat)] shrink-0" />
              <En className="text-[9px] sm:text-[11px] text-[var(--brand-red)]">Best seller</En>
              <span aria-hidden className="hidden sm:block w-6 h-px bg-[var(--brand-red)]/40 shrink-0" />
              <span className="text-[11px] sm:text-sm font-bold text-[var(--brand-red)]">الأكثر طلباً</span>
            </p>
            <h2 className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span dir="ltr" className="font-display text-base sm:text-2xl whitespace-nowrap">{item.nameEn}</span>
              <span className="headline-tight text-base sm:text-xl font-black whitespace-nowrap">{item.nameAr}</span>
            </h2>
            <p className="mt-1 text-[13px] sm:text-sm font-semibold text-[var(--dim)] leading-relaxed whitespace-nowrap">
              اختيار عملائنا الأول <En className="hidden sm:inline text-[9px]">Our guests&apos; first pick</En>
            </p>
          </div>
          <div aria-hidden className="hidden sm:block w-px self-stretch bg-[var(--brown)]/10" />
          <div className="shrink-0 flex flex-col items-center gap-2.5">
            <p className="leading-none whitespace-nowrap">
              <span className="text-[1.35rem] sm:text-3xl font-black text-[var(--brand-red)]">{item.price}</span>{" "}
              <span className="text-sm font-bold text-[var(--brand-red)]">ج</span>
            </p>
            {qty === 0 ? (
              <button type="button" onClick={() => onChange(1)}
                aria-label={`ضيف ${item.nameAr} للسلة — Add ${item.nameEn}`}
                className="w-11 h-11 sm:w-12 sm:h-12 grid place-items-center rounded-full bg-[var(--brand-red)] text-white text-2xl font-bold leading-none shadow-md hover:brightness-110 active:scale-95 transition focus-visible:outline-3 focus-visible:outline-[var(--wheat)]">
                +
              </button>
            ) : (
              <div className="flex items-center gap-0.5 rounded-full border-2 border-[var(--brand-red)] text-[var(--brand-red)] px-1 py-0.5">
                <button type="button" aria-label={`زوّد ${item.nameAr}`} onClick={() => onChange(qty + 1)}
                  className="w-7 sm:w-8 h-9 grid place-items-center font-black text-lg leading-none">+</button>
                <span key={qty} className="anim-pop font-black w-5 sm:w-6 text-center">{qty}</span>
                <button type="button" aria-label={`قلّل ${item.nameAr}`} onClick={() => onChange(qty - 1)}
                  className="w-7 sm:w-8 h-9 grid place-items-center font-black text-lg leading-none">−</button>
              </div>
            )}
          </div>
        </div>
      </section>
    </Reveal>
  );
}

/* ============================== CUSTOMER ============================== */
function CustomerView({ onCashier }: { onCashier: () => void }) {
  const qc = useQueryClient();
  const menuQ = useQuery({ queryKey: ["menu"], queryFn: () => api.getMenu({}) });
  const items = useMemo(() => menuQ.data?.items ?? [], [menuQ.data]);
  const categories = useMemo(() => [...new Set(items.map((i) => i.category))], [items]);
  const [cat, setCat] = useState<string>("الكل");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [itemNotes, setItemNotes] = useState<Record<number, string>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [tableNo, setTableNo] = useState<number>(() => {
    const t = Number(new URLSearchParams(window.location.search).get("table"));
    return t >= 1 && t <= 99 ? t : 1;
  });
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [myOrders, setMyOrders] = useState<{ id: number; token: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem("moka-my-orders") ?? "[]") as { id: number; token: string }[]; } catch { return []; }
  });
  /* Opened from a lock-screen push (/?track=1): land straight on the
     customer's latest order tracking. */
  const [tracking, setTracking] = useState<{ id: number; token: string } | null>(() => {
    try {
      if (new URLSearchParams(window.location.search).get("track") === "1") {
        const mine = JSON.parse(localStorage.getItem("moka-my-orders") ?? "[]") as { id: number; token: string }[];
        return mine[0] ?? null;
      }
    } catch { /* private mode */ }
    return null;
  });
  /* The order the customer JUST confirmed: its tracking screen opens with
     a centered «فعّل إشعارات الطلب» modal so the lock-screen alert is
     offered at the exact moment it matters (owner 2026-12-23: «عايز
     NOTIFICATION يظهر على الموبيل والشاشه تكون فيها الاشعار»). */
  const [justPlacedId, setJustPlacedId] = useState<number | null>(null);
  /* Notification tapped while the app is already open: the service worker
     focuses this window and asks for the tracking screen. */
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === "moka-track") {
        setTracking((current) => current ?? myOrders[0] ?? null);
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [myOrders]);
  /* Hero background reel: poster only when the viewer prefers reduced motion */
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduceMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  useEffect(() => {
    const v = heroVideoRef.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e?.isIntersecting) void v.play().catch(() => {}); else v.pause(); },
      { threshold: 0.05 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduceMotion]);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceSeed, setVoiceSeed] = useState("");
  const [voiceLine, setVoiceLine] = useState("");
  /* Spoken feedback («جاري التنفيذ» after confirming) — on by default */
  const [voiceOn, setVoiceOn] = useState(voiceFeedbackOn);
  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next); setVoiceFeedback(next);
    if (next) playVoiceClip(CLIP_TEST, true);
  };

  const cartLines = Object.entries(cart)
    .map(([id, qty]) => ({ item: items.find((i) => i.id === Number(id)), qty }))
    .filter((l): l is { item: MenuItem; qty: number } => !!l.item && l.qty > 0);
  const cartCount = cartLines.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cartLines.reduce((s, l) => s + l.item.price * l.qty, 0);
  const setQty = (id: number, qty: number) => setCart((c) => { const n = { ...c }; if (qty <= 0) delete n[id]; else n[id] = qty; return n; });
  /* Per-item note (سكر قليل، شوت زيادة…): writing one adds the item to the
     cart so the note always travels with its line to the cashier. */
  const setItemNote = (id: number, note: string) => {
    setItemNotes((n) => ({ ...n, [id]: note }));
    if (note.trim() && !(cart[id] ?? 0)) setQty(id, 1);
  };

  const place = useMutation({
    mutationFn: () => api.placeOrder({
      tableNo, customerName: name.trim(), note: note.trim(),
      items: cartLines.map((l) => ({ menuItemId: l.item.id, qty: l.qty, note: (itemNotes[l.item.id] ?? "").trim() })),
    }),
    onSuccess: ({ order, trackingToken }) => {
      const mine = [{ id: order.id, token: trackingToken }, ...myOrders].slice(0, 10);
      setMyOrders(mine); localStorage.setItem("moka-my-orders", JSON.stringify(mine));
      setCart({}); setItemNotes({}); setCartOpen(false); setNote("");
      setJustPlacedId(order.id); setTracking({ id: order.id, token: trackingToken });
      beep(2, 1046);
      /* «جاري التنفيذ» + order number + pay-at-cashier, spoken out loud */
      speakStatus(order);
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "تعذّر إرسال الطلب، حاول تاني"),
  });

  const menuItemsRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const smoothTo = (el: HTMLElement | null) => {
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };
  /* Tapping a category tile opens that section and glides to its items */
  const pickCat = (c: string) => {
    setCat(c);
    window.setTimeout(() => smoothTo(menuItemsRef.current), 70);
  };
  const countFor = (c: string) => items.filter((i) => i.category === c).length;

  const visible = items.filter((i) =>
    (cat === "الكل" || i.category === cat) &&
    (search.trim() === "" || i.nameAr.includes(search.trim()) || i.nameEn.toLowerCase().includes(search.trim().toLowerCase())));
  const featured = items.filter((i) => i.featured && i.available);
  const bestSeller = items.find((i) => i.nameAr === "قهوة فرابيه" && i.available) ?? featured[0];

  if (tracking !== null) {
    return <TrackingView tracking={tracking} justPlaced={justPlacedId === tracking.id}
      onBack={() => { setTracking(null); setJustPlacedId(null); }} />;
  }

  return (
    <main className="pb-32 px-2 sm:px-3 pt-2 sm:pt-3">
      {/* ---------- FLOATING VIVID-GREEN PILL NAV (#53b270, owner's swatch):
           fixed size, logo completely still ---------- */}
      <nav aria-label="التنقل" className="top-bar-green sticky top-2 z-30 mx-auto max-w-6xl text-white rounded-full shadow-xl ring-1 ring-black/10 ps-4 pe-2 py-2.5 flex items-center gap-1 sm:gap-2">
        <span className="flex items-center shrink-0" dir="ltr">
          <MokaLogoMark width={70} />
        </span>
        <a href="#menu" aria-current="page" className="font-grotesk font-extrabold text-sm sm:text-base px-2.5 sm:px-4 py-1.5 rounded-full bg-white text-[var(--nav-green-ink)] shadow-md hover:brightness-105 inline-flex flex-col items-center leading-tight">المنيو<En className="text-[9px] opacity-80">Menu</En></a>
        <a href="#featured" className="nav-plain font-grotesk font-extrabold text-sm sm:text-base px-2.5 sm:px-4 py-1.5 rounded-full text-white hover:bg-white/20 hidden sm:inline-flex flex-col items-center leading-tight">المميز<En className="text-[9px] opacity-90">Picks</En></a>
        <a href="#promos" className="nav-plain font-grotesk font-extrabold text-sm sm:text-base px-2.5 sm:px-4 py-1.5 rounded-full text-white hover:bg-white/20 hidden md:inline-flex flex-col items-center leading-tight">الإعلانات<En className="text-[9px] opacity-90">Promos</En></a>
        <button type="button" onClick={() => { setVoiceSeed(""); setVoiceOpen(true); }} aria-label="اطلب بصوتك Voice order" className="voice-shape font-grotesk font-extrabold text-[13px] sm:text-base px-2.5 sm:px-5 py-1.5 inline-flex flex-col items-center leading-tight shrink-0 whitespace-nowrap">
          <span><FlatIcon name="mic" className="w-4 h-4 inline-block align-[-3px]" /> اطلب بصوتك</span><En className="text-[8px] sm:text-[9px]">Voice order</En>
        </button>
        <span className="flex-1" />
        {myOrders.length > 0 && (
          <button type="button" onClick={() => setTracking(myOrders[0] ?? null)}
            className="anim-pulse-ring shrink-0 bg-white text-[var(--nav-green-ink)] font-black text-xs sm:text-sm px-3 sm:px-4 py-2.5 rounded-full">
            طلبي <En className="text-[9px] opacity-80">My order</En> #{myOrders[0]?.id}
          </button>
        )}
        <button type="button" onClick={onCashier}
          className="shrink-0 bg-[var(--nav-green-deep)] text-white ring-2 ring-white font-grotesk font-extrabold text-sm sm:text-base px-4 sm:px-6 py-2.5 rounded-full shadow-lg active:scale-95 transition">
          <span className="inline-flex flex-col items-center leading-tight">الكاشير<En className="text-[9px] opacity-80">Cashier</En></span>
        </button>
      </nav>

      {/* ---------- HERO PANEL: owner's reel looping as background under
           script line + transparent logo; green overlay keeps text readable ---------- */}
      <header className="klane-panel relative overflow-hidden poster-green text-white mt-3">
        <img src={heroBgPoster} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
        {!reduceMotion && (
          <video ref={heroVideoRef} src={heroBgVideo} poster={heroBgPoster} aria-hidden tabIndex={-1}
            className="absolute inset-0 w-full h-full object-cover"
            autoPlay muted loop playsInline preload="auto" disablePictureInPicture />
        )}
        <div aria-hidden className="absolute inset-0" style={{
          background: "linear-gradient(180deg, rgba(5,38,22,.62) 0%, rgba(5,38,22,.38) 38%, rgba(4,28,17,.55) 68%, rgba(3,22,13,.78) 100%)",
        }} />
        <span aria-hidden className="anim-twinkle absolute z-10 top-[12%] right-5 sm:right-12 opacity-70"><FlatIcon name="sparkle" className="w-5 h-5 text-[var(--wheat)]" /></span>
        <span aria-hidden className="anim-floaty absolute z-10 top-[10%] left-5 sm:left-12 opacity-60"><FlatIcon name="leaf" className="w-7 h-7 text-white" /></span>

        <div className="hero-on-video relative z-10 max-w-6xl mx-auto px-4 pt-6 sm:pt-8 pb-9 text-center">
          <p dir="ltr" className="anim-pop hero-script text-white text-[clamp(1.85rem,9vw,4.5rem)] whitespace-nowrap -rotate-2 select-none">
            Has Their Life Together
          </p>

          <div className="relative mt-5">
            <div dir="ltr" className="anim-pop relative flex justify-center">
              <img src={mokaLogoImg} alt="شعار موكا بيسترو — moka bistro"
                className="anim-floaty w-[76vw] max-w-[30rem] sm:w-[30rem] lg:w-[36rem] lg:max-w-[36rem] drop-shadow-[0_10px_24px_rgba(59,35,20,.35)]" />
            </div>
          </div>

          <div className="anim-pop mt-7 sm:mt-9 px-2">
            <En className="eyebrow block text-white/85">Order now · fresh from the bar</En>
            <h1 className="headline-tight mt-4 text-4xl sm:text-6xl font-black text-white">
              اطلب وانت قاعد… <span className="text-[#ffd3e0]">واحنا نجهّزلك طلبك</span>
            </h1>
            <p className="support-line mt-5 text-white/80 max-w-xl mx-auto">
              اختار من الـ<En className="text-[11px]">Menu</En>، والطلب يوصل للكاشير فوراً. أول ما يبقى <En className="text-[11px]">Ready</En> هيوصلك إشعار وتستلمه من الكاونتر.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <label className="table-pill shadow-xl" style={{ padding: ".5rem .75rem .5rem 1.1rem" }}>
              <span className="text-sm font-extrabold"><FlatIcon name="table" className="w-5 h-5 inline-block align-[-4px] text-white" /> ترابيزة رقم <En className="text-[9px] text-white/85">Table</En></span>
              <select aria-label="رقم الترابيزة" value={tableNo} onChange={(e) => setTableNo(Number(e.target.value))}
                className="table-pill font-black text-lg outline-none" style={{ padding: ".15rem .8rem" }}>
                {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <a href="#menu" className="bg-[var(--brand-red)] text-white font-black text-lg px-8 py-3.5 rounded-full shadow-xl hover:brightness-110 active:scale-95 transition inline-block anim-pulse-ring">
              <span className="inline-flex flex-col items-center leading-tight">شوف المنيو ↓<En className="text-[9px] opacity-85">See menu</En></span>
            </a>
            <button type="button" onClick={() => { setVoiceSeed(""); setVoiceOpen(true); }} aria-label="اطلب بصوتك Voice order"
              className="voice-shape font-black text-base sm:text-lg px-6 sm:px-7 py-3.5 active:scale-95 transition whitespace-nowrap">
              <span className="inline-flex flex-col items-center leading-tight"><span><FlatIcon name="mic" className="w-5 h-5 inline-block align-[-4px]" /> اطلب بصوتك</span><En className="text-[9px]">Voice order</En></span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------- BEST SELLER: slim premium strip under the hero ---------- */}
      {bestSeller && (
        <BestSellerStrip item={bestSeller} qty={cart[bestSeller.id] ?? 0}
          onChange={(q) => setQty(bestSeller.id, q)} />
      )}

      {/* ---------- INSTAGRAM HIGHLIGHTS: red circles, thin white line icons ---------- */}
      <Reveal variant="zoom"><nav aria-label="هايلايتس موكا" className="klane-panel max-w-6xl mx-auto mt-3 bg-[#14181d] px-4 py-5">
        <div className="flex gap-5 sm:gap-7 overflow-x-auto no-scrollbar justify-start sm:justify-center pb-1" dir="ltr">
          {([
            { label: "Moka Vibes", ar: "فايبس موكا", icon: "camera", href: "https://www.instagram.com/mokabistroegypt/?hl=en", ext: true },
            { label: "Moka's drink", ar: "مشروبات موكا", icon: "drink", cat: "قهوة مثلجة" },
            { label: "Moka lovers", ar: "حبايب موكا", icon: "balloon", href: "#featured" },
            { label: "Grand Opening", ar: "الافتتاح", icon: "fireworks", href: "#featured" },
            { label: "Sohour Menu", ar: "منيو السحور", icon: "sohour", cat: "الكل" },
            { label: "Location", ar: "الموقع", icon: "pin", href: "#location" },
            { label: "Sandwiches", ar: "ساندويتشات", icon: "sandwich", cat: "ساندويتشات" },
          ] as { label: string; ar: string; icon: string; href?: string; cat?: string; ext?: boolean }[]).map((h, i) => (
            <a key={h.label} href={h.href ?? "#menu"} {...(h.ext ? { target: "_blank", rel: "noreferrer" } : {})}
              onClick={(e) => { if (h.cat) { e.preventDefault(); pickCat(h.cat); } }}
              className="anim-pop shrink-0 flex flex-col items-center gap-2 w-[4.9rem] text-center group"
              style={{ animationDelay: `${i * 0.06}s` }} aria-label={h.label}>
              <span className="block rounded-full border-[3px] border-[#3a4149] p-[3px] transition group-hover:scale-105 group-active:scale-90">
                <span className={`w-[4.2rem] h-[4.2rem] sm:w-[4.6rem] sm:h-[4.6rem] rounded-full bg-[#c1272d] grid place-items-center ${i % 3 === 0 ? "anim-floaty" : i % 3 === 1 ? "anim-sway" : "anim-bounce-soft"}`}
                  style={{ animationDelay: `${i * 0.35}s` }}>
                  <HighlightIcon name={h.icon} />
                </span>
              </span>
              <span className="text-white text-[11px] sm:text-xs font-semibold leading-tight">{h.label}<span dir="rtl" className="block text-white/65 text-[10px] font-bold mt-0.5">{h.ar}</span></span>
            </a>
          ))}
        </div>
      </nav></Reveal>

{/* ---------- INSTAGRAM PROMOS: auto slide right-to-left ---------- */}
      <PromoSlide items={items} onPickCat={pickCat} />

{/* ---------- SPLIT ROW 1: big red treats panel + mint product panel ---------- */}
      <Reveal variant="right"><section className="max-w-6xl mx-auto mt-3 grid sm:grid-cols-[1.9fr_1fr] gap-3">
        <div className="klane-panel poster-red relative overflow-hidden text-white min-h-72 sm:min-h-96">
          <img src={cakeImg} alt="كيك موكا" className="absolute inset-0 w-full h-full object-cover opacity-90" />
          <div className="absolute inset-0 bg-[var(--brand-red)]/45" aria-hidden />
          <span aria-hidden className="anim-sway absolute top-5 left-6 text-[var(--wheat)] z-10"><FlatIcon name="donut" className="w-12 h-12" /></span>
          <span aria-hidden className="anim-twinkle absolute bottom-24 left-[30%] text-white z-10"><FlatIcon name="sparkle" className="w-6 h-6" /></span>
          <div className="relative z-10 p-6 sm:p-9 flex flex-col h-full">
            <div dir="ltr" className="eyebrow text-white/85 text-start">Sweet treats</div>
            <h2 className="headline-tight text-5xl sm:text-7xl font-black mt-3">دلّع نفسك!</h2>
            <p className="support-line text-white/85 mt-3 max-w-xs"><En className="text-[11px]">Matilda Cake</En> و<En className="text-[11px]">Cheesecake</En> وكوكيز طالعة من الفرن… الحلو عندنا حكاية.</p>
            <span className="flex-1" />
            <a href="#menu" onClick={(e) => { e.preventDefault(); pickCat("حلويات"); }}
              className="self-start bg-white text-[var(--brand-red)] font-black px-7 py-3.5 rounded-full shadow-xl active:scale-95 transition">
              <span className="inline-flex flex-col items-center leading-tight">شوف الحلويات<En className="text-[9px] opacity-75">See desserts</En></span>
            </a>
          </div>
        </div>
        <div className="klane-panel poster-mint relative overflow-hidden text-[var(--brown)] p-6 sm:p-8 text-center flex flex-col">
          <En className="eyebrow block text-[var(--brand-red)]">Tres Leches</En>
          <h2 className="headline-tight text-3xl sm:text-4xl font-black mt-2.5">التريس ليشيس<span className="align-super text-lg">®</span> رجع!</h2>
          <p className="support-line text-[var(--brown)]/70 mt-3"><En className="text-[10px]">New</En> حليب مكثّف وكراميل على قهوتك المفضلة… جرّبه قبل ما يخلص.</p>
          <img src={caramelFrappeImg} alt="تريس ليشيس فرابيه بالكراميل" className="anim-hero-bob mx-auto mt-4 w-40 sm:w-48 aspect-[3/3.4] object-cover rounded-t-[999px] rounded-b-[1.6rem] border-[5px] border-white shadow-xl" />
          {(() => { const t = items.find((i) => i.nameAr === "تريس ليشيس"); return t ? (
            <div className="mt-4 flex items-center justify-center gap-3">
              <span className="price-pill text-lg px-5 py-1.5">{t.price} ج</span>
              <QtyControl qty={cart[t.id] ?? 0} onChange={(q) => setQty(t.id, q)} name={t.nameAr} />
            </div>) : null; })()}
        </div>
      </section></Reveal>

      {/* ---------- SPLIT ROW 2: brown panel + rotating badge / diagonal marquee + chips ---------- */}
      <Reveal variant="left"><section className="max-w-6xl mx-auto mt-3 grid sm:grid-cols-2 gap-3">
        <div className="klane-panel poster-brown relative overflow-hidden text-white min-h-72 sm:min-h-80">
          <img src={coffeeFrappeImg} alt="قهوة فرابيه بالكريمة" className="absolute inset-0 w-full h-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-[var(--brown)]/40" aria-hidden />
          <div className="relative z-10 h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <RotatingBadge />
            <div>
              <En className="eyebrow block text-white/80">Zahraa El Maadi</En>
              <p className="font-black text-2xl headline-tight mt-2">فرع زهراء المعادي</p>
              <p className="support-line text-[var(--wheat)] mt-1.5">مفتوح دلوقتي <En className="text-[10px]">Open now</En></p>
            </div>
          </div>
        </div>
        <div className="klane-panel poster-green relative overflow-hidden text-white min-h-72 sm:min-h-80 flex flex-col justify-center py-8">
          <div className="relative -rotate-6 scale-[1.08]" dir="ltr">
            <div className="bg-[var(--wheat)] text-[var(--brown)] py-2.5 overflow-hidden" aria-hidden>
              <div className="marquee-track font-display uppercase text-lg sm:text-xl">
                {[0, 1].map((k) => (
                  <span key={k} className="flex shrink-0">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i} className="mx-4 whitespace-nowrap">{i % 2 === 0 ? "New Menu" : "منيو جديد"} <span className="text-[var(--brand-red)]">✦</span></span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 px-8 sm:px-12 text-center" dir="rtl">
              <div dir="ltr" className="eyebrow text-white/85">Pick your mood</div>
              <p className="headline-tight text-4xl sm:text-5xl font-black mt-3">اختار مزاجك…</p>
              <p className="support-line text-white/80 mt-3">قهوة؟ ماتشا؟ حلو؟ كل قسم له بلاطته وحركته</p>
              <a href="#categories"
                className="inline-block mt-4 bg-white text-[var(--green-deep)] font-black px-7 py-3.5 rounded-full shadow-xl active:scale-95 transition">
                <span className="inline-flex flex-col items-center leading-tight">شوف الأقسام ↓<En className="text-[9px] opacity-75">See categories</En></span>
              </a>
            </div>
          </div>
        </div>
      </section></Reveal>

{/* ---------- SHOP PANEL: smiley, huge headline, white product cards ---------- */}
      <Reveal variant="rise"><section className="klane-panel max-w-6xl mx-auto mt-3 bg-[var(--shop)] px-3 sm:px-6 pt-12 pb-10">
        <div className="text-center px-2">
          <div className="flex justify-center"><Smiley size={58} /></div>
          <En className="eyebrow block text-[var(--brand-red)] mt-5">Fresh from the bar · picks for you</En>
          <h2 id="featured" className="headline-tight scroll-mt-28 text-4xl sm:text-6xl font-black mt-3.5">طازة من البار…<br />لحد ترابيزتك!</h2>
          <p className="support-line text-[var(--dim)] mt-4">مختارات موكا اللي العميل بيطلبها على طول</p>
        </div>
        {featured.length > 0 && (
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {featured.map((item, idx) => (
              <article key={item.id} className="klane-card anim-pop relative rounded-[1.4rem] sm:rounded-[1.7rem] overflow-hidden bg-white text-[var(--brown)] shadow-md flex flex-col"
                style={{ animationDelay: `${idx * 0.08}s` }}>
                <div className="relative overflow-hidden">
                  <img src={photoFor(item)} alt={item.nameAr} className="w-full h-36 sm:h-52 object-cover" loading="lazy" />
                  <span className="absolute top-2.5 right-2.5 bg-[var(--wheat)] text-[var(--brown)] text-xs font-black px-2.5 py-1 rounded-full inline-flex items-center gap-1 shadow">
                    <FlatIcon name="star" className="w-3.5 h-3.5" /> مميز <En className="text-[8px] opacity-75">Featured</En>
                  </span>
                </div>
                <div className="p-3.5 sm:p-4 flex flex-col flex-1">
                  <div className="font-black text-lg leading-snug">{item.nameAr}</div>
                  <div className="text-xs text-[var(--dim)] font-bold truncate" dir="ltr">{item.nameEn} · {CAT_EN[item.category] ?? item.category}</div>
                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <span className="price-pill text-base sm:text-lg">{item.price} ج</span>
                    <QtyControl qty={cart[item.id] ?? 0} onChange={(q) => setQty(item.id, q)} name={item.nameAr} />
                  </div>
                  <ItemNoteInput item={item} value={itemNotes[item.id] ?? ""} onChange={(v) => setItemNote(item.id, v)} />
                </div>
              </article>
            ))}
          </div>
        )}

{/* ---------- MENU: category tiles first, then the items ---------- */}
      <section id="menu" className="mt-14 scroll-mt-28">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <En className="eyebrow block text-[var(--brand-red)]">On the menu · pick a category</En>
            <h2 className="headline-tight text-4xl sm:text-6xl font-black mt-3">اختار قسمك</h2>
          </div>
          <input aria-label="ابحث في المنيو" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search… دور على حاجة: لاتيه، ماتشا، كيك" className="bg-white text-[var(--brown)] border-2 border-transparent focus:border-[var(--green)] rounded-full px-5 py-3 w-full sm:w-80 outline-none font-semibold shadow-sm" />
        </div>

        {/* ---- THE TILES: large red/green flat-illustrator category cards ---- */}
        <div id="categories" ref={categoriesRef} className="scroll-mt-32 mt-6 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <CategoryTile cat="الكل" en="All Menu" count={items.length} index={0}
            active={cat === "الكل"} wide onPick={pickCat} />
          {categories.map((c, i) => (
            <CategoryTile key={c} cat={c} en={CAT_EN[c] ?? c} count={countFor(c)} index={i}
              active={cat === c} onPick={pickCat} />
          ))}
        </div>

        {/* ---- slim active bar: where you are + back to the tiles ---- */}
        <div className="sticky top-[4.6rem] z-20 mt-6">
          <div className="flex items-center gap-3 bg-[var(--cream)] border-[3px] border-[var(--brown)]/10 rounded-full ps-2 pe-2 py-2 shadow-lg">
            <span className={`grid place-items-center w-11 h-11 shrink-0 rounded-full text-white ${cat === "الكل" ? "poster-brown" : categories.indexOf(cat) % 2 === 0 ? "poster-red" : "poster-green"}`} aria-hidden>
              <FlatIcon name={cat === "الكل" ? "sparkle" : CAT_META[cat]?.icon ?? "cup"} className="w-6 h-6" />
            </span>
            <span className="flex-1 min-w-0 leading-tight">
              <span dir="ltr" className="en-tag block text-[9px] text-[var(--brand-red)] text-left">{cat === "الكل" ? "All Menu" : CAT_EN[cat] ?? ""}</span>
              <span className="block font-black text-lg truncate">{cat === "الكل" ? "المنيو كله" : cat}
                <span className="text-sm font-bold text-[var(--dim)]"> · {visible.length} صنف</span>
              </span>
            </span>
            <button type="button" onClick={() => smoothTo(categoriesRef.current)}
              className="shrink-0 bg-[var(--brand-red)] text-white font-black text-sm px-4 py-2.5 rounded-full shadow active:scale-95 transition">
              <span className="inline-flex flex-col items-center leading-tight">غيّر القسم<En className="text-[8px] opacity-85">Categories</En></span>
            </button>
          </div>
        </div>

        <div ref={menuItemsRef} className="scroll-mt-36">
        {menuQ.isPending && <p className="py-16 text-center font-bold text-[var(--dim)] anim-bounce-soft"> بنجهّز المنيو…</p>}
        {menuQ.error && <p className="py-16 text-center font-bold text-[var(--alert)]">تعذّر تحميل المنيو — حدّث الصفحة</p>}
        {!menuQ.isPending && items.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-bold text-[var(--dim)]">المنيو بيتحضّر…</p>
            <button type="button" className="mt-4 bg-[var(--accent)] text-white font-bold px-6 py-3 rounded-full" onClick={async () => { await api.populateMenu({}); qc.invalidateQueries({ queryKey: ["menu"] }); }}> تحميل منيو موكا بيسترو
            </button>
          </div>
        )}

        {categories.filter((c) => visible.some((i) => i.category === c)).map((c, ci) => (
          <Reveal key={c} variant={REVEAL_VARIANTS[ci % REVEAL_VARIANTS.length]} className="mt-7">
            {/* category header: giant number + bilingual editorial type */}
            <div className="relative flex items-center gap-3 sm:gap-4 px-1">
              <span dir="ltr" aria-hidden className={`font-display text-5xl sm:text-7xl leading-none ${ci % 2 === 0 ? "text-[var(--brand-red)]/15" : "text-[var(--green)]/20"}`}>
                {String(ci + 1).padStart(2, "0")}
              </span>
              <span className={`relative w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-[1.2rem] grid place-items-center text-white shadow-lg ${POSTERS[ci % 2]} ${CAT_ANIM[c]?.cls ?? "anim-floaty"}`} aria-hidden>
                <FlatIcon name={CAT_META[c]?.icon ?? "cup"} className="w-8 h-8 sm:w-9 sm:h-9" />
                {c === "قهوة ساخنة" && (
                  <>
                    <span className="steam-wisp" style={{ right: 14, top: -26, background: "rgba(217,4,41,.35)" }} />
                    <span className="steam-wisp" style={{ right: 28, top: -26, animationDelay: "1.1s", background: "rgba(217,4,41,.35)" }} />
                  </>
                )}
              </span>
              <span className="flex-1 min-w-0">
                <span dir="ltr" className={`eyebrow block text-left whitespace-nowrap ${ci % 2 === 0 ? "text-[var(--brand-red)]" : "text-[var(--green-deep)]"}`}>{CAT_EN[c] ?? c}</span>
                <h3 className="headline-tight text-2xl sm:text-4xl font-black mt-1 whitespace-nowrap">{c}</h3>
              </span>
              <span aria-hidden className="hidden sm:flex items-center gap-1.5">
                {[0, 1].map((k) => (
                  <span key={k} className={`inline-block ${CAT_ANIM[c]?.cls ?? "anim-floaty"}`}
                    style={{ animationDelay: `${k * 0.45}s` }}><FlatIcon name={CAT_ANIM[c]?.deco ?? "sparkle"} className={`w-6 h-6 ${ci % 2 === 0 ? "text-[var(--brand-red)]/50" : "text-[var(--green)]/60"}`} /></span>
                ))}
              </span>
              <span className={`shrink-0 text-xs font-black px-3 py-1.5 rounded-full text-white shadow ${POSTERS[ci % 2]}`}>
                {visible.filter((i) => i.category === c).length} صنف <En className="hidden sm:inline text-[8px] opacity-80">Items</En>
              </span>
            </div>
            <div aria-hidden className={`mt-3 h-1.5 rounded-full ${ci % 2 === 0 ? "bg-[var(--brand-red)]/25" : "bg-[var(--green)]/30"}`} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-3.5">
              {visible.filter((i) => i.category === c).map((item, idx) => (
                <article key={item.id}
                  className={`klane-card anim-pop rounded-[1.5rem] bg-white text-[var(--brown)] border-[3px] p-3.5 shadow-sm hover:shadow-xl transition ${(cart[item.id] ?? 0) > 0 ? "border-[var(--brand-red)]" : "border-[var(--border)]"} ${item.available ? "" : "opacity-55"}`}
                  style={{ animationDelay: `${Math.min(idx, 14) * 0.04}s` }}>
                  <div className="flex items-center gap-3">
                    <div className={`shrink-0 w-14 h-14 rounded-2xl grid place-items-center text-white ${POSTERS[ci % 2]}`} aria-hidden>
                      <FlatIcon name={CAT_META[item.category]?.icon ?? "cup"} className="w-8 h-8" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-extrabold leading-snug">{item.nameAr} {item.featured && <span aria-label="مميز" className="inline-block align-[-2px] text-[var(--wheat)]"><FlatIcon name="star" className="w-4 h-4" /></span>}</div>
                      <div className="text-xs text-[var(--dim)] font-semibold truncate" dir="ltr">{item.nameEn}</div>
                      <span className="price-pill text-sm mt-1">{item.price} جنيه</span>
                    </div>
                    {item.available
                      ? <QtyControl qty={cart[item.id] ?? 0} onChange={(q) => setQty(item.id, q)} name={item.nameAr} />
                      : <span className="text-xs font-black bg-[var(--surface2)] text-[var(--dim)] px-3 py-1.5 rounded-full">خلص النهاردة <En className="text-[8px] opacity-75">Sold out</En></span>}
                  </div>
                  {item.available && (
                    <ItemNoteInput item={item} value={itemNotes[item.id] ?? ""} onChange={(v) => setItemNote(item.id, v)} />
                  )}
                </article>
              ))}
            </div>
          </Reveal>
        ))}
        {visible.length === 0 && items.length > 0 && (
          <p className="py-14 text-center font-bold text-[var(--dim)]">مفيش حاجة بالاسم ده  جرّب كلمة تانية</p>
        )}
        </div>

        </section>
      </section></Reveal>

      {/* ---------- VOICE PANEL: reference newsletter layout, real voice ordering ---------- */}
      <Reveal variant="zoom"><section className="klane-panel poster-mint max-w-6xl mx-auto mt-3 text-[var(--brown)] px-5 py-12 sm:py-16 text-center relative overflow-hidden">
        <span aria-hidden className="anim-bean absolute top-6 left-8 opacity-30 text-[#8a4b2a]"><FlatIcon name="bean" className="w-10 h-10" /></span>
        <span aria-hidden className="anim-twinkle absolute bottom-8 right-8 text-[var(--brand-red)]"><FlatIcon name="sparkle" className="w-6 h-6" /></span>
        <div className="relative">
          <div className="flex justify-center"><span className="poster-green rounded-[2rem] px-7 py-4 shadow-xl inline-flex"><LogoLockup small /></span></div>
          <button type="button" onClick={() => { setVoiceSeed(""); setVoiceOpen(true); }} aria-label="اطلب بصوتك Voice order"
            className="voice-shape font-black text-base sm:text-lg px-6 py-2.5 mt-4 active:scale-95 transition whitespace-nowrap">
            <span className="inline-flex flex-col items-center leading-tight"><span><FlatIcon name="mic" className="w-5 h-5 inline-block align-[-4px]" /> اطلب بصوتك</span><En className="text-[9px]">Voice order</En></span>
          </button>
          <En className="eyebrow block text-[var(--brand-red)] mt-7">Say it · we will make it</En>
          <h2 className="headline-tight text-4xl sm:text-6xl font-black mt-3.5">قول طلبك… واحنا نسمعك!</h2>
          <p className="support-line text-[var(--brown)]/70 mt-4 max-w-xl mx-auto">دوس «اطلب بصوتك» وبعدين المايك الكبير وقول طلبك بالمصري — كلامك هيتكتب قدامك لايف وهنجهّزهولك في السلة تراجعه قبل ما تبعت. ولو المايك مقفول في متصفحك، مايك الكيبورد والكتابة شغالين عادي.</p>
          <form className="mt-8 mx-auto max-w-xl bg-white rounded-full p-1.5 flex items-center gap-1.5 shadow-xl"
            onSubmit={(e) => { e.preventDefault(); setVoiceSeed(voiceLine.trim()); setVoiceOpen(true); }}>
            <input aria-label="اكتب طلبك" value={voiceLine} onChange={(e) => setVoiceLine(e.target.value)}
              {...FIELDS.parseVoiceOrder.text}
              placeholder="عايز اتنين كابتشينو… or two cappuccinos"
              className="flex-1 min-w-0 bg-transparent outline-none font-bold px-4 text-[var(--brown)] placeholder:text-[var(--dim)]" />
            <button type="button" aria-label="اطلب بصوتك Voice order" onClick={() => { setVoiceSeed(""); setVoiceOpen(true); }}
              className="voice-shape shrink-0 w-11 h-11 grid place-items-center active:scale-90 transition" style={{ borderColor: "#d90429" }}>
              <FlatIcon name="mic" className="w-5 h-5" />
            </button>
            <button type="submit" className="shrink-0 bg-[var(--brand-red)] text-white font-black px-6 sm:px-8 py-3.5 rounded-full active:scale-95 transition">
              <span className="inline-flex flex-col items-center leading-tight">افهم طلبي<En className="text-[8px] opacity-85">Got it</En></span>
            </button>
          </form>
        </div>
      </section></Reveal>

      {/* ---------- FOOTER PANEL: smiley + giant name + links ---------- */}
      <Reveal variant="rise"><footer id="location" className="klane-panel poster-green scroll-mt-24 max-w-6xl mx-auto mt-3 relative overflow-hidden text-white px-5 pt-12 pb-9 text-center shadow-2xl">
        <span aria-hidden className="anim-sway absolute bottom-8 left-6 opacity-70"><FlatIcon name="wheat" className="w-9 h-9 text-[var(--wheat)]" /></span>
        <span aria-hidden className="anim-floaty absolute top-10 right-6 opacity-70"><FlatIcon name="bean" className="w-7 h-7 text-[#8a4b2a]" /></span>
        <div className="relative flex justify-center"><LogoLockup small /></div>
        <div dir="ltr" aria-hidden className="relative mt-4 select-none">
          <div className="font-display text-white text-7xl sm:text-9xl leading-[.92]">MOKA</div>
          <div className="font-display text-white text-6xl sm:text-8xl leading-[.92]">BISTRO</div>
        </div>
        <nav aria-label="روابط الفوتر" className="relative mt-8 flex flex-wrap justify-center gap-x-7 gap-y-2 font-grotesk font-extrabold">
          <a href="#menu" className="hover:text-[var(--wheat)] inline-flex flex-col items-center leading-tight">المنيو<En className="text-[9px] opacity-75">Menu</En></a>
          <a href="#featured" className="hover:text-[var(--wheat)] inline-flex flex-col items-center leading-tight">المميز<En className="text-[9px] opacity-75">Picks</En></a>
          <a href="#promos" className="hover:text-[var(--wheat)] inline-flex flex-col items-center leading-tight">الإعلانات<En className="text-[9px] opacity-75">Promos</En></a>
          <button type="button" onClick={() => { setVoiceSeed(""); setVoiceOpen(true); }} aria-label="اطلب بصوتك Voice order" className="voice-shape font-black text-sm sm:text-base px-4 sm:px-5 py-2 inline-flex flex-col items-center leading-tight whitespace-nowrap"><span><FlatIcon name="mic" className="w-4 h-4 inline-block align-[-3px]" /> اطلب بصوتك</span><En className="text-[8px]">Voice order</En></button>
          <button type="button" onClick={onCashier} className="hover:text-[var(--wheat)] inline-flex flex-col items-center leading-tight">الكاشير<En className="text-[9px] opacity-75">Cashier</En></button>
          <a href="https://www.instagram.com/mokabistroegypt/?hl=en" target="_blank" rel="noreferrer" className="hover:text-[var(--wheat)] inline-flex flex-col items-center leading-tight">إنستجرام<En className="text-[9px] opacity-75">Instagram</En></a>
        </nav>
        <p className="relative mt-6 text-sm font-bold text-white/90"><FlatIcon name="pin" className="w-4 h-4 inline-block align-[-3px]" /> <En className="text-[10px]">Zahraa El Maadi · 50 St</En> زهراء المعادي — شارع 50 · <FlatIcon name="phone" className="w-4 h-4 inline-block align-[-3px]" /> <a className="underline font-black" href="tel:+201033309925" dir="ltr">0103 330 9925</a></p>
        <p className="relative text-white/75 text-xs font-semibold mt-2">الأسعار من منيو الفرع المنشور على <a className="underline" href="https://www.egmenus.com/ar/restaurant/moka-bistro" target="_blank" rel="noreferrer">EGMenus</a> وقابلة للتعديل من الكاشير</p>
      </footer></Reveal>

      {/* ---------- CART BAR ---------- */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-0 inset-x-0 z-30 px-4 pb-safe">
          <button type="button" onClick={() => setCartOpen(true)} key={cartCount}
            className="anim-cart-bump w-full max-w-xl mx-auto flex items-center justify-between gap-2 bg-[var(--accent)] text-white rounded-full px-4 sm:px-6 py-3.5 shadow-2xl shadow-red-900/40 font-black text-base sm:text-lg mb-4">
            <span className="flex items-center gap-2 shrink-0"><FlatIcon name="cart" className="w-6 h-6" /> سلتك <En className="hidden min-[430px]:inline text-[9px] opacity-85">Your cart</En>
              <span key={cartCount} className="anim-pop bg-white text-[var(--accent)] w-7 h-7 grid place-items-center rounded-full text-sm">{cartCount}</span>
            </span>
            <span className="flex items-center gap-2 shrink-0"><span className="price-pill-invert">{cartTotal} جنيه</span> <span className="inline-flex flex-col items-center leading-tight whitespace-nowrap">كمّل الطلب ←<En className="hidden min-[430px]:block text-[8px] opacity-85">Checkout</En></span></span>
          </button>
        </div>
      )}

      {/* ---------- VOICE ORDER ---------- */}
      {voiceOpen && (
        <VoiceOrderSheet
          initialText={voiceSeed}
          onClose={() => setVoiceOpen(false)}
          onApply={(parsed) => {
            for (const p of parsed) {
              setCart((c) => ({ ...c, [p.menuItemId]: Math.min(20, (c[p.menuItemId] ?? 0) + p.qty) }));
              if (p.note.trim()) setItemNotes((n) => ({ ...n, [p.menuItemId]: p.note.trim() }));
            }
            setVoiceOpen(false);
            setCartOpen(true);
            beep(2, 1046);
            playVoiceClip(CLIP_ADDED);
          }}
        />
      )}

      {/* ---------- CART DRAWER ---------- */}
      {cartOpen && (
        <div className="fixed inset-0 z-40">
          <button type="button" aria-label="اقفل السلة" className="absolute inset-0 bg-black/45 anim-fade" onClick={() => setCartOpen(false)} />
          <div className="anim-slide-up absolute bottom-0 inset-x-0 bg-[var(--surface)] rounded-t-[2rem] max-h-[88vh] overflow-y-auto pb-safe">
            <div className="max-w-xl mx-auto px-5 py-5">
              <div className="w-14 h-1.5 bg-[var(--wheat)]/50 rounded-full mx-auto mb-4" aria-hidden />
              <h3 className="text-xl font-black flex flex-wrap items-center gap-2"> طلبك <En className="text-[10px] text-[var(--brand-red)]">Your order</En> <span className="table-pill text-base">ترابيزة <En className="text-[10px] text-white/85">Table</En> {tableNo}</span></h3>
              <div className="mt-4 space-y-3">
                {cartLines.map(({ item, qty }) => (
                  <div key={item.id} className="bg-[var(--surface2)] rounded-2xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="shrink-0 text-[var(--accent)]" aria-hidden><FlatIcon name={CAT_META[item.category]?.icon ?? "cup"} className="w-8 h-8" /></span>
                      <div className="flex-1 min-w-0">
                        <div className="font-extrabold truncate">{item.nameAr} <En className="text-[9px] text-[var(--dim)]">{item.nameEn}</En></div>
                        <span className="price-pill text-sm mt-1">{item.price * qty} جنيه</span>
                      </div>
                      <QtyControl qty={qty} onChange={(q) => setQty(item.id, q)} name={item.nameAr} />
                    </div>
                    <ItemNoteInput item={item} value={itemNotes[item.id] ?? ""} onChange={(v) => setItemNote(item.id, v)} />
                  </div>
                ))}
                {cartLines.length === 0 && <p className="text-center font-bold text-[var(--dim)] py-6"><span className="anim-bounce-soft inline-block text-[var(--dim)]" aria-hidden><FlatIcon name="cart" className="w-12 h-12 mx-auto" /></span><br /><En className="text-[11px]">Your cart is empty</En><br />السلة فاضية… اختار حاجة حلوة </p>}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-extrabold">اسمك <En className="text-[9px] text-[var(--dim)]">Your name</En> (اختياري)</span>
                  <input aria-label="اسمك" value={name} onChange={(e) => setName(e.target.value)} {...FIELDS.placeOrder.customerName}
                    placeholder="عشان ننادي عليك" className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-2xl px-4 py-2.5 outline-none font-semibold" />
                </label>
                <label className="block">
                  <span className="table-pill text-sm">رقم الترابيزة <En className="text-[9px] text-white/85">Table no.</En></span>
                  <select aria-label="رقم الترابيزة في الطلب" value={tableNo} onChange={(e) => setTableNo(Number(e.target.value))}
                    className="table-pill mt-1.5 w-full outline-none font-black text-lg" style={{ paddingBlock: ".65rem" }}>
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>ترابيزة {n}</option>)}
                  </select>
                </label>
              </div>
              <label className="block mt-3">
                <span className="text-sm font-extrabold">ملحوظة للباريستا <En className="text-[9px] text-[var(--dim)]">Note</En> (اختياري)</span>
                <input aria-label="ملحوظة للطلب" value={note} onChange={(e) => setNote(e.target.value)} {...FIELDS.placeOrder.note}
                  placeholder="سكر قليل، لبن شوفان، من غير ثلج…" className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-2xl px-4 py-2.5 outline-none font-semibold" />
              </label>
              {formError && <p role="alert" className="mt-3 font-bold text-[var(--alert)]">{formError}</p>}
              <div className="mt-5 flex items-center justify-between text-lg font-black">
                <span>الإجمالي <En className="text-[10px] text-[var(--dim)]">Total</En></span><span className="price-pill text-2xl px-5 py-1.5">{cartTotal} جنيه</span>
              </div>
              <p className="text-sm font-extrabold text-[var(--accent)]">بعد تأكيد الطلب: يرجى الدفع عند الكاشير الآن <En className="text-[9px]">Pay at the cashier now</En></p>
              <div className="mt-3 flex items-center justify-between gap-3 bg-[var(--surface2)] border-2 border-[var(--wheat)]/60 rounded-full ps-4 pe-1.5 py-1.5">
                <span className="text-sm font-black flex items-center gap-1.5">
                  <FlatIcon name="sound" className="w-5 h-5 text-[var(--green-deep)]" />
                  {voiceOn ? "هنقولك بصوت مصري: «طلبك وصلنا، وجاري تنفيذه»" : "الصوت مقفول"}
                  <En className="text-[8px] text-[var(--dim)]">Voice feedback</En>
                </span>
                <button type="button" onClick={() => { if (!voiceOn) { setVoiceOn(true); setVoiceFeedback(true); } playVoiceClip(CLIP_TEST, true); }}
                  aria-label="جرّب الصوت"
                  className="shrink-0 font-black text-sm px-4 py-2 rounded-full bg-white text-[var(--green-deep)] border-2 border-[var(--green)] active:scale-95 transition">
                  جرّب الصوت
                </button>
                <button type="button" onClick={toggleVoice} aria-pressed={voiceOn}
                  aria-label={voiceOn ? "اقفل الصوت" : "شغّل الصوت"}
                  className={`shrink-0 font-black text-sm px-4 py-2 rounded-full shadow active:scale-95 transition ${voiceOn ? "bg-[var(--green-deep)] text-white shadow-green-300/50" : "bg-[var(--bg)] text-[var(--dim)] border-2 border-[var(--border)]"}`}>
                  {voiceOn ? "الصوت شغال" : "شغّل الصوت"}
                </button>
              </div>
              <button type="button" disabled={cartLines.length === 0 || place.isPending}
                onClick={() => { setFormError(""); unlockAudio(); place.mutate(); }}
                className="mt-4 w-full bg-[var(--accent)] disabled:opacity-50 text-white font-black text-lg py-4 rounded-full shadow-xl shadow-red-300/60">
                {place.isPending ? "بيتبعت للكاشير… SENDING" : "ابعت الطلب للكاشير · SEND ORDER"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* Per-item note under every menu item — travels with the cart line to the cashier */
function ItemNoteInput({ item, value, onChange, onPoster = false }: {
  item: MenuItem; value: string; onChange: (v: string) => void; onPoster?: boolean;
}) {
  return (
    <label className="block mt-2.5">
      <span className="sr-only">ملحوظة خاصة بـ{item.nameAr}</span>
      <span className={`flex items-center gap-1.5 rounded-full border-2 px-3 transition ${onPoster
        ? "bg-white/95 border-transparent text-[var(--text)]"
        : value.trim()
          ? "bg-[var(--surface2)] border-[var(--brand-red)]"
          : "bg-[var(--bg)] border-dashed border-[var(--border)] focus-within:border-[var(--green)]"}`}>
        <span aria-hidden className="shrink-0 text-[var(--dim)]"><FlatIcon name="pencil" className="w-4 h-4" /></span>
        <input
          aria-label={`ملحوظة خاصة بـ${item.nameAr}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...FIELDS.placeOrder.items.note}
          placeholder={NOTE_HINT[item.category] ?? "ملحوظة للصنف ده… عايزه إزاي؟"}
          className="w-full bg-transparent outline-none text-[13px] font-bold py-1.5 placeholder:text-[var(--dim)] placeholder:font-semibold"
        />
        {value.trim() && <span aria-hidden className="shrink-0 text-[var(--green-deep)]"><FlatIcon name="check" className="w-4 h-4" /></span>}
      </span>
    </label>
  );
}

function QtyControl({ qty, onChange, name }: { qty: number; onChange: (q: number) => void; name: string }) {
  if (qty === 0) {
    return (
      <button type="button" aria-label={`ضيف ${name}`} onClick={() => onChange(1)}
        className="shrink-0 bg-[var(--green-deep)] text-white font-black px-3.5 py-1.5 rounded-full shadow-md shadow-green-300/50 hover:brightness-110 inline-flex flex-col items-center leading-tight"> <span>ضيف +</span><En className="text-[8px] opacity-85">Add</En>
      </button>
    );
  }
  return (
    <div className="shrink-0 flex items-center gap-1 bg-[var(--accent)] text-white rounded-full px-1.5 py-1 shadow-md shadow-red-300/50">
      <button type="button" aria-label={`زوّد ${name}`} onClick={() => onChange(qty + 1)} className="w-8 h-8 grid place-items-center font-black text-lg">+</button>
      <span key={qty} className="anim-pop font-black w-6 text-center">{qty}</span>
      <button type="button" aria-label={`قلّل ${name}`} onClick={() => onChange(qty - 1)} className="w-8 h-8 grid place-items-center font-black text-lg">−</button>
    </div>
  );
}

/* ============================== VOICE ORDER ============================== */
type ParsedItem = ApiResponse<typeof api, "parseVoiceOrder">["items"][number];
type VoiceClarification = ApiResponse<typeof api, "parseVoiceOrder">["clarifications"][number];
/* One recognition result: [0] is the best transcript; isFinal marks a
   settled segment (written into the order field in ink), while interim
   results are the words still being spoken (shown grey, live). */
type SpeechRecResult = { isFinal: boolean } & ArrayLike<{ transcript: string }>;
type SpeechRec = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start: () => void; stop: () => void; abort: () => void;
  onstart: (() => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SpeechRecResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function VoiceOrderSheet({ onClose, onApply, initialText = "" }: {
  onClose: () => void;
  onApply: (items: ParsedItem[]) => void;
  initialText?: string;
}) {
  /* text = settled words in the editable order field (typed, keyboard
     dictation, or final mic segments). interim = the words the customer
     is saying right now, shown grey under the field until they settle. */
  const [text, setText] = useState(initialText);
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const supported = typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  /* Status line from the owner's voice-order tool (voice-order.js),
     integrated here: بسمعك… / مسمعتش… / المايك مقفول… — mic trouble is
     never a dead end, the typing fallback below is always visible. */
  const [status, setStatusState] = useState(
    supported ? "" : "المتصفح ده مش داعم الطلب بالصوت، اكتب طلبك هنا.",
  );
  const [parsed, setParsed] = useState<ParsedItem[] | null>(null);
  const [unmatched, setUnmatched] = useState("");
  /* Generic («قهوة»/«ساندويتش») or low-confidence mentions come back as
     tappable choices instead of a wrong guess; unmatched words carry
     the closest real menu suggestions. */
  const [clarifications, setClarifications] = useState<VoiceClarification[]>([]);
  const [suggestions, setSuggestions] = useState<ParsedItem[]>([]);
  const pickOption = (opt: ParsedItem, clarIdx: number | null) => {
    const rows: ParsedItem[] = opt.split?.length
      ? opt.split.map((sp) => ({ ...opt, qty: sp.qty, note: sp.note, split: undefined }))
      : [{ ...opt, split: undefined }];
    setParsed((prev) => {
      const next = [...(prev ?? [])];
      for (const r of rows) {
        const ex = next.find((x) => x.menuItemId === r.menuItemId && x.note === r.note);
        if (ex) ex.qty = Math.min(20, ex.qty + r.qty); else next.push(r);
      }
      return next;
    });
    if (clarIdx !== null) setClarifications((prev) => prev.filter((_, xi) => xi !== clarIdx));
    else setSuggestions([]);
    setError("");
  };
  const recRef = useRef<SpeechRec | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const micBtnRef = useRef<HTMLButtonElement>(null);
  const textValueRef = useRef(initialText);
  const lastParsedRef = useRef("");
  const listeningRef = useRef(false);
  /* finalText = settled words of THIS tap only (one order per tap);
     errored = an onerror already explained itself, so onend stays quiet. */
  const finalTextRef = useRef("");
  const erroredRef = useRef(false);
  const finishRef = useRef<(() => void) | null>(null);
  /* wanted = customer tapped the mic and hasn't tapped stop since;
     guards the permission preflight below from starting late. */
  const wantedRef = useRef(false);
  const setStatus = (msg: string) => setStatusState(msg);

  const parse = useMutation({
    mutationFn: (t: string) => api.parseVoiceOrder({ text: t }),
    onSuccess: (r, t) => {
      if (t !== textValueRef.current.trim()) return; /* stale: newer dictation already on its way */
      if (!listeningRef.current) setStatus("");
      setParsed(r.items);
      setUnmatched(r.unmatched);
      setClarifications(r.clarifications ?? []);
      setSuggestions(r.suggestions ?? []);
      if (r.items.length === 0 && !(r.clarifications?.length) && !(r.suggestions?.length)) {
        setError("معرفناش نلاقي أصناف من المنيو في كلامك — جرّب تقول اسم الصنف زي ما هو في المنيو، أو عدّل الكلام في الخانة فوق.");
        if (!listeningRef.current) playVoiceClip(CLIP_ORDER_RETRY);
      } else {
        /* Understood items are reviewed on screen below; the recorded
           Egyptian clip invites the review (no device-voice readback of
           the items — it could sound Gulf). «ضفنا طلبك للسلة» speaks
           when the customer adds them to the cart. */
        setError("");
        if (!listeningRef.current) playVoiceClip(CLIP_ORDER_REVIEW);
      }
    },
    onError: (e, t) => {
      if (t !== textValueRef.current.trim()) return;
      if (!listeningRef.current) setStatus("");
      setError(e instanceof Error ? e.message : "حصلت مشكلة في فهم الطلب، حاول تاني");
      if (!listeningRef.current) playVoiceClip(CLIP_ORDER_RETRY);
    },
  });
  const parseMutate = parse.mutate;

  /* deliver(text) from voice-order.js: empty means we heard nothing;
     otherwise the final text goes to parseVoiceOrder and the understood
     items land in the cart review below — never straight to the cashier. */
  const deliver = (raw: string) => {
    const clean = raw.trim();
    if (!clean) {
      setStatus("مسمعتش حاجة، جرّب تاني أو اكتب طلبك");
      if (!listeningRef.current) playVoiceClip(CLIP_ORDER_RETRY);
      return;
    }
    setError("");
    setStatus("تمام، براجع طلبك…");
    lastParsedRef.current = clean;
    unlockAudio();
    parseMutate(clean);
  };

  const focusOrderField = () => {
    textRef.current?.focus();
    textRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  /* Open on the big mic button, not the keyboard: one tap and the
     customer speaks; the keyboard only comes up if they tap the field. */
  useEffect(() => {
    const id = window.setTimeout(() => micBtnRef.current?.focus({ preventScroll: true }), 120);
    return () => window.clearTimeout(id);
  }, []);

  /* Her voice greets the customer as the sheet opens (the tap that opened
     it allows playback); tapping the mic cuts it off before listening. */
  useEffect(() => {
    playVoiceClip(CLIP_ORDER_OPEN);
    return () => stopSheetVoiceClip();
  }, []);

  /* Auto-parse: once dictation/typing settles (~1.4s with no new text),
     understand the order by itself — no extra tap needed. */
  useEffect(() => {
    textValueRef.current = text;
    const trimmed = text.trim();
    if (!trimmed) { setParsed(null); setUnmatched(""); setClarifications([]); setSuggestions([]); lastParsedRef.current = ""; return; }
    if (listening || trimmed.length < 3 || trimmed === lastParsedRef.current) return;
    const id = window.setTimeout(() => {
      lastParsedRef.current = trimmed;
      setError("");
      parseMutate(trimmed);
    }, 1400);
    return () => window.clearTimeout(id);
  }, [text, listening, parseMutate]);

  /* The big mic, exactly as the owner's voice-order.js behaves, adapted
     to React state: Egyptian Arabic (ar-EG), interim words shown live,
     ONE order per tap (continuous: false — recognition ends by itself
     when the customer stops talking, or when they tap وقف), and the
     final text is delivered to parseVoiceOrder for cart review. Every
     failure path lands on the always-visible typing fallback. Note:
     some in-app webviews block SpeechRecognition entirely; the direct
     mic works in Chrome on the published HTTPS link. */
  const startListening = () => {
    setError("");
    stopVoiceClip(); /* never speak over the mic — cut the greeting here */
    unlockAudio(); /* prime spoken feedback inside this tap */
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      setStatus("المتصفح ده مش داعم الطلب بالصوت، اكتب طلبك هنا.");
      playVoiceClip(CLIP_ORDER_RETRY);
      focusOrderField();
      return;
    }
    const rec = new SR();
    rec.lang = "ar-EG";          /* عربي مصري */
    rec.interimResults = true;   /* نعرض الكلام وهو بيتقال */
    rec.continuous = false;      /* طلب واحد في كل ضغطة */
    rec.maxAlternatives = 1;
    finalTextRef.current = "";
    erroredRef.current = false;
    let finished = false;

    rec.onstart = () => {
      stopVoiceClip();
      finalTextRef.current = "";
      listeningRef.current = true;
      setListening(true);
      setInterim("");
      setStatus("بسمعك… قول طلبك");
    };
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (!result) continue;
        const said = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalTextRef.current += said;
          const segment = said.trim();
          if (segment) {
            /* Settled words are written into the editable field in ink,
               appended — earlier words / hand edits stay. */
            const prev = textValueRef.current;
            const joined = (!prev ? segment : prev.endsWith(" ") ? prev + segment : `${prev} ${segment}`)
              .slice(0, 500); /* parseVoiceOrder text cap */
            textValueRef.current = joined;
            setText(joined);
          }
        } else {
          live += said;
        }
      }
      setInterim(live.trim());
    };
    rec.onerror = (e) => {
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      if (e.error === "aborted") { setStatus(""); return; }
      erroredRef.current = true;
      /* Mic is off now: her voice asks for another try / the fallback. */
      playVoiceClip(CLIP_ORDER_RETRY);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantedRef.current = false;
        setStatus("المايك مقفول من المتصفح — دوس «اتكلم من مايك كيبورد موبايلك» تحت واتكلم، أو اكتب طلبك");
        focusOrderField();
      } else if (e.error === "no-speech") {
        setStatus("مسمعتش صوت، قرّب من الموبايل وجرّب تاني");
      } else if (e.error === "network") {
        setStatus("الصوت محتاج إنترنت");
        focusOrderField();
      } else {
        setStatus("حصلت مشكلة في الصوت، جرّب تاني أو اكتب طلبك.");
        focusOrderField();
      }
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      wantedRef.current = false;
      const wasListening = listeningRef.current;
      listeningRef.current = false;
      setListening(false);
      setInterim("");
      if (recRef.current === rec) recRef.current = null;
      if (!wasListening) return; /* an error already explained itself */
      const finalText = finalTextRef.current.trim();
      if (finalText) {
        setStatus("تمام، براجع طلبك…");
        /* Final words already sit in the field; deliver the field text
           so anything typed before speaking is reviewed together. */
        deliver(textValueRef.current.trim() || finalText);
      } else if (!erroredRef.current) {
        setStatus("مسمعتش حاجة، جرّب تاني أو اكتب طلبك");
        playVoiceClip(CLIP_ORDER_RETRY);
      }
    };
    rec.onend = finish;
    finishRef.current = finish;
    recRef.current = rec;
    wantedRef.current = true;
    const begin = () => {
      if (!wantedRef.current || recRef.current !== rec) return;
      try {
        rec.start();
        listeningRef.current = true;
        setListening(true);
        setStatus("بسمعك… قول طلبك");
      } catch {
        /* start() وهي شغالة أصلًا بترمي خطأ في بعض المتصفحات */
        wantedRef.current = false;
        listeningRef.current = false;
        setListening(false);
        if (recRef.current === rec) recRef.current = null;
        setStatus("استنى ثانية وجرّب تاني.");
        playVoiceClip(CLIP_ORDER_RETRY);
      }
    };
    /* In-site mic only: ask the browser for the microphone first so its
       «سماح» prompt actually appears (SpeechRecognition alone sometimes
       fails with not-allowed without ever prompting). The stream is
       released immediately; recognition does the listening. If the
       preflight is refused we still try recognition once — it is the
       authority, and its error lands on the keyboard-mic fallback. */
    setStatus("بنفتح المايك… لو المتصفح سألك دوس «سماح»");
    const md = navigator.mediaDevices;
    if (md?.getUserMedia) {
      md.getUserMedia({ audio: true })
        .then((stream) => { stream.getTracks().forEach((t) => t.stop()); begin(); })
        .catch(() => begin());
    } else {
      begin();
    }
  };

  /* Tap again (or وقف) = done talking: rec.stop() lets the browser
     settle the last words, then onend delivers them. The timer is a
     safety net for webviews that never fire onend after stop(). */
  const stopListening = () => {
    wantedRef.current = false;
    const rec = recRef.current;
    if (!rec) { listeningRef.current = false; setListening(false); setInterim(""); return; }
    try { rec.stop(); } catch { /* already stopped */ }
    window.setTimeout(() => {
      if (recRef.current === rec) finishRef.current?.();
    }, 3000);
  };

  useEffect(() => () => {
    listeningRef.current = false;
    try { recRef.current?.abort(); } catch { /* unmount */ }
  }, []);

  const total = (parsed ?? []).reduce((s, p) => s + p.price * p.qty, 0);

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="اقفل الطلب الصوتي" className="absolute inset-0 bg-black/50 anim-fade" onClick={onClose} />
      <div className="anim-slide-up absolute bottom-0 inset-x-0 bg-[var(--surface)] rounded-t-[2rem] max-h-[92vh] overflow-y-auto pb-safe">
        <div className="poster-red relative overflow-hidden text-white px-5 pt-5 pb-6 text-center rounded-t-[2rem]">
          <div className="absolute inset-0 pattern-dots opacity-50" aria-hidden />
          <span aria-hidden dir="ltr" className="anim-drift font-script absolute -top-6 left-2 text-[6rem] leading-none text-white/25 select-none pointer-events-none">bistro</span>
          <div className="relative">
            <div className="w-14 h-1.5 bg-white/60 rounded-full mx-auto mb-3" aria-hidden />
            <h3 className="text-xl sm:text-2xl font-black"><span className="voice-shape inline-flex flex-col items-center leading-tight px-6 sm:px-7 py-2.5 whitespace-nowrap"><span><FlatIcon name="mic" className="w-5 h-5 inline-block align-[-4px]" /> اطلب بصوتك</span><En className="text-[10px]">Voice order</En></span></h3>
            <p className="font-bold text-white/95 mt-2">دوس المايك الكبير واتكلم — كلامك هيتكتب قدامك على طول 🎤</p>
          </div>
        </div>

        <div className="max-w-xl mx-auto px-5 py-5">
          <ol className="bg-[var(--surface2)] border-2 border-[var(--green)]/50 rounded-3xl px-4 py-3.5 space-y-1.5 font-bold text-[15px] leading-relaxed">
            <li><span className="inline-grid place-items-center w-6 h-6 rounded-full bg-[var(--green-deep)] text-white text-sm font-black align-[-5px] ms-1">١</span> {supported ? "دوس المايك الكبير اللي تحت" : "اكتب طلبك في الخانة اللي تحت أو اتكلم من مايك الكيبورد"}</li>
            <li><span className="inline-grid place-items-center w-6 h-6 rounded-full bg-[var(--green-deep)] text-white text-sm font-black align-[-5px] ms-1">٢</span> اتكلم بالمصري براحتك — مثال: «اتنين لاتيه مثلج من غير ثلج وكيك ماتيلدا» — وكلامك هيتكتب قدامك لايف في خانة الطلب</li>
            <li><span className="inline-grid place-items-center w-6 h-6 rounded-full bg-[var(--green-deep)] text-white text-sm font-black align-[-5px] ms-1">٣</span> خلّصت؟ دوس «وقف» أو استنى ثانية بعد ما تخلّص كلام — هنراجع طلبك لوحدنا ونجهّزهولك في السلة تراجعه قبل التأكيد</li>
          </ol>

          {/* The big mic: tap to talk, tap again (or وقف) when done.
              Unsupported browser: mic hidden, typing fallback shown —
              exactly like voice-order.js. */}
          <div className="mt-5 flex flex-col items-center">
            {supported && (
            <button type="button" ref={micBtnRef}
              onClick={() => (listening ? stopListening() : startListening())}
              aria-label={listening ? "وقف المايك" : "افتح المايك واتكلم"}
              aria-pressed={listening}
              className={`relative grid place-items-center w-28 h-28 rounded-full text-white shadow-xl active:scale-95 transition ${listening ? "bg-[var(--brand-red)] shadow-red-300/60 anim-pulse-ring" : "bg-[var(--green-deep)] shadow-green-300/60"}`}>
              <FlatIcon name="mic" className="w-12 h-12" />
              {listening && (
                <span aria-hidden className="absolute -bottom-1 inset-x-0 flex items-end justify-center gap-1 h-6">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className="eq-bar w-1.5 h-5 rounded-full bg-[var(--brand-red)]" style={{ animationDelay: `${i * 0.12}s` }} />
                  ))}
                </span>
              )}
            </button>
            )}
            <p role="status" className={`mt-3 font-black text-lg text-center px-2 ${listening ? "text-[var(--brand-red)]" : status && !status.startsWith("تمام") ? "text-[var(--alert)]" : "text-[var(--green-deep)]"}`}>
              {status || (listening ? "بسمعك… قول طلبك" : "دوس المايك واتكلم")}
            </p>
            {listening ? (
              <button type="button" onClick={() => stopListening()} aria-label="وقف المايك وخلّصت كلام"
                className="mt-2 bg-[var(--brand-red)] text-white font-black text-base px-8 py-3 rounded-full shadow-xl shadow-red-300/60 active:scale-95 transition">
                ⏹ خلّصت — وقف المايك
              </button>
            ) : supported && !status ? (
              <p className="mt-1 text-sm font-semibold text-[var(--dim)] text-center">
                أول مرة المتصفح هيطلب إذن المايك — دوس «سماح» واتكلم
              </p>
            ) : null}
          </div>

          <label className="block mt-5">
            <span className="text-sm font-extrabold">طلبك بيتكتب هنا <En className="text-[9px] text-[var(--dim)]">Your order</En> — تقدر تعدّل فيه قبل ما تأكّد</span>
            <span className={`mt-1.5 block bg-[var(--bg)] border-[3px] rounded-3xl px-4 py-3.5 ${listening ? "border-[var(--brand-red)]" : "border-[var(--green)] focus-within:border-[var(--green-deep)]"}`}>
              <textarea ref={textRef} lang="ar-EG" dir="rtl" enterKeyHint="done"
                aria-label="نص طلبك الصوتي" value={text}
                onChange={(e) => { textValueRef.current = e.target.value; setText(e.target.value); }}
                onKeyDown={(e) => {
                  /* Typing fallback from voice-order.js: Enter sends. */
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (listening) stopListening();
                    else deliver(textValueRef.current);
                  }
                }}
                {...FIELDS.parseVoiceOrder.text} rows={3}
                placeholder="كلامك هيظهر هنا وانت بتتكلم… أو اكتب طلبك بنفسك: عايز كابتشينو سكر قليل وواحد موهيتو فراولة"
                className="w-full bg-transparent outline-none font-bold text-lg leading-relaxed resize-none" />
              {listening && (
                <span aria-live="polite" className="block border-t border-dashed border-[var(--border)] pt-2 mt-1 font-bold text-lg leading-relaxed text-[var(--dim)]">
                  <span aria-hidden className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--brand-red)] anim-pulse-ring align-middle ms-1" />
                  {interim ? <>{interim}…</> : "بسمعك… قول طلبك"}
                </span>
              )}
            </span>
          </label>
          <p role="status" className="mt-2 text-sm font-bold text-[var(--green-deep)]">
            {listening
              ? "الكلام الرمادي ده اللي بتقوله دلوقتي، وأول ما الجملة تثبت هتتكتب فوق بالأسود — دوس «وقف» لما تخلّص، أو استنى ثانية وهنراجع طلبك لوحدنا"
              : parse.isPending
                ? "بنفهم طلبك دلوقتي…"
                : text.trim().length >= 3
                  ? "تمام، هنفهم طلبك تلقائياً — راجعه وعدّل فيه براحتك قبل ما تأكّد"
                  : "أول ما كلامك يتكتب هنا، هنفهم طلبك تلقائياً ونجهّزهولك في السلة"}
          </p>

          {error && <p role="alert" className="mt-3 font-bold text-[var(--alert)] bg-[var(--surface2)] border border-[var(--wheat)]/60 rounded-2xl px-4 py-3">{error}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" aria-label="افتح خانة الطلب واتكلم من مايك الكيبورد"
              onClick={() => { stopVoiceClip(); if (listening) stopListening(); focusOrderField(); }}
              className="bg-[var(--surface)] border-2 border-[var(--green)] text-[var(--green-deep)] font-black text-sm px-4 py-2.5 rounded-full active:scale-95 transition inline-flex items-center gap-1.5">
              <FlatIcon name="mic" className="w-4 h-4" />
              أو اتكلم من مايك كيبورد موبايلك 🎤
            </button>
            <button type="button" onClick={() => playVoiceClip(CLIP_TEST, true)} aria-label="جرّب الصوت"
              className="bg-[var(--surface)] border-2 border-[var(--brand-red)] text-[var(--brand-red)] font-black text-sm px-4 py-2.5 rounded-full active:scale-95 transition inline-flex items-center gap-1.5">
              <FlatIcon name="sound" className="w-4 h-4" /> جرّب الصوت — هتسمع «أهلاً بيك في موكا بيسترو»
            </button>
          </div>

          <button type="button" disabled={text.trim().length < 2 || parse.isPending || listening}
            onClick={() => deliver(text)}
            className="mt-4 w-full bg-[var(--accent)] disabled:opacity-50 text-white font-black text-lg py-4 rounded-full shadow-xl shadow-red-300/60">
            {parse.isPending ? "بنفهم طلبك…" : "افهم طلبي دلوقتي · GOT IT"}
          </button>

          {((parsed && parsed.length > 0) || clarifications.length > 0 || suggestions.length > 0) && (
            <div className="anim-pop mt-6">
              <h4 className="font-black text-lg">ده اللي فهمناه <En className="text-[10px] text-[var(--brand-red)]">Here is your order</En> — راجعه وعدّل براحتك</h4>
              <div className="mt-3 space-y-3">
                {(parsed ?? []).map((p, i) => (
                  <div key={`${p.menuItemId}-${i}`} className="bg-[var(--surface2)] border-2 border-[var(--wheat)]/60 rounded-3xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-black">{p.nameAr}</div>
                        <span className="price-pill text-sm mt-1">{p.price * p.qty} جنيه</span>
                      </div>
                      <QtyControl qty={p.qty} name={p.nameAr}
                        onChange={(q) => setParsed((prev) => (prev ?? []).map((x, xi) => xi === i ? { ...x, qty: q } : x).filter((x) => x.qty > 0))} />
                    </div>
                    <label className="block mt-2.5">
                      <span className="sr-only">ملحوظة {p.nameAr}</span>
                      <span className="flex items-center gap-1.5 rounded-full border-2 border-dashed border-[var(--brand-red)] bg-white/80 px-3">
                        <span aria-hidden className="shrink-0 text-[var(--dim)]"><FlatIcon name="pencil" className="w-4 h-4" /></span>
                        <input aria-label={`ملحوظة ${p.nameAr}`} value={p.note}
                          onChange={(e) => setParsed((prev) => (prev ?? []).map((x, xi) => xi === i ? { ...x, note: e.target.value } : x))}
                          {...FIELDS.placeOrder.items.note}
                          placeholder="ملحوظة للصنف ده…" className="w-full bg-transparent outline-none text-[13px] font-bold py-1.5 text-[var(--text)] placeholder:text-[var(--dim)]" />
                      </span>
                    </label>
                  </div>
                ))}
              </div>
              {clarifications.map((c, ci) => (
                <div key={`${c.phrase}-${ci}`} className="mt-4 bg-amber-50 border-2 border-amber-200 rounded-3xl px-4 py-3.5">
                  <p className="font-black text-amber-900">{c.question} <span className="text-amber-700/80 text-sm">دوس على اختيارك</span></p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {c.options.map((o) => (
                      <button key={o.menuItemId} type="button" onClick={() => pickOption(o, ci)}
                        aria-label={`اختار ${o.nameAr}`}
                        className="bg-white border-2 border-[var(--green)] text-[var(--green-deep)] font-black text-sm px-4 py-2.5 rounded-full active:scale-95 transition">
                        {o.qty > 1 ? `${o.qty}× ` : ""}{o.nameAr} · {o.price} جنيه{o.note ? ` (${o.note})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {unmatched && (
                <div className="mt-3 font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
                  <p>الجزء ده مش في المنيو فمضفناهوش: «{unmatched}»{suggestions.length ? " — أقرب حاجة عندنا:" : " — اختار بديل من المنيو لو تحب."}</p>
                  {suggestions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {suggestions.map((o) => (
                        <button key={o.menuItemId} type="button" onClick={() => pickOption(o, null)}
                          aria-label={`اختار ${o.nameAr} بدل ${unmatched}`}
                          className="bg-white border-2 border-[var(--brand-red)] text-[var(--brand-red)] font-black text-sm px-4 py-2.5 rounded-full active:scale-95 transition">
                          {o.nameAr} · {o.price} جنيه
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between font-black text-lg">
                <span>الإجمالي <En className="text-[10px] text-[var(--dim)]">Total</En></span><span className="price-pill text-2xl px-5 py-1.5">{total} جنيه</span>
              </div>
              <button type="button" disabled={!parsed || parsed.length === 0}
                onClick={() => parsed && onApply(parsed)}
                className="mt-3 w-full bg-[var(--green-deep)] disabled:opacity-50 text-white font-black text-lg py-4 rounded-full shadow-xl shadow-green-300/60"> ضيف للسلة وراجع طلبك · <En className="text-[11px]">Add to cart</En>
              </button>
              <p className="mt-2.5 text-center text-sm font-semibold text-[var(--dim)]">مش هنبعت حاجة للكاشير غير لما تأكّد بنفسك من السلة</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================== TRACKING ============================== */
/* ===== Web Push: lock-screen notifications for the customer's order =====
   Owner (2026-12-23): «عايز PUSH NOTIFICATION توصل للعميل حتى وهو قافل
   LOCK SCREEN ON MOBILE». The customer taps «فعّل إشعارات الطلب» here on
   the tracking screen (permission is only ever requested on that tap),
   the page registers sw.js + subscribes with PushManager (VAPID public
   key from the server), and the subscription is stored server-side tied
   to this order. From then on every cashier status change (بيتحضّر /
   جاهز / اتسلّم / اتلغى) arrives as a real push on the lock screen, even
   with the page closed. iOS only allows this from an installed home-
   screen app (16.4+), so iPhone customers get add-to-home-screen steps. */
/* Push modal + status card are ALWAYS deep green (#143d28) with white/
   cream text in both color schemes (owner 2026-12-24: «الكلام غامق
   عايزه ابيض» — brown text on the dark-mode green surface was
   unreadable). Never put --brown/--dim/--green-deep text in here. */
type PushState = "checking" | "idle" | "working" | "enabled" | "denied" | "unsupported" | "ios" | "error";
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function isIosDevice(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isStandaloneApp(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as unknown as { standalone?: boolean }).standalone === true;
}
function pushSupported(): boolean {
  return window.isSecureContext
    && "serviceWorker" in navigator
    && "PushManager" in window
    && "Notification" in window;
}

function PushEnable({ tracking, orderId, promptModal = false }: {
  tracking: { id: number; token: string }; orderId: number;
  /* Right after order confirmation: also offer enabling in a prominent
     centered modal (owner 2026-12-23: «عايز NOTIFICATION يظهر على
     الموبيل والشاشه تكون فيها الاشعار»). Permission is still only ever
     requested on the customer's tap of the big enable button. */
  promptModal?: boolean;
}) {
  const [state, setState] = useState<PushState>("checking");
  const [message, setMessage] = useState("");
  const [modalDismissed, setModalDismissed] = useState(false);
  /* Enabled by a tap in THIS visit (vs quietly auto-tied): the modal then
     confirms «إشعارات موكا شغالة ✓» instead of vanishing silently. */
  const [justEnabled, setJustEnabled] = useState(false);

  /* On open: classify the device, and if this browser already granted
     permission + holds a subscription, quietly tie it to this order too
     (same phone, new order — no need to tap again). */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isIosDevice() && !isStandaloneApp()) { if (!cancelled) setState("ios"); return; }
      if (!pushSupported()) { if (!cancelled) setState("unsupported"); return; }
      if (Notification.permission === "denied") { if (!cancelled) setState("denied"); return; }
      if (Notification.permission === "granted") {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          if (sub) {
            const json = sub.toJSON();
            if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
              await api.subscribePush({
                orderId: tracking.id, trackingToken: tracking.token, notify: false,
                subscription: { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
              });
              if (!cancelled) {
                setState("enabled");
                setMessage("إشعارات الطلب شغالة على الموبايل ده ✓ — هيوصلك تنبيه على شاشة موبايلك مع كل تغيير في حالة الطلب.");
              }
              return;
            }
          }
        } catch { /* fall through to the enable button */ }
      }
      if (!cancelled) setState("idle");
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracking.id]);

  const enable = async () => {
    setState("working"); setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setState("denied"); return; }
      const reg = await navigator.serviceWorker.register("sw.js");
      /* Wait until the worker is active before subscribing (first visit
         it is still installing). */
      const worker = reg.active ?? reg.waiting ?? reg.installing;
      if (worker && worker.state !== "activated") {
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 8000);
          worker.addEventListener("statechange", () => {
            if (worker.state === "activated") { window.clearTimeout(timer); resolve(); }
          });
        });
      }
      const { publicKey } = await api.getPushPublicKey({});
      const applicationServerKey = urlBase64ToUint8Array(publicKey);
      let sub = await reg.pushManager.getSubscription();
      if (sub) {
        /* A subscription made under an older VAPID key can never receive
           from this server again — replace it. */
        const existing = sub.options.applicationServerKey;
        const same = existing
          && new Uint8Array(existing).length === applicationServerKey.length
          && new Uint8Array(existing).every((b, i) => b === applicationServerKey[i]);
        if (!same) { await sub.unsubscribe().catch(() => false); sub = null; }
      }
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as BufferSource,
        });
      }
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("incomplete subscription");
      }
      /* notify=true: the server immediately sends the test push
         «إشعارات موكا شغالة ✅ كده هيوصلك تنبيه على شاشة موبايلك لما
         طلبك يجهز» so the customer sees it land on the phone screen. */
      const { notified } = await api.subscribePush({
        orderId: tracking.id, trackingToken: tracking.token, notify: true,
        subscription: { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
      });
      setState("enabled");
      setJustEnabled(true);
      setMessage(notified
        ? "بعتنا إشعار تجريبي دلوقتي — شوفه على شاشة موبايلك. كده هيوصلك تنبيه لما طلبك يتحضّر ويجهز، حتى لو قفلت الصفحة أو الموبايل."
        : "كده هيوصلك تنبيه على شاشة موبايلك لما طلبك يتحضّر ويجهز، حتى لو قفلت الصفحة أو الموبايل.");
    } catch {
      setState("error");
      setMessage("ما قدرناش نفعّل الإشعارات من هنا. افتح رابط الكافيه في متصفح Chrome على الموبايل وحاول تاني، أو سيب الصفحة دي مفتوحة وهننبّهك هنا أول ما طلبك يجهز.");
    }
  };

  const iosGuidance = (
    <div className="font-bold text-white text-start leading-relaxed">
      <p>على الآيفون، الإشعارات بتشتغل بس بعد ما تضيف موكا للشاشة الرئيسية:</p>
      <ol className="list-decimal ps-6 mt-1.5 space-y-1">
        <li>دوس زرار المشاركة <span dir="ltr" className="font-black">Share</span> تحت في Safari</li>
        <li>اختار «إضافة إلى الشاشة الرئيسية» <span dir="ltr" className="font-black">Add to Home Screen</span></li>
        <li>افتح موكا من الأيقونة الجديدة، واطلب، ودوس «فعّل إشعارات الطلب»</li>
      </ol>
      <p className="mt-1.5">لحد ما تعمل كده، سيب الصفحة دي مفتوحة وهننبّهك هنا أول ما طلبك #{orderId} يجهز.</p>
    </div>
  );
  const deniedGuidance = (
    <div className="font-bold text-white text-start leading-relaxed" role="status">
      <p>الإشعارات مقفولة للموقع ده من إعدادات Chrome. فعّلها كده:</p>
      <ol className="list-decimal ps-6 mt-1.5 space-y-1">
        <li>دوس أيقونة القفل أو الإعدادات اللي جنب رابط الموقع فوق</li>
        <li>اختار <span dir="ltr" className="font-black">Site settings</span> إعدادات الموقع</li>
        <li>افتح <span dir="ltr" className="font-black">Notifications</span> الإشعارات واختار <span dir="ltr" className="font-black">Allow</span> سماح</li>
        <li>ارجع هنا وحدّث الصفحة، وبعدين دوس «فعّل إشعارات الطلب»</li>
      </ol>
      <p className="mt-1.5">لحد ما تعمل كده سيب الصفحة مفتوحة وهننبّهك هنا أول ما طلبك يجهز.</p>
    </div>
  );
  const unsupportedGuidance = (
    <p className="font-bold text-white" role="status">
      المتصفح ده ما بيدعمش إشعارات شاشة الموبايل. افتح رابط الكافيه في Chrome على أندرويد،
      أو على آيفون ضيف موكا للشاشة الرئيسية وافتحها من الأيقونة. لحد ما تعمل كده سيب الصفحة
      دي مفتوحة وهننبّهك هنا أول ما طلبك #{orderId} يجهز.
    </p>
  );
  /* Android hides notification CONTENT on the lock screen by default on
     many phones (sound/vibration arrive, message doesn't). No website
     can override that privacy setting — so after enabling, tell the
     customer exactly where to flip it (owner's own phone test
     2026-12-23: push arrived with sound, no visible message). */
  const lockScreenHelp = (
    <p className="mt-3 text-sm font-bold text-white bg-white/10 border border-[#e3a72f]/70 rounded-2xl px-4 py-3 leading-relaxed text-start">
      لو سمعت صوت الإشعار ومشفتش الرسالة وانت قافل الشاشة: افتح إعدادات الموبايل
      ← الإشعارات ← إشعارات شاشة القفل ← <span className="font-black">إظهار المحتوى</span>،
      واتأكد إن إشعارات Chrome ظاهرة على شاشة القفل.
    </p>
  );
  const enableButton = (big: boolean) => (
    <button type="button" onClick={() => void enable()} disabled={state === "working" || state === "checking"}
      aria-label="فعّل إشعارات الطلب على شاشة الموبايل"
      className={`w-full bg-[var(--green-deep)] text-white font-black rounded-full shadow-xl shadow-green-300/50 active:scale-95 transition disabled:opacity-60 ${big ? "text-lg py-4" : "mt-3 text-lg py-4"}`}>
      {state === "working" ? "بنفعّل الإشعارات…" : <>فعّل إشعارات الطلب <En className="text-[10px] opacity-85">Enable push</En></>}
    </button>
  );

  /* Centered modal right after confirming the order. Hidden while still
     classifying the device, and when notifications were already on
     (auto-tied) — it only interrupts when there is something to decide,
     or to confirm a fresh enable with ✓. */
  const showModal = promptModal && !modalDismissed && state !== "checking"
    && (state !== "enabled" || justEnabled);
  /* In tall embedded webviews the fixed overlay spans the whole page
     height, so bring the card itself into the visible center. On a real
     phone browser the overlay is exactly the viewport and this is a
     no-op. */
  const modalCardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (showModal) modalCardRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [showModal]);

  return (
    <>
      {showModal && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true"
          aria-label="فعّل إشعارات الطلب عشان يوصلك تنبيه على شاشة الموبايل لما طلبك يجهز">
          <button type="button" aria-label="إغلاق" onClick={() => setModalDismissed(true)}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-default" />
          <div ref={modalCardRef} className="anim-pop relative w-full max-w-sm bg-[#143d28] text-white border-4 border-[var(--green)] rounded-[2rem] shadow-2xl px-5 py-5 text-center max-h-[92dvh] overflow-y-auto">
            <span aria-hidden className={`anim-pulse-ring mx-auto grid place-items-center w-16 h-16 rounded-full text-white shadow-xl ${state === "enabled" ? "bg-[var(--green-deep)]" : "bg-[var(--brand-red)]"}`}>
              <FlatIcon name={state === "enabled" ? "check" : "bell"} className="w-9 h-9" />
            </span>
            {state === "enabled" ? (
              <>
                <h2 className="headline-tight mt-4 text-2xl font-black text-white">إشعارات موكا شغالة ✓</h2>
                <p className="mt-2 font-bold text-[#fff8ec] leading-relaxed" role="status">{message}</p>
                {lockScreenHelp}
                <button type="button" onClick={() => setModalDismissed(true)}
                  className="mt-5 w-full bg-[var(--green-deep)] text-white font-black text-xl py-4 rounded-full shadow-xl active:scale-95 transition">
                  تمام <En className="text-[10px] opacity-85">Got it</En>
                </button>
              </>
            ) : state === "ios" || state === "denied" || state === "unsupported" ? (
              <>
                <h2 className="headline-tight mt-4 text-2xl font-black text-white">
                  فعّل إشعارات الطلب <En className="text-[9px] opacity-70">Notifications</En>
                </h2>
                <p className="mt-1.5 font-bold text-[#fff8ec]">
                  عشان يوصلك تنبيه على شاشة الموبايل لما طلبك يجهز
                </p>
                <div className="mt-3">{state === "ios" ? iosGuidance : state === "denied" ? deniedGuidance : unsupportedGuidance}</div>
                <button type="button" onClick={() => setModalDismissed(true)}
                  className="mt-5 w-full bg-[var(--green-deep)] text-white font-black text-xl py-4 rounded-full shadow-xl active:scale-95 transition">
                  فهمت <En className="text-[10px] opacity-85">Got it</En>
                </button>
              </>
            ) : (
              <>
                <h2 className="headline-tight mt-3 text-2xl leading-snug font-black text-white">
                  فعّل إشعارات الطلب عشان يوصلك تنبيه على شاشة الموبايل لما طلبك يجهز
                </h2>
                <p className="mt-2 font-bold text-[#fff8ec] leading-relaxed">
                  طلبك <span className="price-pill text-sm">#{orderId}</span> وصل للكاشير.
                  دوس الزرار واختار <span dir="ltr" className="font-black">Allow</span> سماح،
                  وهيظهر إشعار على شاشة موبايلك أول ما يتحضّر ويجهز — حتى لو قفلت الصفحة أو الموبايل نفسه.
                </p>
                <div className="mt-4">{enableButton(true)}</div>
                {state === "error" && <p className="mt-3 font-bold text-[#ffb3c1]" role="alert">{message}</p>}
                <button type="button" onClick={() => setModalDismissed(true)}
                  className="mt-3 w-full bg-white/10 border-2 border-white/60 text-white font-black text-lg py-3.5 rounded-full active:scale-95 transition">
                  بعدين <En className="text-[10px] opacity-75">Later</En>
                </button>
                <p className="mt-3 text-sm font-bold text-[#fdeed3]">وما تنساش: ادفع عند الكاشير دلوقتي عشان يبدأ التحضير</p>
              </>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 bg-[#143d28] text-white border-2 border-[var(--green)] rounded-[1.6rem] px-5 py-4 text-center">
        <p className="font-black text-lg text-white flex items-center justify-center gap-2">
          <FlatIcon name="bell" className="w-6 h-6" />
          إشعارات على شاشة الموبايل <En className="text-[9px] opacity-75 whitespace-nowrap shrink-0">Lock-screen push</En>
        </p>
        {state === "enabled" ? (
          <>
            <p className="mt-2 font-bold text-white" role="status">
              <FlatIcon name="check" className="w-5 h-5 inline-block align-[-3px] text-[#8ff0ae]" /> {message}
            </p>
            {lockScreenHelp}
          </>
        ) : state === "ios" ? (
          <div className="mt-2">{iosGuidance}</div>
        ) : state === "denied" ? (
          <div className="mt-2">{deniedGuidance}</div>
        ) : state === "unsupported" ? (
          <div className="mt-2">{unsupportedGuidance}</div>
        ) : (
          <>
            <p className="mt-1.5 font-bold text-[#fff8ec]">
              فعّل إشعارات الطلب عشان يوصلك تنبيه على شاشة الموبايل لما طلبك يجهز — حتى لو قفلت الصفحة أو الموبايل نفسه.
            </p>
            {enableButton(false)}
            {state === "error" && <p className="mt-2.5 font-bold text-[#ffb3c1]" role="alert">{message}</p>}
          </>
        )}
      </div>
    </>
  );
}

function TrackingView({ tracking, justPlaced = false, onBack }: {
  tracking: { id: number; token: string }; justPlaced?: boolean; onBack: () => void;
}) {
  const q = useQuery({
    queryKey: ["orders", "mine", tracking.id],
    queryFn: () => api.getOrders({ tracking: [tracking], limit: 1 }),
    /* Live link to the cashier: poll every 2s, even with the tab in the
       background, so جاري التجهيز / جاهز للاستلام lands on the customer's
       phone the moment the cashier moves the order. */
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
  });
  const order = q.data?.orders[0];
  const prevStatus = useRef<Status | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [readyPopup, setReadyPopup] = useState(false);
  const [voiceOn, setVoiceOn] = useState(voiceFeedbackOn);
  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next); setVoiceFeedback(next);
    if (next && order) speakStatus(order, true);
  };

  useEffect(() => {
    if (!order) return;
    const changed = prevStatus.current !== null && prevStatus.current !== order.status;
    if (order.status === "ready" && (changed || prevStatus.current === null)) {
      /* clear ready notification: pop-up + confetti + sound + vibration +
         browser notification (when permission was granted) */
      setCelebrate(true); setReadyPopup(true); beep(3, 1318);
      notify("READY · طلبك جاهز للاستلام", `طلب #${order.id} · ترابيزة ${order.tableNo} — اتفضل استلمه من الكاونتر`);
      if (changed) speakStatus(order);
    } else if (changed && order.status === "preparing") {
      beep(1, 784); notify("PREPARING · جاري التجهيز", `طلب #${order.id} بيتحضّر دلوقتي`);
      speakStatus(order);
    } else if (changed && order.status === "new") {
      notify("RECEIVED · تم استلام الطلب", `طلب #${order.id} — يرجى الدفع عند الكاشير الآن (${order.total} جنيه)`);
      speakStatus(order);
    } else if (changed && (order.status === "picked" || order.status === "cancelled")) {
      speakStatus(order);
    }
    prevStatus.current = order.status;
  }, [order]);

  const steps: { key: Status; label: string; en: string; icon: string }[] = [
    { key: "new", label: "تم استلام الطلب", en: "Received", icon: "receipt" },
    { key: "preparing", label: "جاري التجهيز", en: "Preparing", icon: "cup" },
    { key: "ready", label: "جاهز للاستلام", en: "Ready", icon: "bell" },
    { key: "picked", label: "استلمته", en: "Picked up", icon: "heart" },
  ];
  const stepIdx = order ? steps.findIndex((s) => s.key === order.status) : 0;

  return (
    <main className="relative min-h-screen overflow-hidden">
      {celebrate && <Confetti />}
      {readyPopup && order && (
        <div className="fixed inset-0 z-50 grid place-items-center px-4" role="alertdialog" aria-label="طلبك جاهز للاستلام">
          <button type="button" aria-label="اقفل إشعار الجاهزية" className="absolute inset-0 bg-black/55 anim-fade" onClick={() => setReadyPopup(false)} />
          <div className="klane-panel anim-pop relative poster-green text-white shadow-2xl max-w-sm w-full p-7 text-center overflow-hidden">
            <div className="absolute inset-0 pattern-dots opacity-50" aria-hidden />
            <span aria-hidden dir="ltr" className="anim-drift font-script absolute -top-6 left-2 text-[6rem] leading-none text-[var(--wheat)]/40 select-none pointer-events-none">bistro</span>
            <div className="relative">
              <div className="flex justify-center"><LogoLockup small /></div>
              <div className="mt-4 anim-bounce-soft text-[var(--wheat)]" aria-hidden><FlatIcon name="check" className="w-20 h-20 mx-auto" /></div>
              <h2 className="text-3xl font-black mt-2 text-poster-shadow"><En className="block text-xs text-[var(--wheat)] mb-1">Your order is ready</En>طلبك جاهز للاستلام!</h2>
              <p className="font-black text-lg mt-2 bg-white text-[var(--brown)] rounded-full px-4 py-2 inline-flex flex-wrap items-center justify-center gap-2 shadow"> طلب <En className="text-[10px] opacity-70">Order</En> #{order.id} <span className="table-pill text-base">ترابيزة <En className="text-[10px] text-white/85">Table</En> {order.tableNo}</span>
              </p>
              <p className="font-bold text-white/95 mt-3">اتفضل على الكاونتر وقول رقم الطلب #{order.id} </p>
              <button type="button" onClick={() => setReadyPopup(false)}
                className="mt-5 w-full bg-[var(--wheat)] text-[var(--brown)] font-black text-lg py-4 rounded-full shadow-xl active:scale-95 transition"> تمام، جاي أستلم · <En className="text-[11px]">On my way</En>
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="max-w-xl mx-auto px-4 py-8">
        <button type="button" onClick={onBack} className="font-extrabold text-[var(--accent)] bg-[var(--surface)] border-2 border-[var(--wheat)]/60 px-5 py-2 rounded-full">
          ← ارجع للمنيو <En className="text-[9px] opacity-75">Back to menu</En>
        </button>
        {!order && <p className="py-20 text-center font-bold text-[var(--dim)] anim-bounce-soft">بنحمّل طلبك… </p>}
        {order && (
          <div className="anim-pop mt-6 bg-[var(--surface)] border-2 border-[var(--border)] rounded-[2.5rem] shadow-2xl shadow-green-900/10 p-6 relative overflow-hidden">
            <div className="poster-gradient absolute top-0 inset-x-0 h-14 overflow-hidden" aria-hidden>
              <div className="absolute inset-0 pattern-dots opacity-50" />
              <span dir="ltr" className="anim-drift font-script absolute -top-4 left-3 text-6xl leading-none text-white/80">bistro</span>
              <span dir="ltr" className="font-poster absolute top-3.5 right-5 text-xl text-white text-poster-shadow">moka</span>
            </div>
            <div className="h-10" aria-hidden />
            <div className="text-center">
              <div className="relative inline-block">
                {order.status === "preparing" && (
                  <span aria-hidden className="absolute -top-2 right-1/2 translate-x-1/2">
                    <span className="steam-wisp" style={{ right: -14, background: "rgba(14,159,78,.55)" }} />
                    <span className="steam-wisp" style={{ right: 2, animationDelay: "1s", background: "rgba(217,164,65,.7)" }} />
                    <span className="steam-wisp" style={{ right: 18, animationDelay: "2s", background: "rgba(14,159,78,.55)" }} />
                  </span>
                )}
                <div className={`w-28 h-28 mx-auto rounded-full bg-[var(--surface2)] border-2 border-[var(--border)] grid place-items-center ${order.status === "ready" ? "anim-bounce-soft text-[var(--green-deep)]" : order.status === "preparing" ? "anim-sway text-[var(--brand-red)]" : "anim-floaty text-[var(--green-deep)]"}`} aria-hidden>
                  <FlatIcon name={order.status === "ready" ? "check" : order.status === "preparing" ? "cup" : order.status === "picked" ? "heart" : "receipt"} className="w-14 h-14" />
                </div>
              </div>
              {order.status === "preparing" && (
                <div className="flex items-center justify-center gap-1.5 mt-3" aria-hidden>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className="eq-bar w-2 h-6 rounded-full bg-[var(--wheat)]" style={{ animationDelay: `${i * 0.12}s` }} />
                  ))}
                </div>
              )}
              <h1 className="text-3xl font-black mt-2">
                {order.status === "ready" ? "READY · طلبك جاهز يا بطل!" : STATUS_AR[order.status]}
              </h1>
              <p className="font-bold text-[var(--dim)] mt-2 flex flex-wrap items-center justify-center gap-2"> طلب <En className="text-[9px]">Order</En> #{order.id} <span className="table-pill text-sm">ترابيزة <En className="text-[9px] text-white/85">Table</En> {order.tableNo}</span>{order.customerName ? <span>· {order.customerName}</span> : null} · {timeAr(order.createdAt)}
              </p>
              {order.status === "ready" && (
                <p className="mt-3 bg-[var(--surface2)] text-[var(--accent)] font-black rounded-2xl px-4 py-3 anim-pulse-ring"> <En className="text-[10px]">Pick up at the counter</En> اتفضل على الكاونتر واستلم طلبك — قول رقم #{order.id} 
                </p>
              )}
              {/* Help-yourself: pay at the cashier right after confirming */}
              {(order.status === "new" || order.status === "preparing") && (
                <div role="alert" className="mt-4 poster-red text-white rounded-[1.6rem] px-5 py-4 shadow-xl shadow-red-300/50 anim-pulse-ring relative overflow-hidden">
                  <div className="absolute inset-0 pattern-dots opacity-40" aria-hidden />
                  <div className="relative">
                    <p className="text-2xl sm:text-3xl font-black leading-snug text-poster-shadow">يرجى الدفع عند الكاشير الآن</p>
                    <p className="mt-1.5 font-black text-base flex flex-wrap items-center justify-center gap-2">
                      <span className="bg-white text-[var(--brown)] rounded-full px-3.5 py-1 shadow">طلب #{order.id}</span>
                      <span className="bg-white text-[var(--brown)] rounded-full px-3.5 py-1 shadow">الإجمالي {order.total} جنيه</span>
                    </p>
                    <p className="mt-2 font-bold text-white/95">قول رقم الطلب #{order.id} عند الكاشير وادفع {order.total} جنيه عشان يبدأ تجهيز طلبك</p>
                    <En className="block text-[10px] text-white/85 mt-2">Please pay at the cashier now</En>
                  </div>
                </div>
              )}
              {order.status === "preparing" && (
                <p className="mt-3 bg-[var(--surface2)] border-2 border-[var(--wheat)] text-[var(--brown)] font-black rounded-full px-5 py-3 inline-block"> <En className="text-[11px]">Preparing</En> · جاري التجهيز… الباريستا شغال على طلبك دلوقتي
                </p>
              )}
              {/* Spoken status: replay «جاري التنفيذ» / تجهيز / جاهز any time,
                  and mute/unmute the voice system on this device */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button type="button"
                  onClick={() => { if (!voiceOn) { setVoiceOn(true); setVoiceFeedback(true); } speakStatus(order, true); }}
                  aria-label="اسمع حالة الطلب بصوت"
                  className="bg-[var(--green-deep)] text-white font-black px-5 py-2.5 rounded-full shadow-lg shadow-green-300/50 active:scale-95 transition inline-flex items-center gap-1.5">
                  <FlatIcon name="sound" className="w-5 h-5" /> اسمع حالة الطلب
                  <En className="text-[8px] opacity-85">Hear status</En>
                </button>
                <button type="button" onClick={toggleVoice} aria-pressed={voiceOn}
                  aria-label={voiceOn ? "اقفل الصوت" : "شغّل الصوت"}
                  className={`font-black px-4 py-2.5 rounded-full active:scale-95 transition ${voiceOn ? "bg-[var(--surface2)] text-[var(--green-deep)] border-2 border-[var(--green)]" : "bg-[var(--bg)] text-[var(--dim)] border-2 border-[var(--border)]"}`}>
                  {voiceOn ? "الصوت شغال" : "الصوت مقفول"}
                </button>
              </div>
            </div>

            {/* progress */}
            <div className="mt-8 flex items-start" dir="rtl">
              {steps.map((s, i) => (
                <div key={s.key} className="flex-1 flex flex-col items-center relative">
                  {i > 0 && (
                    <div className="absolute top-6 right-1/2 w-full h-1.5 rounded-full overflow-hidden bg-[var(--wheat)]/50" aria-hidden>
                      <div className={`h-full transition-all duration-1000 ${stepIdx === i - 1 ? "journey-dash" : "bg-[var(--green-bright)]"}`} style={{ width: stepIdx >= i ? "100%" : stepIdx === i - 1 ? "100%" : "0%" }} />
                    </div>
                  )}
                  <div className={`relative z-10 w-12 h-12 rounded-full grid place-items-center border-4 transition-all duration-500 ${stepIdx >= i ? "bg-[var(--green-deep)] border-[var(--green-bright)] scale-110 text-white" : "bg-[var(--surface2)] border-[var(--border)] text-[var(--dim)] opacity-70"}`}>
                    <FlatIcon name={s.icon} className="w-6 h-6" />
                  </div>
                  <div className={`mt-2 text-xs font-black text-center leading-tight ${stepIdx >= i ? "text-[var(--green-deep)]" : "text-[var(--dim)]"}`}>{s.label}<En className="block text-[8px] opacity-75 mt-0.5">{s.en}</En></div>
                </div>
              ))}
            </div>

            <div className="mt-8 bg-[var(--bg)] rounded-3xl p-4 space-y-2">
              {order.items.map((i, k) => (
                <div key={k}>
                  <div className="flex justify-between font-bold">
                    <span>{i.nameAr} <span className="text-[var(--accent)]">×{i.qty}</span></span>
                    <span className="price-pill text-sm">{i.price * i.qty} ج</span>
                  </div>
                  {i.note && (
                    <div className="mt-1 inline-block bg-[var(--surface2)] border border-[var(--wheat)] text-[var(--green-deep)] text-[13px] font-black rounded-full px-3 py-1">
                       {i.note}
                    </div>
                  )}
                </div>
              ))}
              {order.note && <p className="text-sm font-semibold text-[var(--dim)]"> {order.note}</p>}
              <div className="border-t-2 border-dashed border-[var(--border)] pt-2.5 flex justify-between font-black text-lg">
                <span>الإجمالي المستحق عند الكاشير <En className="text-[9px] text-[var(--dim)]">Total due</En></span><span className="price-pill text-lg">{order.total} جنيه</span>
              </div>
            </div>

            <PushEnable tracking={tracking} orderId={order.id} promptModal={justPlaced} />
            <p className="mt-4 text-center text-xs font-semibold text-[var(--dim)] flex items-center justify-center gap-1.5">
              <span aria-hidden className="anim-pulse-ring inline-block w-2.5 h-2.5 rounded-full bg-[var(--green-bright)]" />
              متصل لحظياً بالكاشير — الحالة بتتحدّث لوحدها هنا، والإشعارات بتوصلك على شاشة القفل لو فعّلتها
              <En className="text-[8px]">Live</En>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
    left: (i * 37) % 100, delay: (i % 12) * 0.18, dur: 2.6 + (i % 5) * 0.5,
    size: 7 + (i % 4) * 3,
    color: ["#d90429", "#12b76a", "#e2a63d", "#fff6e8", "#0e9f4e"][i % 5],
    round: i % 3 === 0,
  })), []);
  return (
    <div className="fixed inset-0 z-50 pointer-events-none overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece" style={{
          left: `${p.left}%`, width: p.size, height: p.round ? p.size : p.size * 0.45,
          background: p.color, borderRadius: p.round ? "50%" : 3,
          animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
        }} />
      ))}
    </div>
  );
}

/* ============================== CASHIER ============================== */
function CashierView({ onBack }: { onBack: () => void }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"board" | "menu" | "promos" | "tables">("board");
  const [soundOn, setSoundOn] = useState(true);
  /* Browsers block alert sound until the cashier taps once: the banner
     button primes the shared AudioContext with the real alarm. Any other
     tap on this screen primes it silently too. */
  const [soundPrimed, setSoundPrimed] = useState(false);
  const q = useQuery({
    queryKey: ["orders", "cashier"],
    queryFn: () => api.getOrders({ limit: 80 }),
    /* Live link from the customer's phone: poll every 2s, even when this
       tab sits in the background on the cashier computer, so a new order
       rings within a couple of seconds of the customer confirming. */
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
    retry: false,
  });
  const orders = q.data?.orders ?? [];
  const stats = q.data?.stats;
  const knownIds = useRef<Set<number> | null>(null);
  const [flashIds, setFlashIds] = useState<Set<number>>(new Set());
  /* Fresh orders waiting for the cashier's eyes: big toast + repeating
     alarm until «تمام، شفته» (or starting preparation) dismisses them. */
  const [alertOrders, setAlertOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!q.data) return;
    const ids = new Set(q.data.orders.map((o) => o.id));
    if (knownIds.current) {
      const fresh = q.data.orders.filter((o) => !knownIds.current?.has(o.id) && o.status === "new");
      if (fresh.length > 0) {
        if (soundOn) cashierAlarm();
        notify("طلب جديد في موكا", fresh.map((o) => `#${o.id} ترابيزة ${o.tableNo} · ${o.total} جنيه`).join(" · "));
        setAlertOrders((prev) => [...fresh, ...prev.filter((p) => !fresh.some((f) => f.id === p.id))]);
        setFlashIds((prev) => new Set([...prev, ...fresh.map((o) => o.id)]));
        setTimeout(() => setFlashIds(new Set()), 30000);
      }
    }
    knownIds.current = ids;
  }, [q.data, soundOn]);

  /* Keep ringing every 5s while an unacknowledged order toast is up. */
  useEffect(() => {
    if (alertOrders.length === 0 || !soundOn) return;
    const iv = setInterval(() => cashierAlarm(), 5000);
    return () => clearInterval(iv);
  }, [alertOrders.length, soundOn]);

  const enableSound = async () => {
    setSoundOn(true);
    if (await primeAlarmAudio(true)) setSoundPrimed(true);
  };

  const setStatus = useMutation({
    mutationFn: (v: { id: number; status: Status }) => api.updateOrderStatus(v),
    onSuccess: (_data, v) => {
      /* Moving the order acknowledges its alert toast */
      setAlertOrders((prev) => prev.filter((o) => o.id !== v.id));
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  const cols: { key: Status; title: string; en: string; icon: string; color: string }[] = [
    { key: "new", title: "طلبات جديدة", en: "New", icon: "bell", color: "var(--accent)" },
    { key: "preparing", title: "بتتحضّر", en: "Preparing", icon: "cup", color: "var(--gold)" },
    { key: "ready", title: "جاهزة للاستلام", en: "Ready", icon: "check", color: "var(--green-deep)" },
  ];
  const done = orders.filter((o) => o.status === "picked" || o.status === "cancelled").slice(0, 12);

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 pb-16"
      onClickCapture={(e) => {
        /* Skip the enable-sound buttons themselves: priming mid-click would
           swap the button for the on/off toggle under the same tap and the
           tap would land on the toggle, switching sound straight back off. */
        if ((e.target as HTMLElement).closest("[data-enable-sound]")) return;
        if (!soundPrimed) void primeAlarmAudio(false).then((ok) => { if (ok) setSoundPrimed(true); });
      }}>
      {/* New-order alert: centered on screen, stays (and keeps ringing) until seen */}
      {alertOrders.length > 0 && (
        <div role="alert" aria-live="assertive"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[rgba(30,18,10,.55)]">
          <div className="anim-pop w-full max-w-[34rem] max-h-[calc(100dvh-1.5rem)] overflow-x-hidden overflow-y-auto poster-red text-white rounded-[1.6rem] shadow-2xl shadow-red-900/40 border-4 border-[var(--wheat)] px-5 py-4 relative">
            <div className="absolute inset-0 pattern-dots opacity-40" aria-hidden />
            <div className="relative">
              <p className="flex items-center gap-2 text-2xl font-black text-poster-shadow">
                <span aria-hidden className="anim-wiggle inline-block text-[var(--wheat)]"><FlatIcon name="bell" className="w-9 h-9" /></span>
                طلب جديد وصل! <En className="text-[10px] text-white/90">New order</En>
              </p>
              <ul className="mt-2 space-y-1.5">
                {alertOrders.map((o) => (
                  <li key={o.id} className="bg-white text-[var(--brown)] rounded-2xl px-3.5 py-2 font-black flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>طلب #{o.id}</span>
                    <span className="table-pill text-sm">ترابيزة {o.tableNo}</span>
                    <span className="price-pill text-sm">{o.total} جنيه</span>
                    <span className="w-full text-sm font-bold text-[var(--dim)]">
                      {o.items.map((i) => `${i.nameAr} ×${i.qty}`).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                {alertOrders.length === 1 && alertOrders[0] && (
                  <button type="button"
                    onClick={() => { setStatus.mutate({ id: alertOrders[0]?.id ?? 0, status: "preparing" }); setAlertOrders([]); }}
                    className="flex-1 bg-[var(--green-deep)] text-white font-black text-lg py-3 rounded-full shadow-lg active:scale-95 transition">
                    ابدأ التحضير <En className="text-[9px] opacity-85">Start preparing</En>
                  </button>
                )}
                <button type="button" onClick={() => setAlertOrders([])} aria-label="تمام، شفت الطلب الجديد"
                  className="flex-1 bg-[var(--wheat)] text-[var(--brown)] font-black text-lg py-3 rounded-full shadow-lg active:scale-95 transition">
                  تمام، شفته <En className="text-[9px] opacity-75">Got it</En>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <header className="klane-panel poster-green relative overflow-hidden text-white px-5 py-6 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
        <div className="absolute inset-0 pattern-dots opacity-40" aria-hidden />
        <span aria-hidden dir="ltr" className="anim-drift font-script absolute -top-8 left-0 text-[8rem] leading-none text-white/15 select-none pointer-events-none">bistro</span>
        <div className="relative">
          <div className="flex items-baseline gap-2 flex-wrap">
            <LogoLockup small />
            <span className="font-black text-2xl text-poster-shadow">شاشة الكاشير <En className="text-[11px] text-[var(--wheat)]">Cashier</En></span>
          </div>
          <p className="text-sm font-bold text-white/90 mt-1.5"><En className="text-[10px]">Zahraa El Maadi · live orders</En> زهراء المعادي · الطلبات بتوصل هنا لحظياً مع تنبيه صوتي وملحوظات كل صنف</p>
        </div>
        <div className="relative flex gap-2 flex-wrap">
          {soundPrimed ? (
            <button type="button" aria-pressed={soundOn}
              onClick={() => { const next = !soundOn; setSoundOn(next); if (next) void primeAlarmAudio(true); }}
              className={`font-black px-4 py-2.5 rounded-full border-2 ${soundOn ? "bg-[var(--green-deep)] text-white border-white/60" : "bg-white text-[var(--text)] border-transparent"}`}>
              <FlatIcon name={soundOn ? "sound" : "bell"} className="w-5 h-5 inline-block align-[-4px]" /> {soundOn ? "الصوت شغال · SOUND ON" : "الصوت مقفول · SOUND OFF"}
            </button>
          ) : (
            <button type="button" data-enable-sound onClick={() => void enableSound()} aria-label="فعّل صوت التنبيه"
              className="anim-pulse-ring font-black text-base px-5 py-3 rounded-full bg-[var(--wheat)] text-[var(--brown)] border-2 border-white shadow-xl active:scale-95 transition">
              <FlatIcon name="bell" className="w-5 h-5 inline-block align-[-4px]" /> فعّل صوت التنبيه · <En className="text-[9px] opacity-75">Enable sound</En>
            </button>
          )}
          {"Notification" in window && Notification.permission === "default" && (
            <button type="button" onClick={() => Notification.requestPermission()}
              className="font-black px-4 py-2.5 rounded-full bg-white border-2 border-transparent text-[var(--accent)]"> فعّل إشعارات المتصفح
            </button>
          )}
          <button type="button" onClick={onBack}
            className="font-black px-4 py-2.5 rounded-full bg-[var(--green-deep)] text-white border-2 border-white/60">← واجهة العميل <En className="text-[9px] opacity-85">Customer view</En></button>
        </div>
      </header>

      {!soundPrimed && (
        <div role="alert" className="anim-pop mt-5 bg-[var(--wheat)] text-[var(--brown)] rounded-[1.4rem] px-5 py-4 shadow-lg flex flex-wrap items-center gap-3">
          <span aria-hidden className="anim-wiggle inline-block"><FlatIcon name="bell" className="w-9 h-9" /></span>
          <p className="flex-1 min-w-52 font-black leading-snug">
            دوس «فعّل صوت التنبيه» مرة واحدة بس، عشان كل طلب جديد من موبايل العميل يرن هنا بصوت عالي على طول
            <En className="block text-[9px] opacity-70 mt-0.5">Tap once so new orders ring loudly here</En>
          </p>
          <button type="button" data-enable-sound onClick={() => void enableSound()} aria-label="فعّل صوت التنبيه دلوقتي"
            className="bg-[var(--brand-red)] text-white font-black text-lg px-6 py-3 rounded-full shadow-lg active:scale-95 transition">
            فعّل صوت التنبيه
          </button>
        </div>
      )}

      <Reveal variant="rise"><div className="grid grid-cols-3 gap-3 mt-6">
        {[
          { label: "طلبات النهاردة", en: "Today's orders", value: stats?.todayOrders ?? 0, icon: "receipt", color: "var(--accent)", price: false },
          { label: "مبيعات النهاردة", en: "Today's sales", value: `${stats?.todayRevenue ?? 0} ج`, icon: "money", color: "var(--brand-red)", price: true },
          { label: "طلبات شغالة دلوقتي", en: "Active now", value: stats?.active ?? 0, icon: "bolt", color: "var(--gold)", price: false },
        ].map((s) => (
          <div key={s.label} className="anim-pop bg-[var(--surface)] border border-[var(--border)] rounded-[1.4rem] p-4 text-center shadow-sm">
            <div aria-hidden style={{ color: s.color }}><FlatIcon name={s.icon} className="w-8 h-8 mx-auto" /></div>
            <div className="mt-1">{s.price ? <span className="price-pill text-xl sm:text-2xl px-4 py-1">{s.value}</span> : <span className="text-2xl sm:text-3xl font-black" style={{ color: s.color }}>{s.value}</span>}</div>
            <div className="text-xs sm:text-sm font-bold text-[var(--dim)] leading-tight">{s.label}<En className="block text-[8px] opacity-75 mt-0.5">{s.en}</En></div>
          </div>
        ))}
      </div></Reveal>

      <nav className="flex gap-2 mt-6 flex-wrap" aria-label="أقسام الكاشير">
        {([["board", " لوحة الطلبات · ORDERS"], ["menu", " إدارة المنيو · MENU"], ["promos", " الإعلانات · PROMOS"], ["tables", " كروت الترابيزات · TABLES"]] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`font-extrabold px-5 py-2.5 rounded-full border-2 transition ${tab === k
              ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-lg shadow-red-300/50"
              : "bg-[var(--surface)] border-[var(--border)]"}`}>
            {label}
          </button>
        ))}
      </nav>

      {q.error && (
        <div role="alert" className="mt-6 bg-[var(--surface)] border-2 border-[var(--brand-red)]/50 rounded-[1.6rem] p-6 text-center anim-pop max-w-md mx-auto">
          <p className="font-black text-lg">مش عارفين نجيب الطلبات دلوقتي</p>
          <p className="font-bold text-[var(--dim)] mt-1">اتأكد من النت وحاول تاني — الطلبات الجديدة هتوصل هنا أول ما الاتصال يرجع.</p>
          <button type="button" onClick={() => void q.refetch()}
            className="mt-4 bg-[var(--accent)] text-white font-black px-7 py-3 rounded-full shadow-lg shadow-red-300/60 active:scale-95 transition">
            حاول تاني · <En className="text-[10px]">Retry</En>
          </button>
        </div>
      )}
      {tab === "board" && (
        <>
          <div className="grid md:grid-cols-3 gap-4 mt-5 items-start">
            {cols.map((col) => {
              const list = orders.filter((o) => o.status === col.key);
              return (
                <Reveal key={col.key} variant={REVEAL_VARIANTS[cols.indexOf(col) % REVEAL_VARIANTS.length]}>
                <section aria-label={col.title} className="bg-[var(--surface2)]/60 border border-[var(--border)] rounded-[1.6rem] p-3.5 min-h-40">
                  <h2 className="font-black text-lg flex items-center gap-2 px-1">
                    <span aria-hidden className="anim-floaty inline-block" style={{ color: col.color }}><FlatIcon name={col.icon} className="w-7 h-7" /></span> {col.title} <En className="text-[10px] opacity-70">{col.en}</En>
                    <span className="text-white text-sm px-2.5 py-0.5 rounded-full" style={{ background: col.color }}>{list.length}</span>
                  </h2>
                  <div className="mt-3 space-y-3">
                    {list.map((o) => (
                      <OrderCard key={o.id} order={o} flash={flashIds.has(o.id)}
                        busy={setStatus.isPending}
                        onStatus={(s) => setStatus.mutate({ id: o.id, status: s })} />
                    ))}
                    {list.length === 0 && <p className="text-center font-bold text-[var(--dim)] py-8"><span className="anim-sway inline-block text-[var(--wheat)]" aria-hidden><FlatIcon name="wheat" className="w-10 h-10 mx-auto" /></span><br />مفيش طلبات هنا… لسه </p>}
                  </div>
                </section>
                </Reveal>
              );
            })}
          </div>
          {done.length > 0 && (
            <section className="mt-8" aria-label="طلبات خلصت">
              <h2 className="font-black text-lg"> خلصت النهاردة <En className="text-[10px] text-[var(--dim)]">Done today</En></h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {done.map((o) => (
                  <span key={o.id} className={`font-bold text-sm px-3.5 py-2 rounded-full border ${o.status === "cancelled"
                    ? "bg-red-50 text-red-600 border-red-200 line-through" : "bg-[var(--surface)] border-[var(--border)]"}`}>
                    #{o.id} <span className="table-pill text-xs" style={{ padding: ".15rem .65rem" }}>ترابيزة <En className="text-[8px] text-white/85">Table</En> {o.tableNo}</span> · <span className="price-pill text-xs px-2.5 py-0.5">{o.total} ج</span> · {timeAr(o.createdAt)}
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {tab === "menu" && <Reveal variant="rise"><MenuAdmin /></Reveal>}
      {tab === "promos" && <Reveal variant="rise"><PromoAdmin /></Reveal>}
      {tab === "tables" && <Reveal variant="tilt"><TableCards /></Reveal>}
    </main>
  );
}

function OrderCard({ order, flash, busy, onStatus }: {
  order: Order; flash: boolean; busy: boolean; onStatus: (s: Status) => void;
}) {
  const next: Partial<Record<Status, { to: Status; label: string }>> = {
    new: { to: "preparing", label: "ابدأ التحضير · START" },
    preparing: { to: "ready", label: "جاهز! نادِ العميل · READY" },
    ready: { to: "picked", label: "العميل استلم · PICKED UP" },
  };
  const n = next[order.status];
  const wait = minsAgo(order.createdAt);
  return (
    <article className={`anim-pop bg-[var(--surface)] rounded-[1.3rem] border border-[var(--border)] p-4 shadow-md ${flash ? "anim-new-order" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="font-black text-lg flex items-center gap-2">#{order.id} <span className="table-pill text-base">ترابيزة <En className="text-[9px] text-white/85">Table</En> {order.tableNo}</span></div>
        <span className={`text-xs font-black px-2.5 py-1 rounded-full ${wait >= 10 && order.status !== "ready" ? "bg-red-100 text-red-700 anim-wiggle" : "bg-[var(--surface2)] text-[var(--dim)]"}`}>
          ⏱ {wait === 0 ? "دلوقتي" : `من ${wait} د`}
        </span>
      </div>
      {order.customerName && <div className="font-bold text-sm text-[var(--dim)]"> {order.customerName}</div>}
      <ul className="mt-2.5 space-y-1.5 font-bold">
        {order.items.map((i, k) => (
          <li key={k}>
            <div className="flex justify-between gap-2">
              <span>{i.nameAr} <span className="text-[var(--accent)]">×{i.qty}</span></span>
              <span className="price-pill text-sm">{i.price * i.qty} ج</span>
            </div>
            {i.note && (
              <div className="mt-1 bg-amber-100 border-2 border-amber-300 text-amber-900 font-black text-sm rounded-xl px-3 py-1.5 anim-pop"> ملحوظة العميل: {i.note}
              </div>
            )}
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-2 bg-amber-50 border border-amber-200 text-amber-800 font-bold text-sm rounded-xl px-3 py-2"> {order.note}</p>}
      <div className="mt-3 flex items-center justify-between border-t-2 border-dashed border-[var(--border)] pt-2.5">
        <span className="font-black">الإجمالي <En className="text-[9px] text-[var(--dim)]">Total</En></span>
        <span className="price-pill text-xl">{order.total} جنيه</span>
      </div>
      <div className="mt-3 flex gap-2">
        {n && (
          <button type="button" disabled={busy} onClick={() => onStatus(n.to)}
            className={`flex-1 text-white font-black py-3 rounded-full shadow-lg disabled:opacity-50 ${order.status === "preparing" ? "bg-[var(--green-deep)] shadow-green-300/60 anim-pulse-ring" : "bg-[var(--accent)] shadow-red-300/60"}`}>
            {n.label}
          </button>
        )}
        {order.status !== "ready" && (
          <button type="button" disabled={busy} onClick={() => onStatus("cancelled")} aria-label={`إلغاء طلب ${order.id}`}
            className="font-extrabold px-4 py-3 rounded-full border-2 border-red-200 text-red-600 bg-red-50 disabled:opacity-50"> إلغاء <En className="text-[8px] opacity-75">Cancel</En>
          </button>
        )}
      </div>
    </article>
  );
}

/* ===== Promo admin: owner adds/replaces Instagram ad cards with the real
   designs/videos he sends (upload image/video or direct media URL). ===== */
function PromoAdmin() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["promos", "admin"],
    queryFn: () => api.getPromos({ includeInactive: true }),
    retry: false,
  });
  const promos = q.data?.promos ?? [];
  const [editing, setEditing] = useState<Promo | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const invalidate = () => qc.invalidateQueries({ queryKey: ["promos"] });
  const del = useMutation({
    mutationFn: (id: number) => api.deletePromo({ id }),
    onSuccess: () => { setConfirmDelete(null); setMsg("اتحذف الإعلان"); invalidate(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحذف"),
  });
  const toggle = useMutation({
    mutationFn: (p: Promo) => api.savePromo({
      id: p.id, titleAr: p.titleAr, titleEn: p.titleEn, subtitleAr: p.subtitleAr, badgeEn: p.badgeEn,
      mediaType: p.mediaType, mediaUrl: p.mediaType === "asset" ? p.mediaSrc : "",
      linkUrl: p.linkUrl, category: p.category,
      bg: (["red", "green", "brown", "wheat", "mint"].includes(p.bg) ? p.bg : "red") as "red" | "green" | "brown" | "wheat" | "mint",
      icon: p.icon, sort: p.sort, active: !p.active,
    }),
    onSuccess: invalidate,
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر التعديل"),
  });
  return (
    <section className="mt-5" aria-label="إدارة إعلانات إنستجرام">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-black text-xl">إعلانات إنستجرام <En className="text-[10px] text-[var(--dim)]">Instagram promos</En></h2>
        <span className="font-bold text-[var(--dim)] text-sm">{promos.length} إعلان في السلايد — ضيف فيديوهات وتصميمات إنستجرام جديدة أو استبدل أي كارت</span>
        <button type="button" onClick={() => { setEditing(null); setFormKey((k) => k + 1); setMsg(""); }}
          className="ms-auto bg-[var(--green-deep)] text-white font-black px-5 py-2.5 rounded-full shadow active:scale-95 transition">
          + إعلان جديد <En className="text-[8px] opacity-85">New promo</En>
        </button>
      </div>
      {msg && <p className="mt-3 font-black text-[var(--green-deep)] anim-pop" role="status">{msg}</p>}
      {q.isPending && <p className="py-10 text-center font-bold text-[var(--dim)] anim-bounce-soft">بنحمّل الإعلانات…</p>}
      {q.error && <p className="py-10 text-center font-bold text-[var(--alert)]">مش عارفين نجيب الإعلانات دلوقتي — اتأكد من النت وحاول تاني</p>}
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {promos.map((p) => {
          const src = PROMO_ASSETS[p.mediaSrc] ?? p.mediaSrc;
          return (
            <article key={p.id} className={`rounded-[1.4rem] bg-[var(--surface)] border-2 p-3 shadow-sm ${p.active ? "border-[var(--border)]" : "border-dashed border-[var(--border)] opacity-60"}`}>
              <div className="relative h-36 rounded-2xl overflow-hidden">
                {p.mediaType === "video" && src
                  ? <video src={src} className="absolute inset-0 w-full h-full object-cover" muted loop playsInline preload="metadata" />
                  : src
                    ? <img src={src} alt={p.titleAr} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    : <span className={`absolute inset-0 ${PROMO_BG[p.bg] ?? PROMO_BG.red} grid place-items-center`}><FlatIcon name={p.icon} className="w-16 h-16" /></span>}
                <span dir="ltr" className="absolute top-2 left-2 bg-[var(--wheat)] text-[var(--brown)] en-tag text-[9px] px-2.5 py-1 rounded-full">
                  {p.mediaType === "video" ? "VIDEO" : p.mediaType === "asset" ? "DESIGN" : p.mediaType.toUpperCase()}
                </span>
              </div>
              <div className="mt-2.5 font-black leading-snug">{p.titleAr}</div>
              <div dir="ltr" className="text-xs font-bold text-[var(--dim)] text-left">{p.titleEn} · #{p.sort + 1}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setEditing(p); setFormKey((k) => k + 1); setMsg(""); }}
                  className="flex-1 bg-[var(--brand-red)] text-white font-black text-sm px-3 py-2.5 rounded-full active:scale-95 transition">
                  استبدل / عدّل <En className="text-[8px] opacity-85">Replace</En>
                </button>
                <button type="button" onClick={() => toggle.mutate(p)} aria-pressed={p.active}
                  className="font-black text-sm px-3 py-2.5 rounded-full border-2 border-[var(--border)] active:scale-95 transition">
                  {p.active ? "ظاهر ✓" : "مخفي"}
                </button>
                {confirmDelete === p.id ? (
                  <button type="button" onClick={() => del.mutate(p.id)}
                    className="font-black text-sm px-3 py-2.5 rounded-full bg-red-600 text-white active:scale-95 transition">أكيد احذف؟</button>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(p.id)} aria-label={`حذف إعلان ${p.titleAr}`}
                    className="font-black text-sm px-3 py-2.5 rounded-full border-2 border-red-200 text-red-600 bg-red-50 active:scale-95 transition">حذف</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <PromoForm key={formKey} initial={editing}
        nextSort={promos.length}
        onDone={(m) => { setMsg(m); setEditing(null); setFormKey((k) => k + 1); invalidate(); }} />
    </section>
  );
}

function PromoForm({ initial, nextSort, onDone }: {
  initial: Promo | null; nextSort: number; onDone: (msg: string) => void;
}) {
  const [titleAr, setTitleAr] = useState(initial?.titleAr ?? "");
  const [titleEn, setTitleEn] = useState(initial?.titleEn ?? "");
  const [subtitleAr, setSubtitleAr] = useState(initial?.subtitleAr ?? "");
  const [badgeEn, setBadgeEn] = useState(initial?.badgeEn ?? "NEW");
  const [category, setCategory] = useState(initial?.category ?? "الكل");
  const [bg, setBg] = useState(initial?.bg ?? "red");
  const [icon] = useState(initial?.icon ?? "sparkle");
  const [linkUrl, setLinkUrl] = useState(initial?.linkUrl ?? IG_URL);
  const [mediaUrl, setMediaUrl] = useState(
    initial && (initial.mediaType === "image" || initial.mediaType === "video") && /^https?:/i.test(initial.mediaSrc)
      ? initial.mediaSrc : "");
  const [sort, setSort] = useState(String((initial?.sort ?? nextSort) + 1));
  const [active, setActive] = useState(initial?.active ?? true);
  const [media, setMedia] = useState<{ dataBase64: string; mimeType: string } | null>(null);
  const [preview, setPreview] = useState<{ url: string; video: boolean } | null>(null);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => {
      const urlType = /\.(mp4|webm|mov)(\?|$)/i.test(mediaUrl.trim()) ? "video" as const : "image" as const;
      return api.savePromo({
        id: initial?.id, titleAr: titleAr.trim(), titleEn: titleEn.trim(),
        subtitleAr: subtitleAr.trim(), badgeEn: badgeEn.trim(),
        mediaType: media ? (media.mimeType.startsWith("video/") ? "video" : "image")
          : mediaUrl.trim() ? urlType : (initial?.mediaType ?? "flat"),
        mediaUrl: media ? "" : mediaUrl.trim() || (initial?.mediaType === "asset" ? initial.mediaSrc : ""),
        linkUrl: linkUrl.trim(), category,
        bg: bg as "red" | "green" | "brown" | "wheat" | "mint", icon,
        sort: Math.max(0, (Number(sort) || 1) - 1), active,
        media,
      });
    },
    onSuccess: () => onDone(initial ? "اتحفظ الإعلان وبقى في السلايد ✓" : "اتضاف الإعلان للسلايد ✓"),
    onError: (e) => setError(e instanceof Error ? e.message : "حصلت مشكلة في الحفظ، حاول تاني"),
  });
  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { setError("اختار صورة أو فيديو بس"); return; }
    if (file.size > 25 * 1024 * 1024) { setError("الملف أكبر من 25 ميجا — صغّر الفيديو وحاول تاني"); return; }
    setError("");
    setPreview({ url: URL.createObjectURL(file), video: file.type.startsWith("video/") });
    setMedia(await fileToBase64(file));
  };
  const inputCls = "w-full bg-[var(--surface)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-2xl px-4 py-2.5 outline-none font-semibold";
  const labelCls = "block text-sm font-black mb-1.5";
  return (
    <form className="mt-6 bg-[var(--surface)] border-2 border-[var(--border)] rounded-[1.6rem] p-4 sm:p-6 shadow-sm"
      onSubmit={(e) => { e.preventDefault(); if (!titleAr.trim()) { setError("اكتب عنوان الإعلان بالعربي"); return; } setError(""); save.mutate(); }}>
      <h3 className="font-black text-xl">{initial ? `استبدال / تعديل: ${initial.titleAr}` : "إعلان جديد في السلايد"}
        <En className="block text-[10px] text-[var(--dim)] mt-1">{initial ? "Replace promo" : "New promo"}</En></h3>
      {initial?.mediaType === "asset" && (
        <p className="mt-2 font-bold text-sm bg-amber-100 border-2 border-amber-300 text-amber-900 rounded-2xl px-4 py-2.5">
          ده تصميم من تصميمات موكا الحالية — ارفع تصميم أو فيديو جديد وهيستبدله على طول.
        </p>
      )}
      <div className="mt-4 grid sm:grid-cols-[11rem_1fr] gap-4">
        <label className="block cursor-pointer">
          <span className={labelCls}>الصورة / الفيديو <En className="text-[8px] text-[var(--dim)]">Upload</En></span>
          <span className="relative block aspect-[4/5] rounded-[1.3rem] overflow-hidden border-[3px] border-dashed border-[var(--green)] bg-[var(--surface2)]">
            {preview
              ? preview.video
                ? <video src={preview.url} className="absolute inset-0 w-full h-full object-cover" autoPlay muted loop playsInline />
                : <img src={preview.url} alt="معاينة الإعلان" className="absolute inset-0 w-full h-full object-cover" />
              : <span className="absolute inset-0 grid place-items-center text-center px-3 font-black text-[var(--green-deep)]">
                  <span><FlatIcon name="play" className="w-12 h-12 mx-auto" /> دوس وارفع<br />تصميم أو فيديو<br /><En className="text-[8px] opacity-75">Image or video · max 25MB</En></span>
                </span>}
          </span>
          <input type="file" accept="image/*,video/*" aria-label="ارفع صورة أو فيديو الإعلان" className="hidden"
            onChange={(e) => void pickFile(e.target.files?.[0])} />
        </label>
        <div className="grid sm:grid-cols-2 gap-3.5">
          <div><label className={labelCls} htmlFor="promo-title-ar">العنوان بالعربي *</label>
            <input id="promo-title-ar" {...FIELDS.savePromo.titleAr} value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="مثال: التريس ليشيس وصل!" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="promo-title-en">العنوان بالإنجليزي <En className="text-[8px] text-[var(--dim)]">Title EN</En></label>
            <input id="promo-title-en" dir="ltr" {...FIELDS.savePromo.titleEn} value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Tres Leches" className={inputCls} /></div>
          <div className="sm:col-span-2"><label className={labelCls} htmlFor="promo-sub">وصف صغير</label>
            <input id="promo-sub" {...FIELDS.savePromo.subtitleAr} value={subtitleAr} onChange={(e) => setSubtitleAr(e.target.value)} placeholder="جرّبه سخن أو فرابيه…" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="promo-badge">شارة <En className="text-[8px] text-[var(--dim)]">Badge</En></label>
            <input id="promo-badge" dir="ltr" {...FIELDS.savePromo.badgeEn} value={badgeEn} onChange={(e) => setBadgeEn(e.target.value)} placeholder="NEW / REELS" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="promo-cat">زر «اطلب دلوقتي» يودي لقسم</label>
            <select id="promo-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {["الكل", ...Object.keys(CAT_EN)].map((c) => <option key={c} value={c}>{c}{CAT_EN[c] ? ` · ${CAT_EN[c]}` : ""}</option>)}
            </select></div>
          <div><label className={labelCls} htmlFor="promo-media-url">أو رابط مباشر للصورة/الفيديو <En className="text-[8px] text-[var(--dim)]">Direct media URL</En></label>
            <input id="promo-media-url" dir="ltr" {...FIELDS.savePromo.mediaUrl} value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="https://…/video.mp4" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="promo-link">لينك الإنستجرام (الدوس على الإعلان)</label>
            <input id="promo-link" dir="ltr" {...FIELDS.savePromo.linkUrl} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://www.instagram.com/…" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="promo-bg">لون الكارت</label>
            <select id="promo-bg" value={bg} onChange={(e) => setBg(e.target.value)} className={inputCls}>
              <option value="red">أحمر · Red</option><option value="green">أخضر · Green</option>
              <option value="brown">بني · Brown</option><option value="wheat">دهبي · Gold</option>
              <option value="mint">نعناعي · Mint</option>
            </select></div>
          <div className="flex gap-3">
            <div className="flex-1"><label className={labelCls} htmlFor="promo-sort">ترتيبه في السلايد</label>
              <input id="promo-sort" type="number" min={1} max={1000} value={sort} onChange={(e) => setSort(e.target.value)} className={inputCls} /></div>
            <label className="flex items-end gap-2 pb-2.5 font-black cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-5 h-5 accent-[#0e9f4e]" />
              ظاهر
            </label>
          </div>
        </div>
      </div>
      {error && <p className="mt-3 font-black text-[var(--alert)]" role="alert">{error}</p>}
      <button type="submit" disabled={save.isPending}
        className="mt-5 w-full sm:w-auto bg-[var(--brand-red)] text-white font-black text-lg px-10 py-3.5 rounded-full shadow-lg disabled:opacity-50 active:scale-95 transition">
        {save.isPending ? "بيتحفظ…" : initial ? "احفظ الاستبدال ✓" : "ضيفه للسلايد ✓"} <En className="text-[9px] opacity-85">Save promo</En>
      </button>
    </form>
  );
}

function MenuAdmin() {
  const qc = useQueryClient();
  const menuQ = useQuery({ queryKey: ["menu"], queryFn: () => api.getMenu({}) });
  const items = menuQ.data?.items ?? [];
  const [filter, setFilter] = useState("");
  const [newName, setNewName] = useState(""); const [newCat, setNewCat] = useState("قهوة ساخنة");
  const [newPrice, setNewPrice] = useState(""); const [msg, setMsg] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState(""); const [editCat, setEditCat] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const update = useMutation({
    mutationFn: (v: { id: number; nameAr?: string; category?: string; price?: number; available?: boolean }) =>
      api.updateMenuItem(v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["menu"] }); setEditingId(null); setMsg("اتحفظ التعديل ✓"); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.deleteMenuItem({ id }),
    onSuccess: () => { setConfirmDeleteId(null); setMsg("اتحذف الصنف من المنيو"); qc.invalidateQueries({ queryKey: ["menu"] }); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحذف"),
  });
  const add = useMutation({
    mutationFn: () => api.addMenuItem({ nameAr: newName.trim(), nameEn: "", category: newCat, price: Number(newPrice) }),
    onSuccess: () => { setNewName(""); setNewPrice(""); setMsg("اتضاف للمنيو "); qc.invalidateQueries({ queryKey: ["menu"] }); },
    onError: () => setMsg("اتأكد من الاسم والسعر"),
  });
  const shown = items.filter((i) => filter === "" || i.nameAr.includes(filter) || i.category.includes(filter));
  return (
    <section className="mt-5" aria-label="إدارة المنيو">
      <div className="flex flex-wrap gap-3 items-center">
        <input aria-label="ابحث في إدارة المنيو" value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder="Search… ابحث عن صنف أو قسم" className="bg-[var(--surface)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-full px-5 py-2.5 outline-none font-semibold w-full sm:w-72" />
        <span className="font-bold text-[var(--dim)] text-sm">{items.length} صنف <En className="text-[9px]">Items</En> · عدّل الاسم/القسم/السعر، اخفي الصنف اللي خلص، أو احذفه نهائياً</span>
      </div>
      <form className="mt-4 bg-[var(--surface)] border border-[var(--border)] rounded-[1.4rem] p-4 flex flex-wrap gap-3 items-end" onSubmit={(e) => { e.preventDefault(); if (!newName.trim() || !newPrice) { setMsg("اكتب اسم الصنف وسعره"); return; } setMsg(""); add.mutate(); }}>
        <label className="flex-1 min-w-40"><span className="text-sm font-extrabold">صنف جديد <En className="text-[9px] text-[var(--dim)]">New item</En></span>
          <input aria-label="اسم الصنف الجديد" value={newName} onChange={(e) => setNewName(e.target.value)} {...FIELDS.addMenuItem.nameAr}
            placeholder="مثال: لاتيه كراميل" className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] rounded-2xl px-4 py-2.5 outline-none font-semibold" /></label>
        <label><span className="text-sm font-extrabold">القسم <En className="text-[9px] text-[var(--dim)]">Category</En></span>
          <select aria-label="قسم الصنف الجديد" value={newCat} onChange={(e) => setNewCat(e.target.value)}
            className="mt-1 block bg-[var(--bg)] border-2 border-[var(--border)] rounded-2xl px-4 py-2.5 font-bold">
            {Object.keys(CAT_META).map((c) => <option key={c} value={c}>{c}</option>)}
          </select></label>
        <label className="w-28"><span className="text-sm font-extrabold">السعر <En className="text-[9px] text-[var(--dim)]">Price EGP</En></span>
          <input aria-label="سعر الصنف الجديد" {...FIELDS.addMenuItem.price} value={newPrice} onChange={(e) => setNewPrice(e.target.value)}
            className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] rounded-2xl px-4 py-2.5 outline-none font-bold" /></label>
        <button type="submit" disabled={add.isPending} className="bg-[var(--green-deep)] text-white font-black px-6 py-3 rounded-full disabled:opacity-50">ضيف للمنيو + <En className="text-[9px] opacity-85">Add</En></button>
        {msg && <span role="status" className="font-bold text-[var(--accent)]">{msg}</span>}
      </form>
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {shown.map((item) => (
          <div key={item.id} className={`bg-[var(--surface)] border border-[var(--border)] rounded-2xl px-4 py-3 ${item.available ? "" : "opacity-60"}`}>
            <div className="flex items-center gap-3">
              <span className="shrink-0 text-[var(--accent)]" aria-hidden><FlatIcon name={CAT_META[item.category]?.icon ?? "cup"} className="w-8 h-8" /></span>
              <div className="flex-1 min-w-0">
                <div className="font-extrabold truncate">{item.nameAr} <En className="text-[9px] text-[var(--dim)]">{item.nameEn}</En></div>
                <div className="text-xs font-bold text-[var(--dim)]">{item.category} · <En className="text-[8px]">{CAT_EN[item.category] ?? ""}</En>{item.available ? "" : " · مخفي عن العميل"}</div>
              </div>
              <label className="price-pill text-base">
                <input aria-label={`سعر ${item.nameAr}`} {...FIELDS.updateMenuItem.price} defaultValue={item.price}
                  key={`${item.id}-${item.price}`}
                  onBlur={(e) => { const v = Number(e.target.value); if (v !== item.price && v >= 0) update.mutate({ id: item.id, price: v }); }}
                  className="w-14 bg-transparent border-none px-0 py-0.5 text-center font-black outline-none focus:underline" /> ج
              </label>
              <button type="button" aria-label={`${item.available ? "اخفي" : "اظهر"} ${item.nameAr}`} aria-pressed={item.available}
                title={item.available ? "ظاهر للعميل — دوس للإخفاء" : "مخفي — دوس للإظهار"}
                onClick={() => update.mutate({ id: item.id, available: !item.available })}
                className={`shrink-0 w-14 h-8 rounded-full relative transition ${item.available ? "bg-[var(--green-deep)]" : "bg-gray-300"}`}>
                <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-all ${item.available ? "right-1" : "right-7"}`} />
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" aria-label={`عدّل ${item.nameAr}`}
                onClick={() => { setEditingId(editingId === item.id ? null : item.id); setEditName(item.nameAr); setEditCat(item.category); setEditPrice(String(item.price)); setConfirmDeleteId(null); }}
                className="font-black text-sm px-4 py-2 rounded-full bg-[var(--surface2)] border-2 border-[var(--border)] active:scale-95 transition">
                عدّل <En className="text-[8px] opacity-75">Edit</En>
              </button>
              {confirmDeleteId === item.id ? (
                <button type="button" disabled={del.isPending} onClick={() => del.mutate(item.id)}
                  className="font-black text-sm px-4 py-2 rounded-full bg-red-600 text-white active:scale-95 transition disabled:opacity-50">
                  أكيد احذف «{item.nameAr}» نهائياً؟
                </button>
              ) : (
                <button type="button" aria-label={`حذف ${item.nameAr}`} onClick={() => { setConfirmDeleteId(item.id); setEditingId(null); }}
                  className="font-black text-sm px-4 py-2 rounded-full border-2 border-red-200 text-red-600 bg-red-50 active:scale-95 transition">
                  حذف <En className="text-[8px] opacity-75">Delete</En>
                </button>
              )}
            </div>
            {editingId === item.id && (
              <form className="mt-3 grid grid-cols-2 gap-2.5" onSubmit={(e) => {
                e.preventDefault();
                if (!editName.trim()) { setMsg("اكتب اسم الصنف"); return; }
                const p = Number(editPrice);
                if (!Number.isFinite(p) || p < 0) { setMsg("اكتب سعر صحيح"); return; }
                setMsg(""); update.mutate({ id: item.id, nameAr: editName.trim(), category: editCat, price: p });
              }}>
                <label className="col-span-2"><span className="text-xs font-extrabold">اسم الصنف</span>
                  <input aria-label={`اسم ${item.nameAr} الجديد`} {...FIELDS.updateMenuItem.nameAr} value={editName} onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-2xl px-3.5 py-2 outline-none font-semibold" /></label>
                <label><span className="text-xs font-extrabold">القسم</span>
                  <select aria-label={`قسم ${item.nameAr}`} value={editCat} onChange={(e) => setEditCat(e.target.value)}
                    className="mt-1 block w-full bg-[var(--bg)] border-2 border-[var(--border)] rounded-2xl px-3 py-2 font-bold">
                    {Object.keys(CAT_META).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select></label>
                <label><span className="text-xs font-extrabold">السعر (جنيه)</span>
                  <input aria-label={`سعر ${item.nameAr} الجديد`} {...FIELDS.updateMenuItem.price} value={editPrice} onChange={(e) => setEditPrice(e.target.value)}
                    className="mt-1 w-full bg-[var(--bg)] border-2 border-[var(--border)] focus:border-[var(--green)] rounded-2xl px-3.5 py-2 outline-none font-bold" /></label>
                <div className="col-span-2 flex gap-2">
                  <button type="submit" disabled={update.isPending} className="flex-1 bg-[var(--green-deep)] text-white font-black px-4 py-2.5 rounded-full disabled:opacity-50">احفظ التعديل ✓</button>
                  <button type="button" onClick={() => setEditingId(null)} className="font-black px-4 py-2.5 rounded-full border-2 border-[var(--border)]">إلغاء</button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function TableCards() {
  return (
    <section className="mt-5" aria-label="كروت الترابيزات">
      <p className="font-bold text-[var(--dim)] max-w-2xl"> اطبع كارت لكل ترابيزة وحط عليه QR رابط التطبيق (من زر المشاركة) — العميل يمسحه فيفتح المنيو ويختار رقم ترابيزته، أو ضيف <code dir="ltr" className="table-pill text-sm" style={{ padding: ".1rem .7rem" }}>?table=5</code> في آخر الرابط عشان الرقم يتظبط لوحده.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-5">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n, idx) => (
          <div key={n} className={`anim-pop relative overflow-hidden rounded-[1.6rem] text-white p-5 text-center shadow-xl ${POSTERS[idx % 2]}`}
            style={{ animationDelay: `${idx * 0.05}s` }}>
            <div className="absolute inset-0 pattern-dots opacity-40" aria-hidden />
            <span aria-hidden dir="ltr" className="anim-drift font-script absolute -top-5 left-0 text-[5.5rem] leading-none text-white/20 select-none pointer-events-none">bistro</span>
            <div className="relative flex justify-center"><LogoLockup small /></div>
            <div className="relative my-3 flex justify-center"><span className="table-pill flex-col gap-0" style={{ padding: ".55rem 1.6rem .8rem" }}><span className="text-sm font-black leading-tight">ترابيزة <En className="text-[9px] text-white/85">Table</En></span><span className="text-6xl font-black leading-none">{n}</span></span></div>
            <div className="relative font-black text-sm"><En className="text-[10px]">Scan &amp; order</En><br />امسح الـQR واطلب وانت قاعد</div>
            <div className="relative text-xs font-bold text-white/90 mt-1">هننبّهك أول ما طلبك يجهز <En className="text-[8px]">We will notify you</En></div>
            <div className="relative mt-3 bg-white text-[var(--brown)] border-2 border-dashed border-[var(--brand-red)] rounded-2xl py-4 grid place-items-center" aria-label="مكان كود QR"><FlatIcon name="qr" className="w-12 h-12" /></div>
          </div>
        ))}
      </div>
    </section>
  );
}

