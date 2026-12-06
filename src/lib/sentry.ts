import * as Sentry from '@sentry/react'

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

let initialized = false

export function initSentry(): void {
  if (initialized || !dsn || import.meta.env.DEV) return

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: (import.meta.env.VITE_APP_RELEASE as string | undefined) || undefined,
    integrations: [Sentry.browserTracingIntegration()],
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    ignoreErrors: [
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      /Loading chunk \d+ failed/i,
    ],
  })

  initialized = true
}

export function captureAppException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!initialized) return

  Sentry.withScope((scope) => {
    if (context) {
      scope.setContext('app', context)
    }
    Sentry.captureException(error)
  })
}
