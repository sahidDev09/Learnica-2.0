"use client";
import "./globals.css";
import Footer from "@/components/shared/Footer";
import Navbar from "@/components/shared/Navbar";
import { ClerkProvider } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import TanstackProvider from "./TanstackProvider";
import { ReactLenis } from "@/lib/lenis";
import OnboardingGuard from "@/components/OnboardingGuard";
// import FloatingChat from "@/components/FloatingChat";

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const hideNavFoot =
    pathname === "/error" ||
    pathname === "/onboarding" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin");

  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Learnica</title>
      </head>
      <body className='overflow-x-hidden relative'>
        <div className="grid-background"></div>
        <ClerkProvider>
          <OnboardingGuard />
          <TanstackProvider>
            <ReactLenis root>
              {!hideNavFoot && (
                <Suspense fallback={<div>...</div>}>
                  <Navbar />
                </Suspense>
              )}
              {children}
              {/* <FloatingChat /> */}
              {!hideNavFoot && <Footer />}
            </ReactLenis>
          </TanstackProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
