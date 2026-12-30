import {
  runFFmpegJob,
  stripMediaExtension,
  type FFmpegProgressCallback,
} from './ffmpegService';

export type AudioOutputFormat = 'mp3' | 'wav' | 'ogg' | 'aac' | 'flac' | 'm4a';
export type AudioBitrate = '96k' | '128k' | '192k' | '256k' | '320k';

export interface AudioConvertOptions {
  format: AudioOutputFormat;
  bitrate: AudioBitrate;
  volume: number; // 0.1..2.5 (1 = 100%)
  trimStart?: number;
  trimEnd?: number;
  duration?: number;
}

const MIME_BY_AUDIO_FORMAT: Record<AudioOutputFormat, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  aac: 'audio/aac',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
};

export async function convertAudioFile(
  file: File,
  options: AudioConvertOptions,
  onProgress?: FFmpegProgressCallback,
): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
  const base = stripMediaExtension(file.name);
  const outputMime = MIME_BY_AUDIO_FORMAT[options.format];
  const outputFileName = `${base}.${options.format}`;

  const result = await runFFmpegJob({
    inputFile: file,
    outputExtension: options.format,
    outputMime,
    outputFileName,
    loadingLabel: 'Loading audio engine...',
    processingLabel: `Converting to ${options.format.toUpperCase()}...`,
    onProgress,
    buildArgs: (inputName, outputName) => {
      const args: string[] = [];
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

      args.push('-vn');

      // Apply volume adjustment only when changed from 1.0
      if (Math.abs(options.volume - 1) > 0.01) {
        args.push('-filter:a', `volume=${options.volume.toFixed(2)}`);
      }

      switch (options.format) {
        case 'mp3':
          args.push('-c:a', 'libmp3lame', '-b:a', options.bitrate);
          break;
        case 'wav':
          args.push('-c:a', 'pcm_s16le');
          break;
        case 'ogg':
          args.push('-c:a', 'libvorbis', '-b:a', options.bitrate);
          break;
        case 'aac':
          args.push('-c:a', 'aac', '-b:a', options.bitrate);
          break;
        case 'm4a':
          args.push('-c:a', 'aac', '-b:a', options.bitrate, '-movflags', '+faststart');
          break;
        case 'flac':
          args.push('-c:a', 'flac');
          break;
      }

      args.push(outputName);
      return args;
    },
  });

  return { ...result, mimeType: outputMime };
}

/**
 * Decodes waveform peak amplitudes directly via the browser Web Audio API
 * (no FFmpeg download required just to preview the waveform).
 */
export async function extractAudioWaveformPeaks(
  file: File,
  barCount = 120,
): Promise<{ peaks: number[]; duration: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }

  const audioCtx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const peaks: number[] = [];

    for (let i = 0; i < barCount; i += 1) {
      const start = i * blockSize;
      const end = Math.min(channelData.length, start + blockSize);
      let max = 0;
      for (let j = start; j < end; j += 1) {
        const amp = Math.abs(channelData[j]);
        if (amp > max) max = amp;
      }
      peaks.push(max);
    }

    const peakMax = Math.max(...peaks, 0.01);
    return {
      peaks: peaks.map((p) => p / peakMax),
      duration: audioBuffer.duration,
    };
  } finally {
    await audioCtx.close();
  }
}
