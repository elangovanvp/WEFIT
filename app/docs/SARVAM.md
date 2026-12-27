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

On 28 December 2026 we ran the app against the real Sarvam services. **The voice was a computer voice (Bulbul), not a person.** So this shows that the parts work together, not how well they hear somebody who is out of breath.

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

32 of the 50 short instructions in each language have no Sarvam voice yet. `python -m server.prerender hi ta` makes them. Until then your device's own Hindi or Tamil voice reads them, and if it has none, they are only shown. The short words around a guess ("I guess", "right", "you had less") are only shown until then.

That command makes 64 lines, about 3,400 characters of Bulbul. It is optional.

## What it costs

Silence is never sent. In a test workout of 7 minutes (3 sets, 32 counted reps, a made-up body) the phone sent 164 seconds of sound. At the list price of ₹0.49 a minute that is about **₹1.34**. This is the listening only. The saved caller voice costs nothing again. New lines from your own word, the couplet on the label and unclear words sent to Prism cost extra. We have not measured that part yet, because it needs live calls. One day is limited to 90 minutes of sound for all visitors together, about ₹44. Change it with `WEFIT_MAX_LISTEN_SECONDS`.

The daily limits protect the owner's Sarvam credit. They are counted in the server's memory, so they start again when the server restarts, and a free host that falls asleep does that. By default three busy visitors can use up the listening of one day. Counting and the Stop button go on without it.

**Who could pay.** For one person at home it should stay free. We want to offer the seated and chair mode to homes for older people, for a monthly price for the whole home. That is a plan, not a result: nobody pays yet.

## What leaves your phone

- What you say passes through this server to Sarvam AI to be written down, and so does anybody who speaks near the phone. The server does not keep it.
- Silence is not sent. Sound leaves your phone from half a second before somebody speaks. A door or a pan that is clearly louder than the room goes too, because a whispered "stop" must not be missed.
- Your workouts, breath model, labels and crew clips are saved only in your browser. Settings can delete them all, or save a copy to a file and bring it back on another phone. Crew clips, your plan and your settings are not in the copy.
- For your two lines of verse, the server gets the move, which workout it is, whether it got hard, what you wanted to beat and the longest line you answered, and sends them to Sarvam 105B. No name and no numbers of reps or breath. In quiet mode it is not asked, and nothing leaves your phone.
- What you want to beat today goes to Sarvam to write your lines. The server forgets the lines as soon as your phone has their sound, or after ten minutes. You can switch the question off in Settings.
- Words that the phone cannot sort go to Sarvam Prism, as text.
- If you said "no" to all health questions, your phone remembers the date. It also remembers how much you move, whether you asked for a gentle start, whether you sometimes lose your balance, the day when something hurt, how your muscles felt, and which day and moment you planned. None of this is sent.
- Crew clips leave the phone only if you send one yourself.
- It never scores how loud you are. A soft voice works.

## Put it online

**On a phone** it needs https, because browsers allow the microphone and the motion sensor only there.

**With a server and a key.** The `Dockerfile` runs anywhere. For Render, `render.yaml` in the top folder of the project is ready: New > Blueprint, choose the repo, then type the key when it asks.

Please start a public server with `python -m server.main` too. Plain `uvicorn` also works, but it prints every visitor's address.

**A free link without any server.** The page also runs as plain files, for example on GitHub Pages: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`. It then lives at `https://YOUR-NAME.github.io/YOUR-REPO/app/web/`. Counting, breath, Humdum, "Why?", the label and the demo work there, on a phone too. Everything that needs Sarvam live is off: spoken stop and pain, your own words, new lines. The app says that voice stop is off, and the button stays.

[Back to the README](../README.md)
