import { describe, expect, it } from 'vitest';
import { buildDoctorExportReceipt, doctorStatusForSummary, formatDoctorReceiptLine, formatDoctorSummary } from './receipt';
import type { SceneDoctorReport } from '../engine/sceneDoctor';

function report(summary: SceneDoctorReport['summary'], ok = summary.errors === 0): Pick<SceneDoctorReport, 'ok' | 'summary'> {
  return { ok, summary };
}

describe('Doctor export receipts', () => {
  it('classifies clean, warned, and blocked Doctor summaries', () => {
    expect(doctorStatusForSummary({ total: 0, errors: 0, warnings: 0, infos: 0 })).toBe('clean');
    expect(doctorStatusForSummary({ total: 1, errors: 0, warnings: 1, infos: 0 })).toBe('warned');
    expect(doctorStatusForSummary({ total: 1, errors: 0, warnings: 0, infos: 1 })).toBe('warned');
    expect(doctorStatusForSummary({ total: 1, errors: 1, warnings: 0, infos: 0 })).toBe('blocked');
  });

  it('builds user-facing labels and receipt lines from the Doctor report', () => {
    const clean = buildDoctorExportReceipt(report({ total: 0, errors: 0, warnings: 0, infos: 0 }));
    expect(clean).toMatchObject({
      schema: 'motif.exportReceipt.v1',
      status: 'clean',
      label: 'Doctor check: Clean',
      message: 'No diagnostics found at export time.',
      doctor: { ok: true, summary: { total: 0, errors: 0, warnings: 0, infos: 0 } },
    });
    expect(formatDoctorReceiptLine(clean)).toBe('Doctor: clean at export time');

    const warned = buildDoctorExportReceipt(report({ total: 3, errors: 0, warnings: 2, infos: 1 }));
    expect(warned).toMatchObject({
      status: 'warned',
      label: 'Doctor check: 2 warnings / 1 note',
      message: 'Export will continue; review Doctor before sharing.',
    });
    expect(formatDoctorSummary(warned.doctor.summary)).toBe('0 blocking / 2 warnings / 1 note');
    expect(formatDoctorReceiptLine(warned)).toBe('Doctor: 0 blocking / 2 warnings / 1 note at export time');

    const blocked = buildDoctorExportReceipt(report({ total: 3, errors: 1, warnings: 2, infos: 0 }, false));
    expect(blocked).toMatchObject({
      status: 'blocked',
      label: 'Doctor check: 1 blocking / 2 warnings',
      message: 'Export is available; review blocking diagnostics first.',
    });
    expect(formatDoctorReceiptLine(blocked)).toBe('Doctor: 1 blocking / 2 warnings / 0 notes at export time');
  });
});
