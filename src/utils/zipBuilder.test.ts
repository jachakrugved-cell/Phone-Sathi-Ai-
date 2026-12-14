import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive, crc32 } from './zipBuilder';

test('crc32 returns deterministic unsigned 32-bit checksums', () => {
  const a = crc32(new TextEncoder().encode('Phone Saathi AI'));
  const b = crc32(new TextEncoder().encode('Phone Saathi AI'));
  const c = crc32(new TextEncoder().encode('Phone Saathi AI v2'));

  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.equal(a > 0, true);
});

test('buildZipArchive produces a valid PK archive header and file count', () => {
  const archive = buildZipArchive([
    { path: 'README.md', content: '# Phone Saathi AI\n' },
    { path: 'app/src/main/AndroidManifest.xml', content: '<manifest package="com.phonesaathi.ai"/>' },
  ]);

  assert.equal(archive[0], 0x50);
  assert.equal(archive[1], 0x4b);
  assert.equal(archive[2], 0x03);
  assert.equal(archive[3], 0x04);

  const tail = archive.length - 22;
  assert.equal(archive[tail], 0x50);
  assert.equal(archive[tail + 1], 0x4b);
  assert.equal(archive[tail + 2], 0x05);
  assert.equal(archive[tail + 3], 0x06);

  const view = new DataView(archive.buffer);
  assert.equal(view.getUint16(tail + 10, true), 2);
});
