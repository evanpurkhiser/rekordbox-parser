import {expect, test} from '@jest/globals';

import {promises as fs} from 'node:fs';
import {join} from 'node:path';

import {parseAnlz, parsePdb, RekordboxAnlz, RekordboxPdb, tableRows} from '../src/index';

function openTestFile(file: string) {
  return fs.readFile(join(__dirname, file));
}

const {PageType} = RekordboxPdb;
const {SectionTags} = RekordboxAnlz;

test('parse PDB files', async () => {
  const db = parsePdb(await openTestFile('export.pdb'));

  // Tables exist
  expect(db).toHaveProperty('tables');
  expect(db.tables).toHaveLength(20);

  // Check that all expected tables exist
  expect(db.tables.map(track => track.type)).toEqual([
    PageType.TRACKS,
    PageType.GENRES,
    PageType.ARTISTS,
    PageType.ALBUMS,
    PageType.LABELS,
    PageType.KEYS,
    PageType.COLORS,
    PageType.PLAYLIST_TREE,
    PageType.PLAYLIST_ENTRIES,
    PageType.UNKNOWN_9,
    PageType.UNKNOWN_10,
    PageType.HISTORY_PLAYLISTS,
    PageType.HISTORY_ENTRIES,
    PageType.ARTWORK,
    PageType.UNKNOWN_14,
    PageType.UNKNOWN_15,
    PageType.COLUMNS,
    PageType.UNKNOWN_17,
    PageType.UNKNOWN_18,
    PageType.HISTORY,
  ]);

  const trackTable = db.tables.find(track => track.type === PageType.TRACKS);
  const tracks = [...tableRows(trackTable)];

  expect(tracks).toHaveLength(3);

  const firstTrack = tracks[0];

  expect(firstTrack).toMatchObject({
    title: {body: {text: 'Jitter 0.5'}},
    trackNumber: 2,
    discNumber: 1,
    duration: 177,
    sampleRate: 44100,
    sampleDepth: 16,
    bitrate: 320,
    playCount: 22,
    year: 2010,
    rating: 0,
    mixName: {body: {text: ''}},
    comment: {body: {text: 'AWF032'}},
    filePath: {
      body: {text: '/Contents/Orbit1/Orbit1 EP #2/02. [08A] Orbit1 - Jitter 0.5.mp3'},
    },
    filename: {body: {text: '02. [08A] Orbit1 - Jitter 0.5.mp3'}},
    fileSize: 7422729,
    releaseDate: {body: {text: ''}},
    analyzeDate: {body: {text: '2014-07-31'}},
    dateAdded: {body: {text: '2015-06-14'}},
  });
  expect(firstTrack.tempo / 100).toEqual(175);

  if (firstTrack.autoloadHotcues) {
    expect(firstTrack.autoloadHotcues.body.text).toEqual('ON');
  }

  if (firstTrack.kuvoPublic) {
    expect(firstTrack.kuvoPublic.body.text === 'ON').toEqual(false);
  }
});

test('parse DAT ANLZ files', async () => {
  const anlz = parseAnlz(await openTestFile('ANLZ0000.DAT'));

  // expected analysis sections
  expect(anlz.sections.map(section => section.fourcc)).toEqual([
    SectionTags.PATH,
    SectionTags.VBR,
    SectionTags.BEAT_GRID,
    SectionTags.WAVE_PREVIEW,
    SectionTags.WAVE_TINY,
    SectionTags.CUES,
    SectionTags.CUES,
  ]);

  const beatGrid = anlz.sections.find(
    section => section.fourcc === SectionTags.BEAT_GRID,
  );

  expect(beatGrid.body.beats).toHaveLength(1106);

  // Spot check the first beat
  expect(beatGrid.body.beats[0].time).toEqual(62);
  expect(beatGrid.body.beats[0].tempo).toEqual(14000);
  expect(beatGrid.body.beats[0].beatNumber).toEqual(1);

  // TODO: Would be nice to have tests for all sections
});

test('parse EXT ANLZ files', async () => {
  const anlz = parseAnlz(await openTestFile('ANLZ0000.EXT'));

  // expected analysis sections
  expect(anlz.sections.map(section => section.fourcc)).toEqual([
    SectionTags.PATH,
    SectionTags.WAVE_SCROLL,
    SectionTags.CUES,
    SectionTags.CUES,
    SectionTags.CUES_2,
    SectionTags.CUES_2,
    SectionTags.WAVE_COLOR_SCROLL,
    SectionTags.WAVE_COLOR_PREVIEW,
  ]);

  // TODO: Would be nice to have tests for all sections
});
