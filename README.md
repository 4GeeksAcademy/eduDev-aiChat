# AI Engineering Chat

A minimal one-screen academic chat built with Next.js and the Groq Chat Completions API. It keeps the conversation and cumulative token metrics in the browser across refreshes.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment example:

   ```bash
   cp .env.example .env.local
   ```

3. Replace the placeholder in `.env.local` with your Groq API key.

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Academic security warning

This assignment intentionally calls Groq directly from the browser. `NEXT_PUBLIC_GROQ_API_KEY` is bundled into client-side JavaScript and is visible to anyone who can open the app. Use a restricted, disposable key only for a local/private academic demo. Do not deploy this pattern to production. A production app must keep the key on a trusted server.

Public environment variables are frozen when Next.js builds the app. Restart the development server after changing `.env.local`, and rebuild after changing the value for a production build.

## Verification checklist

- [ ] Empty input does not send a request.
- [ ] A submitted message shows a Thinking state and cannot be submitted twice.
- [ ] Each request contains the complete conversation history.
- [ ] Successful replies update prompt, completion, total, and last-model metrics.
- [ ] Refreshing restores messages and cumulative metrics.
- [ ] Missing-key, API, malformed-response, and network errors are readable.
- [ ] Clear conversation resets the UI and removes the saved session.
- [ ] `npm run build` completes successfully.
