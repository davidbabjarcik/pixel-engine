'use strict';
// Vygeneruje riadiacu fixture Pixel Engine (30 kanálov) pre pulty: Avolites .d4, grandMA2 .xml, GDTF (grandMA3 a iné), QLC+ .qxf.
// Zdroj kanálov je engine.js, takže po zmene personality stačí spustiť znova: node tools/fixtures.js  → priečinok fixtures/
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = require('../engine');
const VERSION = require('../package.json').version;
const OUT = path.join(__dirname, '..', 'fixtures');

const MAKER = 'Pixel Engine', NAME = 'Pixel Engine', SHORT = 'PixelEng', MODE = `${E.CHANNELS.length}ch`;
const FX_EN = ['Chase', 'Wave', 'Rainbow', 'Sparkle', 'Fire', 'Meteor', 'Blocks', 'Plasma', 'Crossfade',
  'Shooting star', 'Star rain', 'Pulse', 'Random colours', 'Comet', 'Snowfall', 'Garland',
  'Twinkle', 'Gradient', 'Fill', 'Advent candles', 'Moving fill', 'Steps'];
const FX_SET = FX_EN.slice(0, 16).map((f, i) => FX_EN[i + 16] ? f + ' / ' + FX_EN[i + 16] : f); // sada 1 / sada 2
const DIR_EN = ['Left to right', 'Right to left', 'Centre out', 'Outside in'];
const WSM_EN = ['Off', 'Sync', 'Random pixels', 'Random segments', 'Random bars'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const uuid = seed => { const h = crypto.createHash('sha1').update('pixel-engine:' + seed).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

// Popis každého kanála pre všetky formáty. sets = pomenované rozsahy [od, do, názov]
const ranges = (names, step, last) => names.map((n, i) => [i * step, i === names.length - 1 ? 255 : (last ? Math.min(255, i * step + step - 1) : i * step + step - 1), n]);
const SPEC = {
  dim: { en: 'Dimmer', grp: 'I', d4: 'Dimmer', wheel: 1, ma: ['DIM', 'DIMMER', 'DIMMER'], gdtf: 'Dimmer', geo: 'Base', qlc: ['Intensity', 'IntensityDimmer'] },
  mR: { en: 'Master Red', grp: 'C', d4: 'Red', wheel: 10, ma: ['COLORRGB1', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_R', geo: 'Base', qlc: ['Intensity', 'IntensityRed'] },
  mG: { en: 'Master Green', grp: 'C', d4: 'Green', wheel: 11, ma: ['COLORRGB2', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_G', geo: 'Base', qlc: ['Intensity', 'IntensityGreen'] },
  mB: { en: 'Master Blue', grp: 'C', d4: 'Blue', wheel: 12, ma: ['COLORRGB3', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_B', geo: 'Base', qlc: ['Intensity', 'IntensityBlue'] },
  mW: { en: 'Master White', grp: 'C', d4: 'White', wheel: 40, ma: ['COLORRGB5', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_W', geo: 'Base', qlc: ['Intensity', 'IntensityWhite'] },
  strobe: { en: 'Strobe', grp: 'I', d4: 'Shutter', wheel: 5, ma: ['SHUTTER', 'SHUTTER', 'BEAM'], gdtf: 'Shutter1Strobe', geo: 'Base', qlc: ['Shutter'], sets: [[0, 0, 'Off'], [1, 255, 'Strobe 1-19 Hz']] },
  fx: { en: 'Effect', grp: 'E', d4: 'Effect', wheel: 22, ma: ['EFFECT', 'CONTROL', 'CONTROL'], gdtf: 'Effects1', geo: 'Base', qlc: ['Effect'], sets: ranges(FX_SET, E.SLOT) },
  bpm: { en: 'Tempo', grp: 'E', d4: 'Effect_Speed', wheel: 23, ma: ['EFFECTRATE', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Rate', geo: 'Base', qlc: ['Speed'], sets: [[0, 255, '10-240 BPM']] },
  size: { en: 'Size', grp: 'E', d4: 'Effect_Size', wheel: 24, ma: ['EFFECTSIZE', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Adjust1', geo: 'Base', qlc: ['Effect'] },
  phase: { en: 'Phase', grp: 'E', d4: 'Effect_Phase', wheel: 25, ma: ['EFFECTPHASE', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Adjust2', geo: 'Base', qlc: ['Effect'], sets: [[0, 255, '0-360 deg']] },
  dir: { en: 'Direction', grp: 'E', d4: 'Effect_Direction', wheel: 26, ma: ['EFFECTDIR', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Adjust3', geo: 'Base', qlc: ['Effect'], sets: ranges(DIR_EN, 64) },
  wings: { en: 'Wings', grp: 'E', d4: 'Effect_Wings', wheel: 27, ma: ['EFFECTWINGS', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Adjust4', geo: 'Base', qlc: ['Effect'], sets: ranges(['1', '2', '3', '4', '5', '6', '7', '8'], 32) },
  blocks: { en: 'Blocks', grp: 'E', d4: 'Effect_Blocks', wheel: 28, ma: ['EFFECTBLOCKS', 'CONTROL', 'CONTROL'], gdtf: 'Effects1Adjust5', geo: 'Base', qlc: ['Effect'], sets: [[0, 255, '1-32 px']] },
  c1r: { en: 'Colour 1 Red', grp: 'C', d4: 'Red1', wheel: 13, ma: ['COLOR1R', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_R', geo: 'Colour1', qlc: ['Intensity', 'IntensityRed'] },
  c1g: { en: 'Colour 1 Green', grp: 'C', d4: 'Green1', wheel: 14, ma: ['COLOR1G', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_G', geo: 'Colour1', qlc: ['Intensity', 'IntensityGreen'] },
  c1b: { en: 'Colour 1 Blue', grp: 'C', d4: 'Blue1', wheel: 15, ma: ['COLOR1B', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_B', geo: 'Colour1', qlc: ['Intensity', 'IntensityBlue'] },
  c2r: { en: 'Colour 2 Red', grp: 'C', d4: 'Red2', wheel: 16, ma: ['COLOR2R', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_R', geo: 'Colour2', qlc: ['Intensity', 'IntensityRed'] },
  c2g: { en: 'Colour 2 Green', grp: 'C', d4: 'Green2', wheel: 17, ma: ['COLOR2G', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_G', geo: 'Colour2', qlc: ['Intensity', 'IntensityGreen'] },
  c2b: { en: 'Colour 2 Blue', grp: 'C', d4: 'Blue2', wheel: 18, ma: ['COLOR2B', 'COLORRGB', 'COLOR'], gdtf: 'ColorAdd_B', geo: 'Colour2', qlc: ['Intensity', 'IntensityBlue'] },
  spark: { en: 'Sparkle W', grp: 'E', d4: 'Sparkle', wheel: 29, ma: ['SPARKLE', 'CONTROL', 'CONTROL'], gdtf: 'Effects2', geo: 'Base', qlc: ['Effect'] },
  wx: { en: 'White from colour', grp: 'C', d4: 'White_From_Colour', wheel: 41, ma: ['WFROMCOLOR', 'COLORRGB', 'COLOR'], gdtf: 'Effects2Adjust1', geo: 'Base', qlc: ['Effect'] },
  blind: { en: 'Blinder', grp: 'I', d4: 'Blinder', wheel: 2, ma: ['BLINDER', 'DIMMER', 'DIMMER'], gdtf: 'Dimmer', geo: 'Blinder', qlc: ['Intensity', 'IntensityWhite'] },
  wsm: { en: 'W strobe mode', grp: 'E', d4: 'W_Strobe_Mode', wheel: 30, ma: ['WSTROBEMODE', 'CONTROL', 'CONTROL'], gdtf: 'Effects3', geo: 'Base', qlc: ['Effect'], sets: WSM_EN.map((n, i) => [i * 51, i === 4 ? 255 : i * 51 + 50, n]) },
  wsr: { en: 'W strobe speed', grp: 'E', d4: 'W_Strobe_Speed', wheel: 31, ma: ['WSTROBESPEED', 'CONTROL', 'CONTROL'], gdtf: 'Effects3Rate', geo: 'Base', qlc: ['Speed'], sets: [[0, 255, '1-25 Hz']] },
  wsi: { en: 'W strobe intensity', grp: 'E', d4: 'W_Strobe_Intensity', wheel: 32, ma: ['WSTROBEINT', 'CONTROL', 'CONTROL'], gdtf: 'Effects3Adjust1', geo: 'Base', qlc: ['Effect'] },
  src: { en: 'Source', grp: 'E', d4: 'Source', wheel: 34, ma: ['SOURCE', 'CONTROL', 'CONTROL'], gdtf: 'Effects4', geo: 'Base', qlc: ['Effect'], sets: [[0, 63, 'Per patch'], [64, 127, 'All effect'], [128, 191, 'All Titan'], [192, 255, 'All mix']] },
  bank: { en: 'Effect set', grp: 'E', d4: 'Effect_Set', wheel: 35, ma: ['EFFECTSET', 'CONTROL', 'CONTROL'], gdtf: 'Effects5', geo: 'Base', qlc: ['Effect'], sets: [[0, 127, 'Set 1'], [128, 255, 'Set 2']] },
  cn: { en: 'Candles over effect', grp: 'E', d4: 'Candles', wheel: 36, ma: ['CANDLES', 'CONTROL', 'CONTROL'], gdtf: 'Effects6', geo: 'Base', qlc: ['Effect'], sets: [[0, 0, 'Off'], [1, 63, '1 candle'], [64, 127, '2 candles'], [128, 191, '3 candles'], [192, 255, '4 candles']] },
  cj: { en: 'Candles level', grp: 'E', d4: 'Candles_Level', wheel: 37, ma: ['CANDLESLEVEL', 'CONTROL', 'CONTROL'], gdtf: 'Effects6Adjust1', geo: 'Base', qlc: ['Effect'] },
  wsd: { en: 'W random density', grp: 'E', d4: 'W_Random_Density', wheel: 33, ma: ['WRANDOMDENS', 'CONTROL', 'CONTROL'], gdtf: 'Effects3Adjust2', geo: 'Base', qlc: ['Effect'] },
};
const CH = E.CHANNELS.map((c, i) => {
  const s = SPEC[c.k];
  if (!s) throw new Error('Chýba popis kanála ' + c.k + ' v tools/fixtures.js');
  return { ...s, k: c.k, n: i + 1, def: c.d, sets: s.sets || [[0, 255, s.en]] };
});

// ---------- Avolites Titan (.d4) ----------
function d4() {
  const pct = `'%.1f%%',0.0~100.0`;
  const attr = c => {
    const named = c.sets.length > 1 || c.sets[0][2] !== c.en;
    const fns = named
      ? c.sets.map(([a, b, n], i) => `      <Function ID="${i + 1}" Name="${esc(n)}" Display="'${esc(n)}'" Dmx="${a}~${b}" />`).join('\n')
      : `      <Function ID="1" Name="${esc(c.en)}" Display="${pct}" Dmx="0~255" />`;
    const on = named ? '1' : '1:' + Math.round(c.def / 2.55);
    return `    <Attribute ID="${c.d4}" Name="${esc(c.en)}" Description="" Group="${c.grp}">
      <Locate Locate="${on}" PowerOn="${on}" />
${fns}
    </Attribute>`;
  };
  return `<?xml version="1.0" encoding="utf-8"?>
<Fixture Name="${NAME}" ShortName="${SHORT}" Company="${MAKER}" Version="1">
  <History Date="${(d => [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100].map(x => String(x).padStart(2, '0')).join('-'))(new Date())}" Author="Pixel Engine ${VERSION}" Comment="Riadiaca fixture Pixel Engine, ${CH.length} kanalov" Version="1" />
  <Manual Filename="" Summary="" />
  <Control>
${CH.map(attr).join('\n')}
  </Control>
  <Mode Name="${MODE}" Channels="${CH.length}" Id="${uuid('d4-mode')}">
    <Import PearlRef="" DiamondRef="" WysiwygRef="" />
    <Physical>
      <Bulb Type="LED" Lumens="" ColourTemp="" />
      <Lens Name="" Degrees="" />
      <Weight Kg="" />
      <Size Height="" Width="" Depth="" />
      <Focus Type="Fixed" PanMax="0" TiltMax="0" PanMaxSpeed="0" TiltMaxSpeed="0" />
    </Physical>
    <Include>
${CH.map(c => `      <Attribute ID="${c.d4}" ChannelOffset="${c.n}" Wheel="${c.wheel}" />`).join('\n')}
    </Include>
  </Mode>
</Fixture>
`;
}

// ---------- grandMA2 (.xml, import cez Fixture Types / príkaz Import) ----------
function ma2() {
  const ct = (c, i) => {
    const [attr, feat, pre] = c.ma, user = esc(c.en);
    const sets = c.sets.length > 1 || c.sets[0][2] !== c.en
      ? '\n' + c.sets.map(([a, b, n], j) => `\t\t\t\t\t\t<ChannelSet index="${j}" name="${esc(n)}" from_dmx="${a}" to_dmx="${b}" />`).join('\n') + '\n\t\t\t\t\t' : '';
    return `\t\t\t\t<ChannelType index="${i}" attribute="${attr}" feature="${feat}" preset="${pre}" coarse="${c.n}" default="${c.def}">
\t\t\t\t\t<ChannelFunction index="0" name="${user}" from="0" to="100" min_dmx_24="0" max_dmx_24="16777215" subattribute="${attr}" subattribute_user_name="${user}" attribute="${attr}" attribute_user_name="${user}" feature="${feat}" preset="${pre}">${sets}</ChannelFunction>
\t\t\t\t</ChannelType>`;
  };
  return `﻿<?xml version="1.0" encoding="utf-8"?>
<MA xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://schemas.malighting.de/grandma2/xml/MA" xsi:schemaLocation="http://schemas.malighting.de/grandma2/xml/MA http://schemas.malighting.de/grandma2/xml/3.4.0/MA.xsd" major_vers="3" minor_vers="4" stream_vers="0">
\t<Info datetime="${new Date().toISOString().slice(0, 19)}" showfile="None" />
\t<FixtureType name="${NAME}" mode="${MODE}">
\t\t<short_name>${SHORT}</short_name>
\t\t<manufacturer>${MAKER}</manufacturer>
\t\t<short_manufacturer>${SHORT}</short_manufacturer>
\t\t<Modules index="0">
\t\t\t<Module index="0" class="None" beamtype="Wash" beam_angle="25" beam_intensity="10000">
${CH.map(ct).join('\n')}
\t\t\t</Module>
\t\t</Modules>
\t\t<Instances index="1">
\t\t\t<Instance index="0" module_index="0" />
\t\t</Instances>
\t\t<Wheels index="2" />
\t\t<VirtualFunctionBlocks index="3" />
\t</FixtureType>
</MA>
`;
}

// ---------- GDTF 1.2 (grandMA3, Avolites, Chamsys, Onyx, Capture, …) ----------
function gdtfXml() {
  const attrs = [...new Map(CH.map(c => [c.gdtf, c])).values()];
  // feature podľa oficiálneho zoznamu GDTF atribútov (Effects(n)… aj Shutter(n)Strobe patria pod Beam)
  const feat = a => a.startsWith('Color') ? 'Color.RGB' : a === 'Dimmer' ? 'Dimmer.Dimmer' : 'Beam.Beam';
  const pretty = a => a.replace(/(\d)/g, ' $1').replace(/_/g, ' ');
  const geos = [...new Set(CH.map(c => c.geo))];
  const chf = c => {
    const sets = c.sets.length > 1 || c.sets[0][2] !== c.en
      ? '\n' + c.sets.map(([a, , n]) => `                  <ChannelSet Name="${esc(n)}" DMXFrom="${a}/1" PhysicalFrom="0" PhysicalTo="1" WheelSlotIndex="0"/>`).join('\n') + '\n                ' : '';
    return `            <DMXChannel DMXBreak="1" Offset="${c.n}" InitialFunction="${c.geo}_${c.gdtf}.${c.gdtf}.${esc(c.en)}" Highlight="None" Geometry="${c.geo}">
              <LogicalChannel Attribute="${c.gdtf}" Snap="No" Master="None" MibFade="0" DMXChangeTimeLimit="0">
                <ChannelFunction Name="${esc(c.en)}" Attribute="${c.gdtf}" OriginalAttribute="" DMXFrom="0/1" Default="${c.def}/1" PhysicalFrom="0" PhysicalTo="1" RealFade="0" RealAcceleration="0">${sets}</ChannelFunction>
              </LogicalChannel>
            </DMXChannel>`;
  };
  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<GDTF DataVersion="1.2">
  <FixtureType Name="${NAME}" ShortName="${SHORT}" LongName="${NAME} control" Manufacturer="${MAKER}" Description="Riadiaca fixture Pixel Engine ${VERSION}: efekty pre LED listy" FixtureTypeID="${uuid('gdtf-ft').toUpperCase()}" Thumbnail="" RefFT="" CanHaveChildren="Yes">
    <AttributeDefinitions>
      <ActivationGroups/>
      <FeatureGroups>
        <FeatureGroup Name="Dimmer" Pretty="Dim"><Feature Name="Dimmer"/></FeatureGroup>
        <FeatureGroup Name="Color" Pretty="Color"><Feature Name="RGB"/></FeatureGroup>
        <FeatureGroup Name="Beam" Pretty="Beam"><Feature Name="Beam"/></FeatureGroup>
      </FeatureGroups>
      <Attributes>
${attrs.map(c => `        <Attribute Name="${c.gdtf}" Pretty="${pretty(c.gdtf)}" Feature="${feat(c.gdtf)}" PhysicalUnit="None"/>`).join('\n')}
      </Attributes>
    </AttributeDefinitions>
    <Wheels/>
    <PhysicalDescriptions/>
    <Models>
      <Model Name="Body" Length="0.2" Width="0.2" Height="0.1" PrimitiveType="Cube"/>
    </Models>
    <Geometries>
      <Geometry Name="Base" Model="Body" Position="{1,0,0,0}{0,1,0,0}{0,0,1,0}{0,0,0,1}">
${geos.filter(g => g !== 'Base').map(g => `        <Geometry Name="${g}" Model="Body" Position="{1,0,0,0}{0,1,0,0}{0,0,1,0}{0,0,0,1}"/>`).join('\n')}
      </Geometry>
    </Geometries>
    <DMXModes>
      <DMXMode Name="${MODE}" Geometry="Base">
        <DMXChannels>
${CH.map(chf).join('\n')}
        </DMXChannels>
        <Relations/>
        <FTMacros/>
      </DMXMode>
    </DMXModes>
    <Revisions>
      <Revision Text="Pixel Engine ${VERSION}" Date="${new Date().toISOString().slice(0, 19)}"/>
    </Revisions>
    <FTPresets/>
    <Protocols/>
  </FixtureType>
</GDTF>
`;
}

// minimálny zip (bez kompresie), GDTF je zip s description.xml
function zip(files) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const parts = [], dir = []; let off = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), d = Buffer.from(data), c = crc(d);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt32LE(c, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt16LE(0x0800, 8); e.writeUInt32LE(c, 16); e.writeUInt32LE(d.length, 20); e.writeUInt32LE(d.length, 24); e.writeUInt16LE(n.length, 28); e.writeUInt32LE(off, 42);
    parts.push(h, n, d); dir.push(e, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(dir), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}

// ---------- QLC+ (.qxf) ----------
function qxf() {
  const ch = c => {
    const [grp, preset] = c.qlc;
    const caps = c.sets.map(([a, b, n]) => `  <Capability Min="${a}" Max="${b}">${esc(n)}</Capability>`).join('\n');
    return preset
      ? ` <Channel Name="${esc(c.en)}" Default="${c.def}" Preset="${preset}"/>`
      : ` <Channel Name="${esc(c.en)}" Default="${c.def}">\n  <Group Byte="0">${grp}</Group>\n${caps}\n </Channel>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE FixtureDefinition>
<FixtureDefinition xmlns="http://www.qlcplus.org/FixtureDefinition">
 <Creator>
  <Name>Pixel Engine</Name>
  <Version>${VERSION}</Version>
  <Author>Pixel Engine</Author>
 </Creator>
 <Manufacturer>${MAKER}</Manufacturer>
 <Model>${NAME}</Model>
 <Type>Other</Type>
${CH.map(ch).join('\n')}
 <Mode Name="${MODE}">
${CH.map((c, i) => `  <Channel Number="${i}">${esc(c.en)}</Channel>`).join('\n')}
 </Mode>
 <Physical>
  <Bulb Type="LED" Lumens="0" ColourTemperature="0"/>
  <Dimensions Weight="0.5" Width="100" Height="50" Depth="100"/>
  <Lens Name="Other" DegreesMin="0" DegreesMax="0"/>
  <Focus Type="Fixed" PanMax="0" TiltMax="0"/>
  <Technical PowerConsumption="0" DmxConnector="Other"/>
 </Physical>
</FixtureDefinition>
`;
}

// ---------- tabuľka (CSV) pre ručné zadanie: Sunlite, Freestyler a iné ----------
function csv() {
  return 'Channel;Name;Default;Ranges\n' + CH.map(c => `${c.n};${c.en};${c.def};${c.sets.map(([a, b, n]) => `${a}-${b} ${n}`).join(', ')}`).join('\n') + '\n';
}

// FreeStyler .fxt: riadkový textový formát (CRLF), poradie riadkov podľa fixtúr z knižnice FreeStyleru
// (bez RGB miešania, bez makier; blok 13 riadkov za názvami: 1 = kanál shutter, 5 = kanál dimmer).
const NL = String.fromCharCode(13, 10);
function fxt() {
  const n = CH.length, dim = CH.find(c => c.k === 'dim');
  const L = [MAKER, 'Comments:', `"${NAME} ${MODE} v${VERSION} effect control"`, NAME, String(n), '', '', 'megapanel.gif',
    ...Array(7).fill('0'), ' 0 ', ...CH.map(c => c.en),
    '', '', '', '', dim ? String(dim.n) : '', ...Array(8).fill(''),
    'Macros', ' 2 ', '', ' 0 ', '', '0', '', '', '', '', ' 0 ', '', '', '', ' 0 ', ' 0 ', ...Array(9).fill(''), ...Array(n).fill('0'), ''];
  return L.join(NL);
}
// MagicQ: fixtúru importuj z GDTF; rozsahy sa dajú doplniť v Head Editore cez Import Ranges
// (<chan>,<name>,<min>,<max>,<auto pal>,<icon>,<dep chan>,<dep val>)
function magicqRanges() {
  return CH.flatMap(c => c.sets.map(([a, b, nm]) => `${c.n},${String(nm).replace(/,/g, ' ')},${a},${b},0,,0,0`)).join(NL) + NL;
}

function build() {
  fs.mkdirSync(OUT, { recursive: true });
  const files = {
    'Pixel_Engine_Pixel_Engine.d4': d4(),
    [`pixel_engine@pixel_engine@${MODE}.xml`]: ma2(),
    [`Pixel_Engine@Pixel_Engine@${MODE}.gdtf`]: zip([['description.xml', gdtfXml()]]),
    'Pixel-Engine-Pixel-Engine.qxf': qxf(),
    'Pixel_Engine_kanaly.csv': csv(),
    'Pixel Engine.fxt': fxt(),
    'Pixel_Engine_MagicQ_rozsahy.csv': magicqRanges(),
  };
  for (const [f, data] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), data);
  return Object.keys(files);
}
module.exports = { build, d4, ma2, gdtfXml, qxf, csv, fxt, magicqRanges, CH };
if (require.main === module) for (const f of build()) console.log('fixtures/' + f);
