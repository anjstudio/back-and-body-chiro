import { NextRequest, NextResponse } from 'next/server'
import { leadConfig } from '@/lib/lead-config'
import { leadFirstTouchFields, leadReferrerFields } from '@/lib/firstTouchReferrer'
import { checkLeadSpam, isMonitoringCanary } from '@/lib/leadSpamGuard'

const ALLOWED_ORIGINS = [
  'https://backandbodydoc.com',
  'https://www.backandbodydoc.com',
] as const

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { firstName, lastName, email, phone, concern, message } = body

    const fullName = `${firstName || ''} ${lastName || ''}`.trim()

    if (!firstName || !email || !phone) {
      return NextResponse.json(
        { success: false, error: 'firstName, email, and phone are required' },
        { status: 400 }
      )
    }

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip')?.trim() || ''
    const userAgent = req.headers.get('user-agent') || ''
    const origin = req.headers.get('origin') || ''
    const refererHeader = req.headers.get('referer') || ''

    // ── Layered spam guard (honeypot, UA, origin, timing, gibberish, Tor, NANP phone) ──
    const spamCheck = await checkLeadSpam({
      body,
      origin,
      referer: refererHeader,
      userAgent,
      clientIp,
      allowedOrigins: ALLOWED_ORIGINS,
    })
    if (spamCheck.action === 'silent_drop') {
      console.warn('[/api/lead] spam-drop', JSON.stringify({ reason: spamCheck.reason, ts: Date.now() }))
      return NextResponse.json({ success: true })
    }
    if (spamCheck.action === 'reject_400') {
      console.warn('[/api/lead] validation-reject', JSON.stringify({ reason: spamCheck.reason, ts: Date.now() }))
      return NextResponse.json({ success: false, error: spamCheck.error || 'Please check your details and try again.' }, { status: 400 })
    }

    const payload: Record<string, string> = {
      // Standard fields
      firstName,
      lastName: lastName || '',
      name: fullName,
      fullName,
      full_name: fullName,
      first_name: firstName,
      last_name: lastName || '',
      email,
      phone,
      phone_number: phone,
      reason: concern || message || '',
      message: concern || message || '',
      source: leadConfig.source,
      workflowId: leadConfig.workflowId,
      funnelId: leadConfig.funnelId,
      // Legacy JotForm aliases for backward compatibility
      q5_name: fullName,
      q6_whatsYour: email,
      q7_bestCell: phone,
      q3_whereIs: concern || message || 'New Patient',
      q23_haveYou23: '',
      // Source identification
      offerType: 'Chiro',
      offer_type: 'Chiro',
    }

    // Ad-click attribution. Keeps source as "Website" so the lead flows through
    // the CRM workflow exactly like an organic lead, but stamps utm_source/gclid
    // so reporting can attribute paid Google leads — the parallel to Meta leads
    // carrying utm_source=Facebook. A gclid-only click (Google auto-tagging) is
    // defaulted to google / cpc.
    const hasGoogleClick = !!(body.gclid || body.wbraid || body.gbraid)
    if (body.utm_source) payload.utm_source = body.utm_source
    else if (hasGoogleClick) payload.utm_source = 'google'
    if (body.utm_medium) payload.utm_medium = body.utm_medium
    else if (hasGoogleClick) payload.utm_medium = 'cpc'
    if (body.utm_campaign) payload.utm_campaign = body.utm_campaign
    if (body.utm_content) payload.utm_content = body.utm_content
    if (body.utm_term) payload.utm_term = body.utm_term
    if (body.gclid) payload.gclid = body.gclid
    if (body.wbraid) payload.wbraid = body.wbraid
    if (body.gbraid) payload.gbraid = body.gbraid
    if (body.fbclid) payload.fbclid = body.fbclid
    // Website first-touch: document.referrer + landing URL kept from the
    // session's first page, and the submitting page. The CRM stores them in
    // leads.raw_data (referrer / landing_url / page_url) for lead-source mapping.
    Object.assign(payload, leadReferrerFields(body))
    // 90-day first touch (ft.js): ft_ts + ft_* keys -> CRM leads.source_channel
    // (AI search / GBP / organic / ads). Forwarded only with a valid ft_ts.
    Object.assign(payload, leadFirstTouchFields(body))

    // Organic-channel identification: the CRM intake persists event_source_url
    // (raw_data) — it is the field reporting uses to separate website/organic
    // leads from ad leads. Use the actual submitting page when available.
    const referer = req.headers.get('referer') || ''
    payload.event_source_url = referer.startsWith('https://backandbodydoc.com')
      ? referer
      : 'https://backandbodydoc.com/'

    // Split-test conversion stamping. The intake normalizes unknown fields away
    // but has native split_test_id / variant_id columns — flatten the primary
    // variant into those, and keep the full map for GA cross-checking.
    const splVariants: Record<string, string> = {}
    req.cookies.getAll().forEach((c) => {
      if (c.name.startsWith('spl-var-')) splVariants[c.name.slice('spl-var-'.length)] = c.value
    })
    const splKeys = Object.keys(splVariants).sort()
    if (splKeys.length) {
      payload.spl_variants = JSON.stringify(splVariants)
      payload.split_test_id = splKeys[0]
      payload.variant_id = splVariants[splKeys[0]]
    }

    if (isMonitoringCanary(body)) {
      payload.test_mode = '1'
    }

    // Add client IP and user agent
    if (clientIp) {
      payload.client_ip = clientIp
      payload.clientIpAddress = clientIp
    }
    if (userAgent) {
      payload.user_agent = userAgent
      payload.clientUserAgent = userAgent
    }

    const res = await fetch(leadConfig.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const text = await res.text()
      console.error('[/api/lead] Webhook error:', res.status, text)
      return NextResponse.json({ success: false, error: 'Webhook failed' }, { status: 502 })
    }

    console.log('[/api/lead] Lead forwarded', { source: 'Website', funnelId: leadConfig.funnelId })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[/api/lead] Lead API error:', err)
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 })
  }
}
