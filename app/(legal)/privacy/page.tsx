import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = { title: `Privacy policy · ${APP_NAME}` };

const UPDATED = "15 December 2026";

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy policy</h1>
      <p>Last updated: {UPDATED}</p>

      <p>
        {APP_NAME} is a personal life-planning app. What you write in it — your letter to yourself, your reflections, your goals — is deeply personal, so we keep it simple: <strong>your data is yours, it&apos;s private to you, and we never sell it, show you ads or track you.</strong> This policy explains exactly what we collect and why.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>From your Google account, when you sign in:</strong> your name, email address and profile picture. We only ask Google for basic profile information — we can&apos;t see your Gmail, Drive, contacts or anything else.
        </li>
        <li>
          <strong>What you add to {APP_NAME}:</strong> your wheel of life scores, goals and feedback; your letter to future you and your answers to the reflective questions; your daily rituals and which ones you&apos;ve ticked off; your daily reflections and moods; and the quotes on your vision board.
        </li>
        <li>
          <strong>Settings:</strong> your display name, timezone, and preferences such as learning mode.
        </li>
      </ul>

      <h2>What we don&apos;t collect</h2>
      <ul>
        <li>No analytics, advertising or tracking tools, and no third-party cookies.</li>
        <li>
          <strong>No voice recordings.</strong> If you use &ldquo;Speak instead&rdquo;, your browser turns your speech into text; we only receive the text that appears in the box, like anything you type. Note that some browsers do this on their own servers — Google Chrome, for example, sends the audio to Google under{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
            Google&apos;s privacy policy
          </a>
          . If you&apos;d rather not, just type.
        </li>
        <li>
          <strong>No photos.</strong> Pictures you add to your vision board or answers are saved only on your own device, inside your browser. They&apos;re never uploaded to us; we only store a reference so the app knows where each picture goes.
        </li>
        <li>No payment details — {APP_NAME} is free.</li>
      </ul>

      <h2>How we use it</h2>
      <p>Only to run {APP_NAME} for you: to sign you in, save and show you your plan, roll your days over at your local midnight, and create the downloads you ask for (your PDF, vision board and shareable card). We don&apos;t use your content for advertising, profiling, or to train AI models.</p>

      <h2>Who can see your data</h2>
      <ul>
        <li>
          <strong>Only you, inside the app.</strong> Our database enforces that every account can read and change only its own rows. There are no public profiles and nothing is shared with other users.
        </li>
        <li>
          <strong>Your pictures</strong> never leave your device, so nobody else can see them — including us. A few pictures added in early testing, before this change, are kept in private storage and shown only through temporary links that expire after an hour.
        </li>
        <li>
          <strong>Your shareable card</strong> is made on your own device and only goes where you choose to send it. It shows your name and wheel, never what you wrote.
        </li>
        <li>
          <strong>The people who run {APP_NAME}</strong> have technical access to the database, as with any online service. We don&apos;t read your content — we&apos;d only look at your account to fix a problem you&apos;ve asked us to fix, or if the law requires it.
        </li>
      </ul>

      <h2>Services we rely on</h2>
      <p>We use a small number of providers to run {APP_NAME}. They process data only on our behalf:</p>
      <ul>
        <li>
          <strong>Supabase</strong> — our database and sign-in.
        </li>
        <li>
          <strong>Vercel</strong> — hosts the website.
        </li>
        <li>
          <strong>Google</strong> — &ldquo;Sign in with Google&rdquo;.
        </li>
      </ul>
      <p>These providers may store data on servers outside your country. Data is encrypted in transit (HTTPS) and at rest.</p>

      <h2>Cookies and local storage</h2>
      <p>We use one kind of cookie: the one that keeps you signed in. Your browser also keeps your pictures and a few preferences on your device — your theme, whether onboarding music is on, and your vision board arrangement. None of this is used for tracking. Clearing your browser&apos;s data for {APP_NAME} removes your pictures from that device.</p>

      <h2>Keeping and deleting your data</h2>
      <ul>
        <li>We keep your data for as long as you have an account.</li>
        <li>
          <strong>Download everything</strong> at any time: Settings → Data &amp; account → Export, or &ldquo;Download my {APP_NAME}&rdquo; for a PDF.
        </li>
        <li>
          <strong>Delete your account</strong> at any time: Settings → Data &amp; account. This permanently deletes your account, everything you wrote, and the pictures on the device you delete it from (pictures on other devices go when you clear that browser&apos;s data). Copies may remain in our provider&apos;s backups for up to 30 days, after which they&apos;re gone for good.
        </li>
        <li>
          You can also email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> to ask what we hold about you, to correct it, or to delete it.
        </li>
      </ul>

      <h2>Google user data</h2>
      <p>
        {APP_NAME}&apos;s use and transfer of information received from Google APIs adheres to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements. We use your Google name, email and picture only to create and show your account, and never transfer them to anyone else except as needed to run the app, comply with the law, or with your permission.
      </p>

      <h2>Children</h2>
      <p>
        {APP_NAME} is not meant for children under 13, and we don&apos;t knowingly collect their data. If you&apos;re under 18, please use {APP_NAME} only with a parent or guardian&apos;s permission. If you believe a child has given us their data, email us and we&apos;ll delete it.
      </p>

      <h2>Changes to this policy</h2>
      <p>If we change this policy, we&apos;ll update the date at the top. If a change is significant, we&apos;ll let you know in the app before it takes effect.</p>

      <h2>Contact</h2>
      <p>
        Questions or requests about your privacy: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. See also our <Link href="/terms">terms of service</Link>.
      </p>
    </>
  );
}
