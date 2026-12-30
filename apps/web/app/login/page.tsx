/* eslint-disable @next/next/no-img-element */
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth, signIn } from '@/auth'
import { Button } from '@/components/base/buttons/button'

async function signInWithGoogle() {
  'use server'
  await signIn('google', { redirectTo: '/dashboard' })
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect('/dashboard')

  return (
    <main className="grid min-h-screen bg-background-full text-text-primary lg:grid-cols-2">
      <div className="flex flex-col px-5 py-4 sm:px-8">
        <Link href="/" className="flex min-h-10 items-center self-start"><img src="/myrace-logo.svg" alt="myrace home" className="h-6 w-auto" /></Link>
        <div className="mx-auto flex w-full max-w-[360px] flex-1 flex-col justify-center gap-8 py-12">
          <div>
            <h1 className="text-[34px] leading-10 font-semibold tracking-tight">Open your page</h1>
            <p className="mt-2 text-body-2-regular text-text-secondary">New here? The same button creates one.</p>
          </div>
          <form action={signInWithGoogle}>
            <Button type="submit" variant="secondary" leadingIcon={GoogleIcon} className="h-12 w-full gap-2 text-body-2-medium">Continue with Google</Button>
          </form>
          <p className="text-body-regular text-text-secondary">
            By continuing you agree to the <Link href="/terms" className="text-text-primary underline underline-offset-4">terms</Link> and <Link href="/privacy" className="text-text-primary underline underline-offset-4">privacy policy</Link>.
          </p>
        </div>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-[28px] lg:block">
        <Image src="/race-fallbacks/running/8.jpg" alt="" fill priority sizes="50vw" className="object-cover" />
      </div>
    </main>
  )
}
