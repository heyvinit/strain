import Link from 'next/link'

export const metadata = {
  title: 'Terms of Service — myrace.fyi',
  description: 'Terms and conditions for using myrace.fyi.',
}

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-background-full">
      {/* Header */}
      <div className="px-5 pt-4 pb-6 max-w-2xl mx-auto">
        <Link href="/" aria-label="myrace home" className="mb-6 inline-flex min-h-11 items-center">
          <img src="/myrace-logo.svg" alt="myrace.fyi" className="h-6 w-auto" />
        </Link>
        <h1 className="text-[34px] leading-10 font-semibold tracking-tight mb-1" style={{ color: '#111' }}>Terms of Service</h1>
        <p className="text-sm" style={{ color: '#666' }}>Last updated: March 2026</p>
      </div>

      {/* Content */}
      <div className="px-5 pb-20 max-w-2xl mx-auto">
        <div
          className="flex flex-col gap-8 border-t border-separator-border pt-8"
        >
          <Section title="What myrace.fyi is">
            <p>
              myrace.fyi is an athlete passport app built for runners and multi-sport
              athletes. It lets you log races, track personal bests, and share your race history
              publicly. By using myrace.fyi, you agree to these terms.
            </p>
          </Section>

          <Section title="Using the app">
            <ul className="flex flex-col gap-2">
              {[
                'You must have a valid Strava account to sign in.',
                'You are responsible for the accuracy of race data you add manually.',
                'Your public profile (myrace.fyi/username) is visible to anyone with the link.',
                'You must not use myrace.fyi for any unlawful purpose.',
                'You must not attempt to access other users\' private data.',
              ].map(item => (
                <li key={item} className="flex items-start gap-2 text-sm" style={{ color: '#444' }}>
                  <span className="mt-1 shrink-0 w-1.5 h-1.5 rounded-full" style={{ background: '#B33400' }} />
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Your content">
            <p>
              Race data you add to myrace.fyi remains yours. By adding it, you give us permission
              to display it on your public profile and use it to calculate your statistics.
              You can delete your races or your entire account at any time.
            </p>
          </Section>

          <Section title="Public profiles">
            <p>
              Your athlete passport at myrace.fyi/username is publicly accessible by default.
              Anyone with the link can view your race history, personal bests, and countries.
              There is currently no option to make your profile private — if this is a concern,
              do not use myrace.fyi.
            </p>
          </Section>

          <Section title="Strava integration">
            <p>
              myrace.fyi connects to Strava to authenticate you and optionally import your race
              activities. By using myrace.fyi, you also agree to{' '}
              <a
                href="https://www.strava.com/legal/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 font-medium"
                style={{ color: '#B33400' }}
              >
                Strava&apos;s Terms of Service
              </a>
              . We only read data from Strava — we never write to or modify your Strava account.
            </p>
          </Section>

          <Section title="Availability">
            <p>
              myrace.fyi is provided as-is. We aim to keep it running reliably but do not guarantee
              uptime or availability. We may update, modify, or discontinue features at any time.
              We are not liable for any loss of data or interruption of service.
            </p>
          </Section>

          <Section title="Changes to these terms">
            <p>
              We may update these terms occasionally. If we make significant changes we will
              note the updated date at the top of this page. Continued use of myrace.fyi after
              changes means you accept the updated terms.
            </p>
          </Section>

          <Section title="Contact">
            <p>
              Questions about these terms? Email us at{' '}
              <a href="mailto:hello@myrace.fyi" className="font-medium underline underline-offset-2" style={{ color: '#B33400' }}>
                hello@myrace.fyi
              </a>
            </p>
          </Section>
        </div>

        {/* Footer links */}
        <div className="flex items-center justify-center gap-4 mt-8">
          <Link href="/privacy" className="inline-flex min-h-11 items-center text-sm" style={{ color: '#666' }}>Privacy Policy</Link>
          <span style={{ color: '#ddd' }}>·</span>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm" style={{ color: '#666' }}>Back to myrace.fyi</Link>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-bold mb-3" style={{ color: '#111' }}>{title}</h2>
      <div className="text-sm leading-relaxed" style={{ color: '#555' }}>
        {children}
      </div>
    </div>
  )
}
