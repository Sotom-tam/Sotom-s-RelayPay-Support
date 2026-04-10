/**
 * RelayPay — VAPI Voice Integration
 * ─────────────────────────────────────────────────────────────
 * SDK docs: https://docs.vapi.ai/sdk/web
 * GitHub:   https://github.com/VapiAI/client-sdk-web
 *
 * HOW TO FIND YOUR CREDENTIALS
 * ─────────────────────────────────────────────────────────────
 * 1. Go to https://dashboard.vapi.ai
 * 2. ASSISTANT ID:
 *    - In the left sidebar click "Assistants"
 *    - Click your support assistant
 *    - Copy the ID shown at the top (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
 *    - Paste it as the value of VAPI_ASSISTANT_ID below
 *
 * 3. PUBLIC API KEY:
 *    - In the left sidebar click "Account" → "API Keys"  (or go to Settings)
 *    - Copy your PUBLIC key (starts with "pk_...")
 *    - Paste it as the value of VAPI_PUBLIC_KEY below
 *
 * WARNING: Never put your PRIVATE key here — only the PUBLIC key.
 * ─────────────────────────────────────────────────────────────
 */

const VAPI_PUBLIC_KEY   = 'a015d564-16e5-4f3c-9434-6e73ac70eb6d';      // pk_...
const VAPI_ASSISTANT_ID = '5055cce1-e3cd-4a33-88bf-c0cc24bad8ff';    // xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

// ─── DOM refs ────────────────────────────────────────────────
const callBtn    = document.getElementById('callBtn');
const callLabel  = document.getElementById('callLabel');
const statusLine = document.getElementById('statusLine');

// ─── State ───────────────────────────────────────────────────
let vapi       = null;   // VAPI instance, created after SDK loads
let callActive = false;  // true while a call is in progress

// ─── Initialise VAPI SDK ─────────────────────────────────────
// The UMD bundle loaded in index.html exposes window.Vapi
function initVapi() {
  // The UMD bundle sets Vapi as a plain global (window.Vapi)
  const VapiClass = window.Vapi || (typeof Vapi !== 'undefined' ? Vapi : null);

  if (!VapiClass) {
    console.error('[RelayPay] VAPI SDK not found. Make sure the CDN <script> in index.html loaded before vapi.js.');
    setStatus('SDK failed to load — please refresh.', false);
    return;
  }

  vapi = new VapiClass(VAPI_PUBLIC_KEY);

  // ── Event listeners ────────────────────────────────────────

  // Call connected
  vapi.on('call-start', () => {
    callActive = true;
    setCallState('active');
    setStatus('Relay is listening', true);
  });

  // Call finished (user ended it, or Relay ended it)
  vapi.on('call-end', () => {
    callActive = false;
    setCallState('ended');
    setStatus('Call ended', false);
    // Return button to idle after 3 s
    setTimeout(() => {
      setCallState('idle');
      setStatus('', false);
    }, 3000);
  });

  // Relay has started speaking
  vapi.on('speech-start', () => {
    setStatus('Relay is speaking...', true);
  });

  // Relay has finished speaking (back to listening)
  vapi.on('speech-end', () => {
    setStatus('Listening...', true);
  });

  // Volume feedback (optional — useful for waveform UI later)
  vapi.on('volume-level', (_volume) => {
    // volume is 0–1; hook up a visualiser here if desired
  });

  // Transcripts and function-call results arrive as messages
  vapi.on('message', (msg) => {
    if (msg.type === 'transcript' && msg.transcriptType === 'final') {
      console.log(`[${msg.role}]: ${msg.transcript}`);
    }
  });

  // Errors
  vapi.on('error', (err) => {
    console.error('[VAPI error]', err);
    setCallState('idle');
    setStatus('Something went wrong. Please try again.', false);
    callActive = false;
  });

  // Attach click handler now that VAPI is ready
  callBtn.addEventListener('click', handleCallToggle);
}

// ─── Call toggle ─────────────────────────────────────────────
async function handleCallToggle() {
  if (!vapi) {
    setStatus('Initialising... please try again.', false);
    return;
  }

  if (callActive) {
    // End the active call
    vapi.stop();
  } else {
    // Start a new call
    setStatus('Connecting...', false);
    try {
      await vapi.start(VAPI_ASSISTANT_ID);
    } catch (err) {
      console.error('[RelayPay] Failed to start call:', err);
      setStatus('Could not connect. Check your credentials.', false);
      setCallState('idle');
    }
  }
}

// ─── UI helpers ──────────────────────────────────────────────

/**
 * Update the call button visual state.
 * @param {'idle'|'active'|'ended'} state
 */
function setCallState(state) {
  callBtn.classList.remove('active', 'ended');

  if (state === 'active') {
    callBtn.classList.add('active');
    callLabel.textContent = 'End call';
  } else if (state === 'ended') {
    callBtn.classList.add('ended');
    callLabel.textContent = 'Call ended — Start a new call';
  } else {
    callLabel.textContent = 'Start a support call';
  }
}

/**
 * Update the small status line below the button.
 * @param {string}  text
 * @param {boolean} isActive  — true applies the teal colour
 */
function setStatus(text, isActive) {
  statusLine.textContent = text;
  statusLine.classList.toggle('active', isActive);
}

// ─── Boot ────────────────────────────────────────────────────
// Run initVapi() once the page (and the CDN script) has loaded.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initVapi);
} else {
  initVapi();
}