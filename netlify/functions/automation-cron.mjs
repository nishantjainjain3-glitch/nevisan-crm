/**
 * Netlify scheduled function — drains wacrm's automation wait queue.
 *
 * wacrm parks `wait` / `wait_for_reply` steps in
 * `automation_pending_executions`; the Next.js cron route resumes anything
 * that is due. Netlify has no native Next.js cron, so this tiny scheduled
 * function calls the route with the shared secret every five minutes.
 */
export default async () => {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nevisan-crm.netlify.app').replace(/\/+$/, '')
  const secret = process.env.AUTOMATION_CRON_SECRET

  if (!secret) {
    console.error('[automation-cron] AUTOMATION_CRON_SECRET is not set; skipping run')
    return
  }

  const url = `${base}/api/automations/cron`

  try {
    const res = await fetch(url, {
      headers: { 'x-cron-secret': secret },
      signal: AbortSignal.timeout(50_000),
    })
    const body = await res.text()
    console.log(`[automation-cron] ${res.status} ${body.slice(0, 500)}`)
  } catch (err) {
    console.error('[automation-cron] request failed:', err)
  }
}

export const config = {
  // Every five minutes. Netlify scheduled functions use standard cron syntax
  // and support a one-minute minimum granularity.
  schedule: '*/5 * * * *',
}
