import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertSafePath,
  buildArrangeDestination,
  buildDuplicateGroups,
  computeStorageForecast,
  groupCandidatesByHash,
  groupCandidatesBySize,
  isExcludedPath,
  isProtectedPath,
  matchesArrangeCondition,
  planArrangeMoves,
} from '../electron/shared/pureLogic.ts';

describe('path guard', () => {
  it('blocks Windows system directories and drive roots', () => {
    assert.equal(isProtectedPath('C:\\Windows'), true);
    assert.equal(isProtectedPath('C:\\Windows\\System32\\cmd.exe'), true);
    assert.equal(isProtectedPath('c:/program files/app'), true);
    assert.equal(isProtectedPath('C:\\Program Files (x86)\\Vendor'), true);
    assert.equal(isProtectedPath('C:\\'), true);
    assert.equal(isProtectedPath('D:\\'), true);
    assert.equal(isProtectedPath(''), true);
  });

  it('allows normal user folders and throws on protected paths', () => {
    assert.equal(isProtectedPath('C:\\Users\\Alex\\Downloads\\file.zip'), false);
    assert.equal(isProtectedPath('D:\\Projects\\DiskPilot'), false);
    assert.doesNotThrow(() => assertSafePath('C:\\Users\\Alex\\Downloads\\old.iso'));
    assert.throws(() => assertSafePath('C:\\Windows\\System32'), /protected system path/i);
  });

  it('respects user-configured extra protected paths and exclusions', () => {
    assert.equal(isProtectedPath('D:\\Vault\\secret.key', ['D:\\Vault']), true);
    assert.equal(isExcludedPath('C:\\Users\\Alex\\.ssh\\id_rsa', ['C:\\Users\\Alex\\.ssh']), true);
    assert.equal(isExcludedPath('C:\\Users\\Alex\\Documents\\note.txt', ['C:\\Users\\Alex\\.ssh']), false);
  });
});

describe('arrange rules', () => {
  const nowMs = new Date('2026-12-20T12:00:00Z').getTime();

  it('matches extension, name, size, and age conditions', () => {
    const file = {
      name: 'Invoice_2026.PDF',
      path: 'C:\\Users\\Alex\\Downloads\\Invoice_2026.PDF',
      sizeBytes: 5 * 1024 * 1024,
      mtimeMs: nowMs - 10 * 86_400_000,
      isDir: false,
    };

    assert.equal(matchesArrangeCondition(file, { id: '1', field: 'extension', operator: 'is', value: 'pdf, docx' }, nowMs), true);
    assert.equal(matchesArrangeCondition(file, { id: '2', field: 'name', operator: 'contains', value: 'invoice' }, nowMs), true);
    assert.equal(matchesArrangeCondition(file, { id: '3', field: 'size', operator: 'gt', value: '2MB' }, nowMs), true);
    assert.equal(matchesArrangeCondition(file, { id: '4', field: 'ageDays', operator: 'gt', value: '7' }, nowMs), true);
    assert.equal(matchesArrangeCondition({ ...file, isDir: true }, { id: '5', field: 'extension', operator: 'is', value: 'pdf' }, nowMs), false);
  });

  it('expands destination templates and detects conflicts', () => {
    const file = {
      name: 'photo.jpg',
      path: 'C:\\Users\\Alex\\Downloads\\photo.jpg',
      sizeBytes: 2048,
      mtimeMs: new Date('2026-08-15T10:00:00Z').getTime(),
      isDir: false,
    };

    const dest = buildArrangeDestination('C:\\Users\\Alex\\Pictures\\{year}\\{month}\\{ext}', file);
    assert.equal(dest, 'C:\\Users\\Alex\\Pictures\\2026\\08\\jpg\\photo.jpg');

    const moves = planArrangeMoves(
      [
        {
          id: 'rule-1',
          name: 'Sort photos',
          enabled: true,
          sourceFolder: 'C:\\Users\\Alex\\Downloads',
          conditions: [{ id: 'c1', field: 'extension', operator: 'is', value: 'jpg' }],
          destinationTemplate: 'C:\\Users\\Alex\\Pictures\\{year}\\{month}\\{ext}',
          conflictPolicy: 'rename',
        },
      ],
      [file],
      new Set([dest]),
      nowMs,
    );

    assert.equal(moves.length, 1);
    assert.equal(moves[0].conflict, true);
    assert.equal(moves[0].destination, dest);
  });
});

describe('duplicate grouping', () => {
  it('groups by size, then partial hash, then full hash and keeps oldest first', () => {
    const candidates = [
      { path: 'C:\\a\\unique.bin', sizeBytes: 100, mtimeMs: 1 },
      { path: 'C:\\a\\dup1.bin', sizeBytes: 500, mtimeMs: 100, partialHash: 'p1', fullHash: 'f1' },
      { path: 'C:\\b\\dup2.bin', sizeBytes: 500, mtimeMs: 50, partialHash: 'p1', fullHash: 'f1' },
      { path: 'C:\\c\\samepartial_diff_full.bin', sizeBytes: 500, mtimeMs: 200, partialHash: 'p1', fullHash: 'f2' },
    ];

    const bySize = groupCandidatesBySize(candidates, 1);
    assert.equal(bySize.size, 1);
    assert.equal(bySize.get(500)?.length, 3);

    const byPartial = groupCandidatesByHash(bySize.get(500)!, 'partialHash');
    assert.equal(byPartial.size, 1);

    const groups = buildDuplicateGroups(byPartial.get('500:p1')!);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].files[0].path, 'C:\\b\\dup2.bin');
    assert.equal(groups[0].reclaimableBytes, 500);
  });
});

describe('storage forecast regression', () => {
  it('handles empty and single-sample inputs cleanly', () => {
    const empty = computeStorageForecast([]);
    assert.equal(empty.daysUntilFull, null);
    assert.equal(empty.confidence, 'low');

    const single = computeStorageForecast([{ timestampMs: 1_000_000, usedGB: 100, totalGB: 500 }]);
    assert.equal(single.slopeGBPerDay, 0);
    assert.equal(single.points.length, 1);
  });

  it('computes positive growth slope and daysUntilFull', () => {
    const day = 86_400_000;
    const base = new Date('2026-12-01T00:00:00Z').getTime();
    const samples = Array.from({ length: 10 }, (_, i) => ({
      timestampMs: base + i * day,
      usedGB: 200 + i * 2,
      totalGB: 318,
    }));

    const forecast = computeStorageForecast(samples, 60);
    assert.equal(forecast.slopeGBPerDay, 2);
    assert.equal(forecast.currentUsedGB, 218);
    assert.equal(forecast.daysUntilFull, 50);
    assert.equal(forecast.confidence, 'medium');
    assert.ok(forecast.projectedDateIso);
  });
});
