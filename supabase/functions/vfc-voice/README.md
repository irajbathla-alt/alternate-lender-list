# VFC Voice

The company broker opens Leads → Voice → Practice a Call. Practice uses typed replies, a device voice and simulated availability. Only use fictional data. No real calls or appointments are created by practice.

## Connect the line

Use a dedicated Twilio account or subaccount with a Canadian voice number. Limit outbound Voice geographic permissions to Canada and configure spending alerts. Keep all credentials in Supabase Edge Function Secrets. Never enter keys in the portal, source tree or chat.

1. Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and VFC_TWILIO_NUMBER (E.164) in Supabase. Set VFC_ADVISOR_NUMBER to a different verified advisor destination to permit transfers. OPENAI_API_KEY supports additional intent recognition.
2. Point the number’s incoming voice webhook to the exact HTTPS URL below with POST, no query string or trailing slash. Match the canonical SUPABASE_URL. Twilio signs the external URL and all form fields.

   https://wyejyzxecvvspdruryzh.supabase.co/functions/v1/vfc-voice

3. Deploy with gateway JWT verification disabled for this function only. It checks the existing private broker RPC for JSON calls and Twilio signatures for phone webhooks. Both live switches default to off.
4. Before activation verify caller ID, Canadian telemarketing obligations, privacy disclosures, consent evidence, suppression records, calling hours, carrier restrictions and the advisor destination. Set VFC_VOICE_LIVE=true only when ready for inbound service. Test with your own number, including Punjabi speech recognition, keypad fallback, opt-out, transfers and a reserved appointment. The provider must support the selected speech locale.
5. VFC_VOICE_OUTBOUND=true separately allows manual Call Now requests. Only enable after a controlled test plan and permissions review. A broker checks the number, express authorization and local hours for every attempted call. There is no batch dialer. Each attempt consumes one evidence record, even if unanswered. Failed or ambiguous attempts need review in Twilio before any retry.
6. Turn both switches off to disable new calls. Disconnect the provider webhook and end active calls in Twilio when taking the service offline. There is no scheduled dialing.

## Operations

The workflow is guided and uses speech and keypad turns. It never quotes rates or makes lending decisions. OpenAI receives short replies for classification when local rules do not match. Recording is disabled on outbound requests. Review the provider's own logging and retention settings separately. The app stores call metadata, topics, outcomes, consent references, blocks and bookings. Keep original consent evidence separately. The suppression list is specific to this service. Apply opt-outs to other systems as well.

Offer only free 30-minute times. Review the Voice tab for appointments, requests and blocked numbers before any manual follow-up. Availability is internal and has no external calendar sync. The portal displays recent calls and up to 100 upcoming slots. No automatic reminders or outbound follow-ups are scheduled.

## Direct “Call Me” test (owner only)

The private broker opens Leads & Marketing → Voice → Call Me and confirms one call. The saved personal test destination is held in `vfc_voice_test_settings`; only the service role can read it. Configure the same destination as the existing signed trial webhook. Test calls are separate from production inbound and outbound switches, use OpenAI Realtime (Marin), stop within two minutes of connecting, are not recorded by this app, and are limited to one request per 140 seconds and ten per 24 hours. A callback offer during a personal test cannot create a business follow-up.

For a direct ChatGPT test, only after the owner explicitly requests one, use the project's privileged SQL connection to reserve one request and dispatch it immediately:

```sql
with request as materialized (
  select public.vfc_voice_reserve_test('chat') as id
)
select id, net.http_post(
  url := 'https://wyejyzxecvvspdruryzh.supabase.co/functions/v1/vfc-voice?dispatchTest=1',
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('requestId',id)
) as http_request_id
from request where id is not null;
```

Check the matching `net._http_response` and the request status / linked stream in `vfc_voice_test_requests`. A queued request is not proof of an answered call. Do not retry automatically if the response is ambiguous. This is a one-time request, not a schedule. On migration, use the new project's canonical URL and reconfigure the private destination. Reject unissued, expired, reused or wrong-source requests.

Ruksar uses the same lesson library and English/Punjabi preference in training and phone tests. She requests time before explaining services, offers Raj’s personal follow-up, and records “Advisor requested” only after clear agreement in an actual call. Keep production outreach disabled until the owner chooses a market and verifies express automated-call permission; public listings are not permission.
