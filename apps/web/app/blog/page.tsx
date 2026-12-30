import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Race Tips & Guides — myrace.fyi',
  description: 'Training tips, race guides, and resources for endurance athletes.',
}

const POSTS = [
  {
    slug: 'how-to-negative-split',
    title: 'How to negative split a marathon',
    subtitle: 'Run the second half faster than the first — and actually enjoy it.',
    tag: 'Race strategy',
    coming: true,
  },
  {
    slug: 'hyrox-beginners-guide',
    title: 'Hyrox: a beginner\'s complete guide',
    subtitle: 'What to expect on race day, how to train, and which stations to target.',
    tag: 'Hyrox',
    coming: true,
  },
  {
    slug: 'taper-week-tips',
    title: 'The taper week playbook',
    subtitle: 'What to do (and not do) in the 7 days before your race.',
    tag: 'Training',
    coming: true,
  },
  {
    slug: 'half-marathon-pb',
    title: 'How to PR your next half marathon',
    subtitle: 'A 12-week approach backed by what actually works for age-groupers.',
    tag: 'Training',
    coming: true,
  },
]

export default function BlogPage() {
  return (
    <div className="min-h-dvh bg-background-full px-5 pt-4 pb-16">
      <div className="max-w-lg mx-auto">

        <div className="mb-8">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium" style={{ color: '#B33400' }}>
            ← Back
          </Link>
          <h1 className="text-[34px] leading-10 font-semibold tracking-tight mt-3 mb-1" style={{ color: '#111' }}>Race tips &amp; guides</h1>
          <p className="text-sm" style={{ color: '#666' }}>Resources for endurance athletes. Coming soon.</p>
        </div>

        <div className="flex flex-col gap-3">
          {POSTS.map(post => (
            <div
              key={post.slug}
              className="rounded-3xl p-5"
              style={{ background: 'white', border: '1px solid #F0F0EE' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: '#FFF5F2', color: '#B33400' }}
                >
                  {post.tag}
                </span>
                {post.coming && (
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{ background: '#F5F5F5', color: '#666' }}
                  >
                    Soon
                  </span>
                )}
              </div>
              <p className="font-semibold text-base leading-snug mb-1" style={{ color: '#111' }}>{post.title}</p>
              <p className="text-sm" style={{ color: '#666' }}>{post.subtitle}</p>
            </div>
          ))}
        </div>

        <p className="text-center text-xs mt-8" style={{ color: '#666' }}>
          More coming soon · <Link href="/" className="inline-flex min-h-11 items-center" style={{ color: '#B33400' }}>Back to myrace</Link>
        </p>
      </div>
    </div>
  )
}
