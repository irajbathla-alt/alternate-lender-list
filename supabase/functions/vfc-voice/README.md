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
