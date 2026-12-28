# UBJ Sonic

See the near-ultrasonic sound around you, live, from 15 to 24 kHz.

**[Open the page](https://lucabrbi.github.io/ubj-sonic/)**

![The live poster: a skyline of sound levels above a dune-shaped background](https://cdn.jsdelivr.net/gh/lucabrbi/ubj-sonic@691e3270a5b2ba7ac986f90883cb6b3650daf31d/screenshots/poster.png)

Some shops, adverts, ticketing systems and payment apps have used sound just above adult hearing to pass data between devices. This page draws that band from your microphone and lists any sustained signal it finds. Audio is analysed on your device and is never recorded or sent.

![The last 13 seconds as a 3D field of bars](https://cdn.jsdelivr.net/gh/lucabrbi/ubj-sonic@691e3270a5b2ba7ac986f90883cb6b3650daf31d/screenshots/side.png)

## What it does

- **Detects** hopping tones, wide blocks, sweeps and steady tones above 17.5 kHz, and logs their time, frequency and strength.
- **Tests your device** with a sweep that shows which part of the band your speaker and microphone can carry.
- **Plays masking noise** from 18 to 20.5 kHz if you switch it on. The level is capped and it stops after 10 minutes.

Everything in the picture is data. The towers are the spectrum, the dune is the background noise your microphone hears, and time runs down the ground.

| Hopping tones, close up | On a phone |
| --- | --- |
| ![Five hopping tones between 18.0 and 19.6 kHz](https://cdn.jsdelivr.net/gh/lucabrbi/ubj-sonic@691e3270a5b2ba7ac986f90883cb6b3650daf31d/screenshots/detail.png) | ![The page on a phone](https://cdn.jsdelivr.net/gh/lucabrbi/ubj-sonic@691e3270a5b2ba7ac986f90883cb6b3650daf31d/screenshots/phone.png) |

The screenshots show the built-in simulated beacon, not a real recording.

## What it cannot tell you

- A detection is not proof of tracking. Payments, tickets, motion sensors and power supplies use the same band.
- Silence is not proof of safety. Many microphones roll off steeply above 18 kHz.
- The masking noise may disrupt a nearby beacon. It does not block tracking. Children, teenagers and pets may hear it.

## Run it yourself

The whole page is one file, `index.html`, with no dependencies.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://localhost:8000. To run the signal tests with Node:

```bash
node --test tests/
```
