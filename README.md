<p align="center">
  <img src="docs/logo.svg" width="128" height="128" alt="Pixel Engine logo">
</p>

<h1 align="center">Pixel Engine</h1>

<p align="center">
  <b>Pixelové efekty pre LED lišty a svetlá. Z Avolites Titan, z počítača, z iPadu aj z mobilu.</b><br>
  27 hotových efektov so živým náhľadom, výstup sACN na ľubovoľný počet nôd, nič netreba inštalovať.
</p>

<p align="center">
  <a href="https://github.com/davidbabjarcik/pixel-engine/releases/latest"><b>⬇ Stiahnuť pre Windows a Mac</b></a>
  &nbsp;·&nbsp; <a href="CHANGELOG.md">Zmeny</a>
  &nbsp;·&nbsp; <a href="#1-inštalácia">Inštalácia</a>
</p>

<p align="center">
  <img src="docs/nastavenia.png" alt="Nastavenia s náhľadom rozloženia líšt vo vejári" width="100%">
</p>

<table>
  <tr>
    <td width="68%"><img src="docs/pult-ipad.png" alt="Ovládací pult na iPade"></td>
    <td width="32%"><img src="docs/pult-mobil.png" alt="Ovládací pult na mobile"></td>
  </tr>
  <tr>
    <td align="center"><sub>Ovládací pult na iPade: predvoľby, fadery, Blinder a Strobo</sub></td>
    <td align="center"><sub>Na mobile s tlačidlami vždy dole</sub></td>
  </tr>
</table>

## Čo vie

- **Efekty**: kométa, padajúca hviezda, hviezdny dážď, dúha, oheň, plazma, bloky, pulz, W strobo a ďalšie,
  každý so živým náhľadom. Vlastné predvoľby uložíš jedným ťuknutím.
- **Ovládanie z Titanu** cez jednu 30-kanálovú fixture, alebo **úplne bez pultu** z počítača, iPadu či mobilu
  (s povoľovaním zariadení a QR kódom).
- **Rozloženie líšt** ťahaním myšou: vejár, hviezda, had, stĺpce. Efekt ide po skupinách alebo cez celý priestor.
- **Svetlá**: obyčajné RGB/RGBW lišty, Ding Yang **PXE 480** (256 DMX), Light4Me **Wash Aura RGB** (94 DMX), Clay Paky **B-EYE K10** a K10 Easy (Extended a Extended RGBW), **960 LED Moving Head Strobe** (52 DMX).
  **Nájsť** a **Test** ukážu, ktoré svetlo je ktoré a kde má pixel 1.
- **Show**: prelínanie, Auto striedanie podľa tempa, Tap tempo, Blinder, Strobo a W strobo kým držíš, Blackout.

```
Titan ──sACN/Art-Net, 1 universe──▶ Pixel Engine (Windows / Mac) ──sACN──▶ LED noda 1, noda 2, …
```

## 1. Inštalácia

Stiahni balík pre svoj systém z [Releases](https://github.com/davidbabjarcik/pixel-engine/releases/latest). Node.js je v ňom pribalený, nič netreba inštalovať.

### Windows (`pixel-engine-…-win.zip`)

1. Rozbaľ zip napríklad do Dokumentov, vznikne priečinok `pixel-engine`.
   (Pravé tlačidlo na zip → **Extrahovať všetko**. Nespúšťaj priamo zo zipu.)
2. Spusti dvojklikom **`start.bat`**. Odkaz s logom na plochu vytvorí **`odkaz-na-plochu.bat`** (stačí raz).
   - Ak Windows SmartScreen zahlási neznámu aplikáciu: **Ďalšie informácie** → **Spustiť aj tak**.
   - Keď sa Windows Firewall spýta na Node.js, povoľ **Súkromné siete**. Bez toho nepríde nič z Titanu.
   - Sieťová karta pripojená k svetlám musí mať profil **Súkromná sieť** (Nastavenia → Sieť → vlastnosti pripojenia).
3. Otvorí sa prehliadač na `http://localhost:8787`. Čierne okno nechaj otvorené, zatvorením aplikáciu vypneš.
4. Aby počítač počas show nezaspal, nastav v Napájaní spánok na **Nikdy**.

### Mac (`pixel-engine-…-mac.zip`)

1. Rozbaľ zip napríklad do Dokumentov.
2. Spusti dvojklikom **`start.command`**. Balík obsahuje Node.js pre Apple Silicon (M1–M4) aj Intel, vyberie sa sám.
   - Pri prvom spustení macOS môže zahlásiť neznámeho vývojára: pravé tlačidlo → **Otvoriť** → **Otvoriť**.
   - Ak sa macOS spýta, či povoliť prichádzajúce sieťové pripojenia, daj **Povoliť**.
3. Otvorí sa prehliadač na `http://localhost:8787`. Okno Terminálu nechaj otvorené (vypnutie: zatvoriť alebo Ctrl+C).
   Kým aplikácia beží, Mac nezaspí.

Rozhranie otvoríš aj z iPadu alebo mobilu na tej istej sieti, adresu vypíše okno pri štarte.
Nastavenia (`config.json`), posledný stav (`state.json`), vlastné predvoľby (`presets.json`) a povolené zariadenia (`devices.json`) sa ukladajú na stále miesto v počítači, takže ich nájde aj každá nová verzia:

- **Mac**: `~/Library/Application Support/Pixel Engine` (vo Finderi Ísť → Ísť do priečinka…)
- **Windows**: `%APPDATA%\Pixel Engine` (zadaj do riadka adresy v Prieskumníkovi)

Presnú cestu vypíše okno pri štarte. Pri prvom spustení 0.7.0 sa nastavenia zo starého priečinka aplikácie skopírujú samy.

### Webový náhľad

`node tools/build-demo.js` vytvorí `dist/demo/` (nastavenia aj pult), ktorý sa otvorí v ľubovoľnom prehliadači aj na mobile.
Beží v ňom rovnaký engine, ale nič neposiela do siete.

### Zo zdrojákov

S nainštalovaným Node.js 18 alebo novším: `node server.js`. Balíky pre Windows a Mac zostaví
`tools/package.sh` (výstup v `dist/`).

## 2. Sieť

- Mac, Titan a LED noda musia byť v **rovnakej sieti a rozsahu IP** (napr. všetko `10.0.0.x` alebo `2.x.x.x`).
- Na karte **Sieť** zadaj **predvolenú IP nody**. Unicast je spoľahlivejší ako multicast.
  Prázdne pole = multicast (239.255.0.x), funguje len ak to sieť a noda podporujú.
- **Art-Net:** ak noda nevie sACN, na karte **Sieť** prepni **Protokol výstupu** na Art-Net. Predvolene je
  universe 1 = Art-Net 0 (tak to má väčšina nôd); ak noda čísluje od 1, zmeň **Číslovanie Art-Net**.
  Bez IP nody sa posiela broadcast.
- **Dve a viac nôd:** v tabuľke **Fixtures** (stránka Patch) zadaj pri svetlách druhej nody jej IP. Každá noda môže mať
  vlastné číslovanie universov (obe môžu začínať od 1).
- Ak má Mac viac sietí (Wi‑Fi + kábel), vyber v **Sieťové rozhranie** to káblové.

## 3. Titan

1. Nahraj hotovú fixtúru [`fixtures/Pixel_Engine_Pixel_Engine.d4`](fixtures/) (stiahneš ju aj v aplikácii
   na karte **Titan**, časť Personality pre Titan): skopíruj ju do priečinka s personalitami Titanu
   (zvyčajne `Documents\Titan\Personalities` alebo cez Fixture Exchange / User Personalities) a v Patch ju nájdeš
   pod výrobcom **Pixel Engine**. Prípadne si ju vytvor v Personality Builderi podľa tabuľky nižšie.
2. Patchni ju na **universe 9, adresa 1** (dá sa zmeniť na karte **Titan**).
3. V Titane nastav výstup universe 9 na **sACN** (alebo Art-Net a v aplikácii prepni protokol).
4. **Dôležité:** Titan nesmie posielať universy 1–8 na tú istú nodu, inak sa budú biť.
   Buď ich v Titane neposielaj, alebo nech aplikácia vyhrá prioritou (predvolene 150, Titan má zvyčajne 100),
   ak noda podporuje sACN prioritu.

Kontrola: v hornej lište svieti **Titan: xx pkt/s** zelenou. Pod nastaveniami vidíš „Prijaté universy na sieti“,
podľa toho zistíš, aké číslo universe Titan naozaj posiela (pri Art-Nete býva posun o 1).

### Fixtúry pre iné pulty

V priečinku [`fixtures/`](fixtures/) (a v aplikácii na karte **Titan**) sú hotové súbory pre 30-kanálovú fixtúru:

| Pult | Súbor | Import |
|---|---|---|
| Avolites Titan | `Pixel_Engine_Pixel_Engine.d4` | priečinok s personalitami, potom Patch |
| grandMA3 (a iné s GDTF) | `Pixel_Engine@Pixel_Engine@30ch.gdtf` | Patch, Import, súbor z USB (`gma3_library/fixturetypes`) |
| grandMA2 | `pixel_engine@pixel_engine@30ch.xml` | skopíruj do `gma2/library` na USB, v Patch: Import Fixture Type |
| QLC+ | `Pixel-Engine-Pixel-Engine.qxf` | Fixture Editor ho otvorí, alebo ho daj do priečinka používateľských fixtúr |
| ChamSys MagicQ | `Pixel_Engine@Pixel_Engine@30ch.gdtf` + `Pixel_Engine_MagicQ_rozsahy.csv` | GDTF vyber v File Manageri (Setup), MagicQ z neho spraví head; rozsahy doplníš v Head Editore cez Import Ranges |
| FreeStyler | `Pixel Engine.fxt` | skopíruj do priečinka `Fixtures` vo FreeStyleri, v Add Fixture ho nájdeš pod Pixel Engine |
| Sunlite a iné | `Pixel_Engine_kanaly.csv` | tabuľka kanálov a hodnôt na vytvorenie fixtúry v ich editore |

Súbory generuje `node tools/fixtures.js`. Na reálnom pulte ich over pred show.

## 4. Kanály (personality)

| Ch | Funkcia | Rozsah |
|---:|---|---|
| 1 | Dimmer | 0–255 |
| 2 | Master R | 0–255 |
| 3 | Master G | 0–255 |
| 4 | Master B | 0–255 |
| 5 | Master W | 0–255 |
| 6 | Strobo celé | 0 vyp., 1–255 = 1–19 Hz |
| 7 | Efekt | 0–15 Chase, 16–31 Vlna, 32–47 Dúha, 48–63 Iskry, 64–79 Oheň, 80–95 Meteor, 96–111 Bloky, 112–127 Plazma, 128–143 Prelínanie, 144–159 Padajúca hviezda, 160–175 Hviezdny dážď, 176–191 Pulz, 192–207 Náhodné farby, 208–223 Kométa, 224–239 Sneženie, 240–255 Girlanda. So sadou 2 (kanál 28): 0–15 Trblietanie, 16–31 Prechod, 32–47 Napĺňanie, 48–63 Adventné sviece, 64–79 Napĺňanie v pohybe, 80–95 Po častiach |
| 8 | Tempo | 0–255 = 10–240 BPM (1 cyklus = 1 takt) |
| 9 | Veľkosť | 0–255 |
| 10 | Fáza medzi skupinami | 0–255 = 0–360° |
| 11 | Smer | 0–63 zľava, 64–127 sprava, 128–191 od stredu, 192–255 do stredu |
| 12 | Wings | 0–255 = 1–8 (po 32) |
| 13 | Blocks | 0–255 = 1–32 px |
| 14–16 | Farba 1 R, G, B | 0–255 |
| 17–19 | Farba 2 R, G, B | 0–255 |
| 20 | Iskry navrch (W) | 0–255 |
| 21 | W z farby | 0–255, biela časť farby ide do W |
| 22 | Blinder | 0–255, W na všetkých pixeloch |
| 23 | W strobo režim | 0–50 vyp., 51–101 sync, 102–152 random pixely, 153–203 random segmenty, 204–255 random lišty |
| 24 | W strobo rýchlosť | 0–255 = 1–25 Hz |
| 25 | W strobo intenzita | 0–255 |
| 26 | W random hustota | 0–255 |
| 27 | Zdroj | 0–63 podľa stĺpca Zdroj v Patchi, 64–127 všetko Efekt, 128–191 všetko Titan, 192–255 všetko Mix |
| 28 | Efekt sada | 0–127 sada 1, 128–255 sada 2 (iné efekty na tých istých hodnotách kanála 7) |
| 29 | Sviece popri efekte | 0 vyp., 1–63 1 svieca, 64–127 2, 128–191 3, 192–255 4 |
| 30 | Sviece jas | 0–255 (10–20 % je asi 25–50) |

**Efekty sady 2:** **Trblietanie** (body farby 1 sa pomaly rozsvietia a zhasnú na farbe 2, veľkosť = hustota),
**Prechod** (stojaci prechod farby 1 do farby 2, veľkosť = šírka prechodu), **Napĺňanie** (farba 1 svieti po úroveň
danú veľkosťou, so smerom „od stredu“ sa rozbieha do strán) a **Adventné sviece** (4 časti: fialová, tyrkysová,
oranžová, červená; veľkosť = počet horiacich 1–4, fáza = chvenie plameňa) a **Napĺňanie v pohybe** (farba 1 sa
plynulo naplní po úroveň danú veľkosťou a zase stiahne, 1 cyklus = 1 takt) a **Po častiach** (dĺžka sa rozdelí
na 2–12 častí podľa veľkosti a časti preblikujú jedna po druhej; so smerom od stredu idú od stredu po kraj, 1 kolo = 1 takt).

**Sviece popri efekte (kanály 29 a 30):** adventné sviece jemne svietia cez akýkoľvek efekt (svieti svetlejšie z oboch).
Pixeline sa rozdelí na 4 časti ako pri efekte Adventné sviece. Na mobilnom pulte sú v záložke **Auto a tempo**
(počet sviec a jas sviec). Predvoľby ich nemenia, takže sviece ostanú svietiť aj pri zmene predvoľby.

**Kanál 27 (od verzie 1.2):** ak máš v Titane ešte starú 26-kanálovú fixtúru, nahraj novú. Kým to neurobíš,
kanál 27 číta to, čo je v Titane patchnuté hneď za ňou (ak tam nič nie je, je 0 = podľa Patchu).

Tip: v Titane si sprav palety na efekty a W strobo režimy, mastre R G B W a Blinder daj na fadery,
Blinder aj na flash tlačidlo.

### Capture a iné vizualizéry

- **Titan a Capture spolu**: ak Titan posiela pixely na tie isté universy ako Pixel Engine, Capture ich zmieša.
  V Titane patchni svetlá (aj K10) o 100 universov vyššie a na karte **Titan** daj „Pixely z Titanu: posun universe“ = 100.
  Riadiacu fixtúru daj na universe, kde nie sú žiadne fixtures. Aplikácia na oba prípady upozorní hore.
- Sieť 2.x.x.x s maskou 255.0.0.0 funguje: sACN ide multicastom, Art-Net broadcastom na 2.255.255.255. Ak má počítač
  viac sieťových kariet, na karte **Sieť** vyber v „Sieťové rozhranie“ kartu s adresou 2.x.x.x.

- **Capture na tom istom počítači**: nechaj IP nody prázdnu (multicast). V Capture zapni sACN, pridaj universy svetiel
  a vyber **tú istú sieťovú kartu**, cez ktorú Pixel Engine posiela (karta **Sieť** → Sieťové rozhranie; ak je
  „Automaticky“, je to karta s predvolenou trasou, zvyčajne Wi-Fi alebo Ethernet, nie vEthernet/WSL).
- **Capture na inom počítači** alebo sieť, ktorá multicast neprepúšťa (napr. hotspot z mobilu): do poľa
  **Kópia výstupu** na karte **Sieť** napíš IP počítača s Capture. Pixel Engine mu pošle kópiu všetkých universov unicastom
  (aj keď ide výstup na nodu). Viac počítačov oddeľ čiarkou.

## 5. Bez Titanu: ovládací pult (Live)

Tlačidlo **Ovládací pult** v hlavičke, alebo adresa `/live` (napr. `http://192.168.1.20:8787/live` z iPadu).

- **Predvoľby ako veľké tlačidlá**: ťuknutie spustí predvoľbu s **prelínaním** (0–8 s, výber hore).
- **Tap** tempo a **Zámok** tempa: kým je zámok zapnutý, predvoľby nemenia tempo (Tap ho zapne sám).
- **Auto**: strieda vybrané predvoľby každý 1–32 taktov podľa tempa, po poradí alebo **Náhodne**.
  Predvoľby do Auto vyberieš tlačidlom **Vybrať do Auto** (zelené A). **Ďalšia** prepne hneď.
- **Blinder, Strobo, W strobo**: svieti, kým držíš (aj viac prstami naraz). Na klávesnici B, S, W, tempo T.
  Ak iPad stratí spojenie počas držania, efekt sa po 1,5 s sám vypne.
- **Blackout** zhasne výstup (aj keď ovláda Titan).
- Fadery Dimmer, Veľkosť, Fáza a mastre R G B W, rýchle farby pre farbu 1 a 2.
- Keď ovláda Titan, pult to ukáže. Ťuknutie na predvoľbu, fader alebo **Prevziať ovládanie** prepne na vlastné ovládanie.

Na **mobile** sa pult prispôsobí: Blinder, Strobo a W strobo sú stále dole, pod nimi záložky Predvoľby,
Fadery a farby, Auto a tempo. Hore vidíš, ktorá predvoľba práve beží.

Aplikácia si pamätá posledný stav (`state.json`) aj zdroj ovládania, takže po reštarte svieti tak, ako svietila.
Ak ju chceš používať len bez Titanu, prepni raz hore na **Manuál** a zostane tak.

## 6. Ovládanie z iPadu alebo mobilu

**Tempo z hudby:** na pulte v počítači s aplikáciou (http://localhost:8787/live, Chrome alebo Edge) vyber
**tempo: mikrofón** alebo **tempo: MIDI clock**. Mikrofón počúva basové údery, MIDI clock berie tempo z DJ
softvéru alebo controllera. Tempo platí aj vtedy, keď ovláda Titan. Na mobile cez IP adresu to prehliadač
nedovolí (mikrofón a MIDI fungujú len na localhost). **Tap** prepne späť na ručné tempo.

**Obľúbené:** na pulte klikni **Upraviť ★** a ťukni na predvoľby, ktoré chceš mať po ruke. Obľúbené sú vždy prvé
a tlačidlo **★ Obľúbené** ukáže len ich. Platia pre všetky zariadenia naraz.

1. iPad pripoj na **tú istú sieť** ako počítač s aplikáciou (rovnaká Wi‑Fi alebo router).
2. Na počítači v aplikácii nájdeš panel **Ovládanie z iPadu alebo mobilu** s adresou
   (napr. `http://192.168.1.20:8787`) a QR kódom. Naskenuj ho fotoaparátom iPadu alebo zadaj adresu v Safari.
3. iPad ukáže **Požiadať o prístup**. Na počítači vyskočí hore lišta **„iPad chce ovládať aplikáciu“** → **Povoliť**.
   Lišta sa ukáže v nastaveniach aj na ovládacom pulte (`/live`), ak je otvorený na počítači.
4. iPad sa sám prepne do aplikácie. Nabudúce už povolenie netreba, iPad si ho pamätá.

- Zariadenia sa povoľujú a odoberajú **len na počítači**, kde aplikácia beží (zoznam v tom istom paneli).
  Odobraté zariadenie sa hneď odpojí.
- V Safari cez **Zdieľať → Pridať na plochu** bude mať Pixel Engine na iPade vlastnú ikonu na celú obrazovku.
- Ak sa stránka na mobile **vôbec nenačíta**:
  - mobil musí byť na **tej istej Wi‑Fi** ako počítač: nie na mobilných dátach, nie na sieti pre hostí
    (tie často zakazujú spojenie medzi zariadeniami),
  - adresa musí byť tá z panelu na počítači (napr. `http://192.168.1.20:8787`), nie `localhost`.
    Ak port 8787 používa iný program, aplikácia beží na 8788 alebo ďalšom a okno to pri štarte vypíše,
  - **Mac**: Nastavenia systému → Sieť → Firewall. Ak je zapnutý, v Možnostiach povoľ prichádzajúce
    spojenia pre `node` (alebo firewall vypni). Pri prvom spustení sa Mac pýta, klikni **Povoliť**,
  - **Windows**: pri prvom spustení klikni v okne firewallu **Povoliť prístup**. Ak si to zamietol:
    Zabezpečenie Windows → Brána firewall → Povoliť aplikáciu → `node.exe` zaškrtni **Súkromná**,
    a sieť nastav ako **Súkromnú** (Nastavenia → Sieť → vlastnosti Wi‑Fi).
- Ak mobil ukazuje **„Čakám na povolenie“**, povoľ ho na počítači v aplikácii (nastavenia alebo pult).
- Povoľovanie sa dá vypnúť (zaškrtávatko v paneli), potom môže ovládať ktokoľvek v sieti. Neodporúča sa.
- Povolené zariadenia sú v `devices.json`.

## 7. Svetlá (patch) a rozloženie

Hore prepni na kartu **Svetlá**. Postup je v troch krokoch: **1 Pridať svetlá** (rýchlo alebo v tvare), **2 Zoznam svetiel**, **3 Rozloženie**. Tam nastavuješ, aké svetlá máš:

- **Rýchly patch**: vyber typ, počet kusov, prvý universe a adresu (prípadne koľko kusov na universe a rozloženie)
  a klikni **Nastaviť všetky**. Adresy idú za sebou, plný universe pokračuje na ďalšom a universe vstupu z Titanu
  sa preskočí.
- **Viac nôd**: v rýchlom patchi nastav prvú nodu, potom zmeň IP nody, universe a počet a daj **Pridať k existujúcim**.
  IP nody môže byť aj s vlastným portom, napr. `10.0.0.51:5569` (sACN aj Art-Net).
- **Rozložiť časť fixtures**: vyber čísla (napr. `1-8`, `9-16`) a tvar: čiara, čiara striedavo vyššie/nižšie, stĺpec,
  zvislo vedľa seba, po 2 na stojanoch (aj striedavo vyššie/nižšie) alebo vejár. Ostatné fixtures sa nepohnú.
- **Fixtures**: tabuľka, kde každé svetlo upravíš ručne (typ, IP, universe, adresa, skupina, otočenie).
- Nižšie je **Zostava svetiel**, **Uložené rozloženia** a **Vlastné typy svetiel**.

### Efekt a zdroj pre každé svetlo

V tabuľke **Fixtures** sú dva stĺpce, ktoré platia pre celú spojenú skupinu:

- **Efekt**: `hlavný` alebo konkrétna predvoľba. Takto môže mať každá skupina iný efekt, dimmer, mastre
  farieb a tempo ostávajú spoločné.
- **Zdroj**: `Efekt` = svetlo riadi Pixel Engine, `Titan` = pixely z Titanu idú cez Pixel Engine na nodu,
  `Mix` = svetlejšie z oboch (HTP). Pre Titan a Mix nastav v Titane výstup universa svetla na **IP počítača**
  s Pixel Engine (nie priamo na nodu). Ak Titan čísluje inak, nastav **Pixely z Titanu: posun universe**
  na karte **Titan**. Náhľad pri zdroji Titan a Mix ukazuje presne to, čo ide na nodu.

### Úprava rozloženia v náhľade

Náhľad hore je zároveň editor. Klikni **Upraviť rozloženie**:

- **Ťahaj** lištu myšou, **Shift + ťahanie** posúva celú skupinu.
- Vybranú lištu **otáčaš** o 15° alebo 90°, **Otočiť smer dát** = pixel 1 je na druhom konci
  (červená šípka ukazuje, kde je pixel 1).
- **Spojiť po 1/2/3/4/Všetky**: lišty sa spoja do jednej dlhej línie, efekt prejde plynulo cez všetky.
  Rovnaké číslo **skupiny** v tabuľke = spojené, v poradí tabuľky.
- **Uložiť do tvaru**: pod sebou, zvislo, jedna čiara, had, dva stĺpce, vejár, hviezda.
- **Efekt beží**:
  - *Po skupinách líšt*: efekt beží po každej skupine, fáza posúva skupiny voči sebe.
  - *Priestor vodorovne / zvislo / od stredu*: efekt ide cez celé rozloženie podľa polohy pixelov,
    napríklad vejár alebo hviezda potom svieti ako jeden obraz.

V tabuľke **Lišty** nastavíš pre každú lištu IP nody, universe, štartovaciu adresu, počet pixelov,
skupinu a uhol. Viac krátkych líšt sa zmestí do jedného universe cez rôzne adresy. Zmeny sa ukladajú hneď.

### Zostava svetiel

Panel **Zostava svetiel** poskladá celé rozloženie naraz:

1. Vyber **typ** (napr. PXE 480), **počet svetiel** a **tvar**: mriežka, vejár, hviezda, jedna čiara alebo had.
2. **Na jeden lúč / stĺpec**: koľko svetiel ide za sebou v jednom lúči vejára, alebo nad sebou v stĺpci mriežky.
   Napríklad 16 PXE po 2 = vejár s 8 lúčmi, v mriežke 8 dvojíc nad sebou.
3. V mriežke svetiel ťuknutím **otočíš** svetlo o 180° (šípka ukazuje smer dát od pixelu 1).
   Hromadne: každý druhý rad, každý druhý stĺpec, všetky.
4. Zadaj IP nody a prvý universe. Počet svetiel na universe sa dopočíta (PXE: 2, adresy 1 a 257).
5. **Vytvoriť zostavu** nahradí lišty v tabuľke. Potom ich skontroluj tlačidlami **Nájsť** a **Test**.

**Uložené rozloženia**: hotové rozloženie ulož pod menom (napr. „Klub 16× PXE“) a neskôr ho jedným klikom načítaj.

Tlačidlá pri každom svetle:
- **Nájsť**: svetlo bliká na bielo, všetky ostatné zhasnú.
- **Test**: pixel 1 v dátach je červený, posledný modrý a zelený bod beží v smere dát. Ak je červený
  na nesprávnom konci, zaškrtni **Otočiť dáta**. Ak svieti iné svetlo, nesedí universe alebo adresa.
- Ďalšie ťuknutie alebo po minúte sa vráti normálny výstup.

### Fixtures PXE 480 (Ding Yang)

V stĺpci **Typ** vyber **PXE 480 (256 DMX)** a fixture prepni do režimu **256 DMX**. Zaberá 256 kanálov:
RGB 1–64 na kanáloch 1–192 (R, G, B), White 1–64 na kanáloch 193–256. Do jedného universe sa zmestia
dve PXE (adresy 1 a 257). Biele segmenty sú v strede zľava doprava, RGB bunky nad a pod nimi
(spodný rad zľava RGB 1–32, horný rad zľava RGB 64–33), každá RGB bunka svieti nad dvomi segmentmi.
Efekt sa počíta po 64 bielych segmentoch, takže PXE môžeš spájať do skupín s inými lištami ako obyčajnú lištu.

### Light4Me Wash Aura RGB

V stĺpci **Typ** vyber **Wash Aura RGB (94 DMX)** a svetlo prepni do režimu **94 DMX**. Cell 1–30 sú na kanáloch
1–90 (R, G, B) v jednom rade, kanály 91–94 posiela aplikácia ako 0, rovnako ako Titan s personality, ktorá ich nemá.
Ďalšie svetlo v tom istom universe daj na adresu o 94 vyššie (1, 95, 189, …, najviac 5 v jednom universe).
Ak efekt ide opačným smerom, zaškrtni **Otočiť dáta**.

### Clay Paky B-EYE K10 (pixel mód)

Svetlo prepni v menu (CHANNEL MODE) na **Extended** alebo **Extended RGBW** a v stĺpci **Typ** vyber rovnaký režim:

| Typ | Kanálov | Riadiace kanály | Pixely |
|---|---:|---|---|
| B-EYE K10 Extended | 78 | 1–21 | 22–78, 19 LED × RGB |
| B-EYE K10 Extended RGBW | 97 | 1–21 | 22–97, 19 LED × RGBW |
| B-EYE K10 Easy Extended | 77 | 1–20 | 21–77, 19 LED × RGB |
| B-EYE K10 Easy Extended RGBW | 96 | 1–20 | 21–96, 19 LED × RGBW |

- LED 1 je v strede, 2–7 vnútorný kruh, 8–19 vonkajší. V náhľade sa K10 kreslí ako kruh s LED na skutočných miestach.
  Pre efekty má K10 **3 bunky: stred, vnútorný a vonkajší kruh**, takže chase, vlna, bloky a skener idú po kruhoch
  (zo stredu von, s **Otočiť dáta** zvonku dnu) a cez viac K10 v skupine plynulo pokračujú. Iskry, trblietanie a
  sneženie sú po jednotlivých LED. Pri mapovaní podľa X, Y alebo radiálne sa počíta so skutočnou polohou LED.
- Poradie LED v kruhoch je podľa obrázka v manuáli približné (začína hore, ide v smere hodín); over na svetle.
- **Pan, tilt, zoom a ostatné riadiace kanály ovláda Titan**: v Titane patchni K10 v rovnakom režime na rovnaký
  universe a adresu a posielaj ho na počítač s Pixel Engine. Pixel Engine z neho berie riadiace kanály a doplní pixely.
  Bez signálu z Titanu hlavica drží poslednú polohu.
- Strobe (kanál 11) drží Pixel Engine na 255 (open) a Dimmer (12) na 255, jas ide z Dimmera Pixel Engine.
- Over pred show: tabuľky sú z Clay Paky User Guide, na reálnom svetle zatiaľ neodskúšané.

### 960 LED Moving Head Strobe (52 DMX)

Svetlo prepni na **52 Channel mode** a v stĺpci **Typ** vyber **960 LED Moving Head Strobe (52 DMX)**.

- Kanály 1–3 (Tilt, Tilt fine, Tilt speed) **ovláda Titan**: patchni svetlo v Titane v 52-kanálovom móde na rovnaký
  universe a adresu a posielaj ho na počítač s Pixel Engine. Bez signálu z Titanu hlavica drží poslednú polohu.
- Kanály 4–39: 12 RGB polí, Pixel Engine ich berie ako mriežku 6 × 2 (1–6 horný rad, 7–12 dolný, zľava doprava).
  Efekty idú po stĺpcoch, oba rady rovnako; iskry a trblietanie sú po poliach.
- Kanály 40–51: biely pás v strede, 12 segmentov. Ide doň W z efektu (iskry, W strobo, blinder, W z farby).
- Kanál 52 (Reset) ostáva 0.
- Poradie polí v mriežke nie je v manuáli, over ho testom svetla na karte Svetlá (pixel 1 červený, posledný modrý).
  Ak ide zle, napíš, upravím ho.

### Vlastné typy svetiel

Ak tvoje svetlo nie je v zozname, pridaj ho na karte **Svetlá** v časti **Pokročilé: vlastné typy svetiel**:

- **Pixely**: koľko pixelov (buniek) svetlo má.
- **Farby**: poradie kanálov jedného pixelu, napr. `RGB`, `GRB`, `RGBW`, `GRBW`.
- **Prvý pixel na kanáli**: ak má svetlo pred pixelmi napr. dimmer a strobo, prvý pixel začína na kanáli 3.
- **Kanálov spolu**: celková dĺžka režimu, aby sa ďalšie svetlo neprekrývalo.
- **Pevné kanály**: hodnoty, ktoré sa posielajú stále, napr. `1=255, 2=0` (dimmer naplno, strobo vypnuté).

Po uložení typ vyberieš v tabuľke Lišty aj v Zostave svetiel.

## 8. Predvoľby

27 vstavaných predvolieb so živým náhľadom (kométa, padajúca hviezda, hviezdny dážď, dúha, oheň, W strobo…). Predvoľba
mení len efekt a farby, dimmer, mastre R G B W a blinder nechá tak. Klik na predvoľbu prepne do Manuálu.

**Vlastné predvoľby:** nastav efekt (fadermi alebo z Titanu), napíš názov a **Uložiť aktuálny stav**.
Ukladajú sa do `presets.json`. Hodnoty faderov po výbere predvoľby môžeš prepísať do paliet v Titane.

## 9. Manuálny režim

Prepínač **Manuál** v hornej lište: fadery v aplikácii ovládajú výstup priamo, Titan sa ignoruje.
Hodí sa na test lišt a nody bez pultu. Pri prepnutí sa prevezmú aktuálne hodnoty z Titanu.

## Nastavenia

### Záloha

Na karte **Sieť** klikni **Stiahnuť zálohu**: dostaneš súbor `pixel-engine-zaloha-<dátum>.json` so všetkým
(patch, rozloženia, vlastné typy, nastavenia, vlastné predvoľby). **Obnoviť zo zálohy** ho načíta späť, aj na inom počítači.

Ukladajú sa do `config.json` (konfigurácia z verzie 0.1.0 sa prevedie sama) v priečinku nastavení (pozri vyššie). Poradie farieb (napr. `GRBW`) zmeň, ak noda alebo pásik
má iné poradie. Gamma 2.0–2.2 dáva jemnejšie dobehy pri nízkych úrovniach.

## Test

`node test.js` pošle na localhost riadiace sACN a overí, že vyjde všetkých 8 universov.

## Verzie

Verzie sa číslujú `hlavná.vedľajšia.oprava` a v gite sú označené tagom (`v0.2.0`).
Pri zmene rozsahov kanálov (personality) sa zvyšuje vedľajšie číslo a zmena je vypísaná v CHANGELOG.
