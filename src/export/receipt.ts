import type { SceneDoctorReport } from '../engine/sceneDoctor';

export type ExportDoctorStatus = 'clean' | 'warned' | 'blocked';

export interface ExportDoctorReceipt {
  schema: 'motif.exportReceipt.v1';
  status: ExportDoctorStatus;
  label: string;
  message: string;
  doctor: {
    ok: boolean;
    summary: SceneDoctorReport['summary'];
  };
}

function plural(value: number, singular: string, pluralValue = `${singular}s`): string {
  return `${value} ${value === 1 ? singular : pluralValue}`;
}

export function doctorStatusForSummary(summary: SceneDoctorReport['summary']): ExportDoctorStatus {
  if (summary.errors > 0) return 'blocked';
  return summary.warnings > 0 || summary.infos > 0 ? 'warned' : 'clean';
}

export function formatDoctorSummary(summary: SceneDoctorReport['summary']): string {
  return `${plural(summary.errors, 'blocking', 'blocking')} / ${plural(summary.warnings, 'warning')} / ${plural(summary.infos, 'note')}`;
}

export function buildDoctorExportReceipt(report: Pick<SceneDoctorReport, 'ok' | 'summary'>): ExportDoctorReceipt {
  const status = doctorStatusForSummary(report.summary);
  if (status === 'clean') {
    return {
      schema: 'motif.exportReceipt.v1',
      status,
      label: 'Doctor check: Clean',
      message: 'No diagnostics found at export time.',
      doctor: { ok: report.ok, summary: { ...report.summary } },
    };
  }
  if (status === 'blocked') {
    return {
      schema: 'motif.exportReceipt.v1',
      status,
      label: `Doctor check: ${plural(report.summary.errors, 'blocking', 'blocking')} / ${plural(report.summary.warnings, 'warning')}`,
      message: 'Export is available; review blocking diagnostics first.',
      doctor: { ok: report.ok, summary: { ...report.summary } },
    };
  }
  return {
    schema: 'motif.exportReceipt.v1',
    status,
    label: `Doctor check: ${plural(report.summary.warnings, 'warning')} / ${plural(report.summary.infos, 'note')}`,
    message: 'Export will continue; review Doctor before sharing.',
    doctor: { ok: report.ok, summary: { ...report.summary } },
  };
}

export function formatDoctorReceiptLine(receipt: ExportDoctorReceipt): string {
  return receipt.status === 'clean'
    ? 'Doctor: clean at export time'
    : `Doctor: ${formatDoctorSummary(receipt.doctor.summary)} at export time`;
}
