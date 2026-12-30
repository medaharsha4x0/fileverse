import {
  runFFmpegJob,
  stripMediaExtension,
  type FFmpegProgressCallback,
} from './ffmpegService';

export type VideoOutputFormat = 'mp4' | 'webm' | 'gif' | 'mp3';
export type VideoQualityPreset = 'high' | 'balanced' | 'small';
export type VideoResolution = 'original' | '1080' | '720' | '480' | '360';

export interface VideoConvertOptions {
  format: VideoOutputFormat;
  quality: VideoQualityPreset;
  resolution: VideoResolution;
  mute: boolean;
  trimStart?: number;
  trimEnd?: number;
  duration?: number;
}

const MIME_BY_FORMAT: Record<VideoOutputFormat, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
};

function getScaleFilter(resolution: VideoResolution): string | null {
  if (resolution === 'original') return null;
  // Keep width even (-2) so H.264/VP8 encoders never fail on odd dimensions
  return `scale=-2:${resolution}`;
}

export async function convertVideoFile(
  file: File,
  options: VideoConvertOptions,
  onProgress?: FFmpegProgressCallback,
): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
  const base = stripMediaExtension(file.name);
  const outputMime = MIME_BY_FORMAT[options.format];
  const outputFileName = `${base}.${options.format}`;

  const result = await runFFmpegJob({
    inputFile: file,
    outputExtension: options.format,
    outputMime,
    outputFileName,
    loadingLabel: 'Loading video engine...',
    processingLabel:
      options.format === 'mp3'
        ? 'Extracting MP3 audio...'
        : options.format === 'gif'
          ? 'Generating animated GIF...'
          : `Converting to ${options.format.toUpperCase()}...`,
    onProgress,
    buildArgs: (inputName, outputName) => {
      const args: string[] = [];

      // Input-side seek when trimming for speed & accuracy
      const hasStart = options.trimStart !== undefined && options.trimStart > 0.05;
      const hasEnd =
        options.trimEnd !== undefined &&
        options.duration !== undefined &&
        options.trimEnd < options.duration - 0.1;

      if (hasStart) {
        args.push('-ss', String(options.trimStart!.toFixed(2)));
      }
      args.push('-i', inputName);
      if (hasEnd && options.trimEnd !== undefined) {
        const clipDuration = Math.max(0.2, options.trimEnd - (hasStart ? options.trimStart! : 0));
        args.push('-t', String(clipDuration.toFixed(2)));
      }

      const scaleFilter = getScaleFilter(options.resolution);

      if (options.format === 'mp3') {
        const bitrate =
          options.quality === 'high' ? '256k' : options.quality === 'balanced' ? '192k' : '128k';
        args.push('-vn', '-c:a', 'libmp3lame', '-b:a', bitrate, outputName);
        return args;
      }

      if (options.format === 'gif') {
        const targetHeight =
          options.resolution === 'original' ? 360 : Math.min(480, Number(options.resolution));
        const fps = options.quality === 'high' ? 12 : options.quality === 'balanced' ? 10 : 8;
        const filter = `fps=${fps},scale=-1:${targetHeight}:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`;
        args.push('-vf', filter, '-loop', '0', outputName);
        return args;
      }

      if (options.format === 'webm') {
        const bitrate =
          options.quality === 'high' ? '1800k' : options.quality === 'balanced' ? '1000k' : '550k';
        const crf = options.quality === 'high' ? '22' : options.quality === 'balanced' ? '30' : '38';
        args.push('-c:v', 'libvpx', '-b:v', bitrate, '-crf', crf, '-deadline', 'realtime');
        if (scaleFilter) args.push('-vf', scaleFilter);
        if (options.mute) {
          args.push('-an');
        } else {
          args.push('-c:a', 'libvorbis', '-q:a', '4');
        }
        args.push(outputName);
        return args;
      }

      // MP4 (H.264 + AAC)
      const crf = options.quality === 'high' ? '20' : options.quality === 'balanced' ? '26' : '32';
      args.push(
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        crf,
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
      );
      if (scaleFilter) args.push('-vf', scaleFilter);
      if (options.mute) {
        args.push('-an');
      } else {
        args.push('-c:a', 'aac', '-b:a', '128k');
      }
      args.push(outputName);
      return args;
    },
  });

  return { ...result, mimeType: outputMime };
}
