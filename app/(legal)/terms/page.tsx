import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = { title: `Terms of service · ${APP_NAME}` };

const UPDATED = "15 December 2026";

export default function TermsPage() {
  return (
    <>
      <h1>Terms of service</h1>
      <p>Last updated: {UPDATED}</p>

      <p>
        Welcome to {APP_NAME}. By signing in and using the app, you agree to these terms. They&apos;re written to be read, so please do. How we handle your data is covered in our <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>What {APP_NAME} is</h2>
      <p>{APP_NAME} is a free, personal life-planning app: a wheel of life, a letter to your future self, a vision board, daily rituals and reflections, and downloads of your plan. It&apos;s for your own personal, non-commercial use.</p>

      <h2>Your account</h2>
      <ul>
        <li>You sign in with your Google account and are responsible for keeping it secure.</li>
        <li>You must be at least 13 to use {APP_NAME}. If you&apos;re under 18, please use it only with a parent or guardian&apos;s permission.</li>
        <li>One account per person, and please give a name that isn&apos;t pretending to be someone else.</li>
      </ul>

      <h2>Your content is yours</h2>
      <p>
        Everything you write and upload stays yours. You give us only the permission we need to store it, back it up and show it to you — including turning it into the PDF, vision board and card you ask for. That permission ends when you delete it or your account.
      </p>
      <p>Only upload pictures and words you have the right to use, and nothing illegal, hateful, sexually explicit or that infringes anyone else&apos;s rights.</p>

      <h2>Please don&apos;t</h2>
      <ul>
        <li>try to access other people&apos;s accounts or data, or get around our security;</li>
        <li>overload, scrape, or automate requests to the service, or use it to store files unrelated to your plan;</li>
        <li>use {APP_NAME} for anything unlawful.</li>
      </ul>
      <p>If you do, we may limit or close your account.</p>

      <h2>Not professional advice</h2>
      <p>
        {APP_NAME} helps you reflect and plan. It isn&apos;t medical, mental-health, financial or any other professional advice, and it isn&apos;t a crisis service. If you&apos;re struggling, please reach out to someone you trust or a local helpline. In India, you can call Tele-MANAS on 14416, free and available 24/7.
      </p>

      <h2>The service</h2>
      <ul>
        <li>
          {APP_NAME} is provided &ldquo;as is&rdquo;. We work hard to keep it running and your data safe, but we can&apos;t promise it will always be available or free of bugs. Please download a copy of your plan now and then (Settings → Data &amp; account → Export).
        </li>
        <li>We may change, add or remove features. {APP_NAME} is free today; if we ever introduce paid features, we&apos;ll tell you first, and you&apos;ll never be charged without agreeing to it.</li>
        <li>If we ever shut {APP_NAME} down, we&apos;ll give at least 30 days&apos; notice so you can download your data.</li>
      </ul>

      <h2>Ending things</h2>
      <p>You can stop using {APP_NAME} and delete your account at any time from Settings → Data &amp; account. That permanently deletes your data, as described in the privacy policy.</p>

      <h2>Liability</h2>
      <p>To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for loss of data, arising from your use of {APP_NAME}. Nothing in these terms limits rights you have under law that can&apos;t be limited.</p>

      <h2>Changes to these terms</h2>
      <p>We may update these terms. We&apos;ll change the date at the top, and tell you in the app about significant changes. Continuing to use {APP_NAME} after that means you accept the new terms.</p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India.</p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}
