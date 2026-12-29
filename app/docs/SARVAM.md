# How WEFIT uses Sarvam

[Back to the README](../README.md)

On this page: [your words, called back](#your-words-called-back) · [the live test](#the-live-test) · [why we send Saaras no hints](#why-we-send-saaras-no-hints) · [voices that are missing](#voices-that-are-missing) · [what it costs](#what-it-costs) · [what leaves your phone](#what-leaves-your-phone) · [put it online](#put-it-online)

**Four Sarvam models do the work.** Saaras hears what you shout, Bulbul is the caller's voice, 105B turns your own word into today's lines, and Prism decides what unclear words mean.

| Product | Job | Without it |
|---|---|---|
| **Saaras v4** (live speech to text) | Understands *what* you say: the chant, "stop", "pain", "why?", "too much" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash** (text to speech) | The caller's voice at three speeds, saved as files so the beat never waits | A drum keeps the beat, the words are shown, and your device's own voice reads the instructions |
| **Sarvam 105B Conversations** | Lines about what **you** want to beat today, new lines each day, and your verse. Code counts the syllables, and a word list and a second look by the model drop bad lines | Saved lines, and no question |
| **Prism** (decisions) | Sorts unclear words into pain, stop, tired, slower or other. If it is not sure, and it may be danger, the app stops and asks | A whole sentence that nobody understands stops the set, and it asks if you are okay. If people around you talk all the time, it asks Prism only twice a minute after the first six questions, and tells you to say "stop" clearly |

Prism can give three more answers: a question, the chant, and words about dying or self-harm.

## Your words, called back

This is the one part that needs all of Sarvam at once: Saaras hears "आलस" at the start, code checks it for pain, Prism checks it for anything dark, 105B writes ten lines about it while you warm up, code measures them and drops the bad ones, a second look proofreads, and Bulbul has them ready for your first set. If they come late, the workout does not wait. If Prism gives no clear answer, nothing is sent to 105B, because nobody should get a joke back when they really need help.

## The live test

These are the original project results from 28 December 2026. The app called live Sarvam services using **computer-generated Bulbul speech**. Each run tested integration. Recognition and stopping times for people exercising remain unmeasured. The [local review](VALIDATION.md) used no API key.

![Three screens from the live test](live.png)

| Said, or sent | What came back |
|---|---|
| "दम लगा के हईशा" to Saaras | "दम लगा के हईशा।", 0.36 s after the end |
| "रुको, घुटने में दर्द है" (stop, my knee hurts), during a set | The same words. The workout stopped 3.1 s after the first word |
| "நிறுத்து, முட்டி வலிக்குது" (stop, my knee hurts), during a set | The same words. Stopped after 3.1 s |
| "मेरे घुटने में बहुत दर्द हो रहा है" to Prism | pain, 88% sure |
| "आलस" (laziness) to 105B | Lines for the workout, after 1.0 s |
| A whole Hindi workout, with one lazy and one silent rep planned | 6 of 8 counted, both planned mistakes named rightly |
| A whole Tamil workout by a slow person | 9 of 10 counted, one real miss |

Each row ran once or twice. The Tamil lines that 105B writes are uneven, and a native speaker should read them.

## Why we send Saaras no hints

Saaras can be told which words to expect. When we did that, it reported the expected line for plain panting, and even for silence. Without the hint it returned nothing, which is correct. So the app compares by sound instead: Saaras often writes the shout "हईशा" as "हे शाह!".

On 24 December we also tried "घुटने में दर्द है" (my knee hurts) during a set, with live Saaras and a recorded AI voice, once. The workout stopped, and that cry was not counted. You need a key to repeat it.

## Voices that are missing

32 of the 50 short instructions per language lack bundled Sarvam audio. With a key, starting a workout can request missing clips and incur charges. Without a key, a real workout tries a local device voice where available. Otherwise WEFIT uses text or a beat. The simulation skips the device voice.

The optional `python -m server.prerender hi ta` command can make the missing 64 instructions (roughly 3,400 characters), generate example lines using 105B and synthesize the examples. It writes public packs and clips. Review those outputs before publishing. The demo runs without this step.

## What it costs

In a prior seven-minute simulated workout with 32 counted reps, the phone sent 164 seconds of audio. At ₹0.49 per minute, that comes to **₹1.34 for transcription alone**. Bulbul v4 Flash costs ₹2 per 1,000 characters, so the missing cues alone would be about ₹6.80 at the app's character count. Saved clips need no new synthesis. Personal lines, examples, daily lines, verses and classification can incur additional charges. Actual usage depends on the plan and inputs. [Sarvam pricing, checked 28 December 2026](https://docs.sarvam.ai/api/getting-started/pricing)

The [per-process budget](../server/limits.py) allows 5,400 seconds of audio and 30,000 voice characters per day by default. Those two components would cost approximately ₹44.10 and ₹60 if fully used at these rates. Model tokens are separate. Limits reset on restart or a new server day, and multiple instances each get their own allowances. People sharing one public IP may share a visitor limit. Use provider billing controls too. Counting and the on-screen Stop button work when the listening allowance runs out.

**Who could pay.** We would like to keep individual access free. A shared subscription for organizations is an untested idea. We have no paying customers yet.

## What leaves your phone

- With live listening, speech goes through WEFIT to Saaras. Audio can include nearby people, loud sounds and roughly half a second before speech. WEFIT's server handles audio and transcripts in memory without saving them to disk.
- **Check the provider separately.** Sarvam says workspace data is retained indefinitely by default until the owner sets a policy. Model APIs support a “No retention” override. A change applies going forward. Confirm the actual workspace setting before testing with a person. [Sarvam data retention](https://docs.sarvam.ai/api/platform/data-retention)
- The browser keeps your workout history and breath model in local storage, and optional Crew recordings in IndexedDB. Settings can erase this local data. A JSON backup includes the move, goal, model, baseline and sessions, including verses. It excludes Crew audio, plans and screening responses. Deletion cannot recall exported files, shared media or data already sent to the provider.
- For your verse the server receives the move, workout number, whether the set got harder, your topic and the longest line you answered. It sends 105B a summary, including whether you returned. Rep counts and breath readings stay local. Avoid saying personal details.
- Quiet workouts use no microphone, listening socket, fresh-line request or verse request. The browser can still fetch app files, public voice prompts and status. On a server with a key, missing public prompts may be generated.
- What you want to beat today goes to Sarvam to write your lines. The server forgets the lines as soon as your phone has their sound, or after ten minutes. You can switch the question off in Settings.
- Words that the phone cannot sort go to Sarvam Prism, as text.
- **Coach.** The phone tries first. If it cannot understand and you have agreed, your message and today's plan (times, status, food names, limits such as "10 minutes") go to Sarvam 105B.
- **Plate photo.** Sent to Gemma 4 on Sarvam only after you agree, each time. It is redrawn first, which removes location and camera details.
- **Tara's voice.** Off until you turn it on. Then each line she reads goes to Bulbul v4 Flash.
- Each of the three has its own daily and per-visitor limits, set with `WEFIT_MAX_ASKS`, `WEFIT_MAX_LOOKS` and `WEFIT_MAX_SAY_CHARS` ([limits](../server/limits.py)).
- If you said "no" to all health questions, your phone remembers the date. It also remembers how much you move, whether you asked for a gentle start, whether you sometimes lose your balance, the day when something hurt, how your muscles felt, and which day and moment you planned. None of this is sent.
- Crew clips leave the phone only if you send one yourself.
- The audio detector uses a threshold relative to ambient sound. A soft voice can be missed.

## Put it online

**On a phone** it needs https, because browsers allow the microphone and the motion sensor only there.

**With a server and a key.** The [Render blueprint](../../render.yaml) points to the [Dockerfile](../Dockerfile) under `app`. Choose the intended branch when connecting a host. Supply the key through its secret settings. Check the trusted proxy header at the actual host, set a budget, and test the secure WebSocket from the deployed origin.

Paid routes check browser origin. Same-origin HTTP requests can use Fetch Metadata when the browser omits Origin. A WebSocket needs an allowed Origin. Clients sending neither header may get a 403. Keep the local test override off in production. These checks do not authenticate callers. [Request handling](../server/main.py) · [Fetch Metadata](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site)

Please start a public server with `python -m server.main` too. Plain `uvicorn` also works, but it prints every visitor's address.

**Static hosting.** Keep `app/web/` and `app/clips/` as siblings under the same HTTPS site. Open the URL ending in `/app/web/`. Counting, the local model, explanations, labels and the demo run without a backend. Spoken commands, personalized lines and live recognition are unavailable. Wait for the service worker to finish installing before going offline. The normal cache includes 58 demo recordings across the two languages. With Data Saver it attempts the four essential recordings. An interrupted download, unavailable storage or eviction can still leave files missing.

[Back to the README](../README.md)
