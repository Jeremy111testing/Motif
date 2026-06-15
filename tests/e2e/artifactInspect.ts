export interface VideoArtifactMetadata {
  container: 'webm' | 'mp4';
  bytes: number;
  videoCodec: string | null;
  audioCodec: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
}

export type WebMMetadata = VideoArtifactMetadata & { container: 'webm' };
export type Mp4Metadata = VideoArtifactMetadata & { container: 'mp4' };

export { inspectMp4, inspectVideoArtifact, inspectWebM } from '../../tools/artifact-inspect.mjs';
