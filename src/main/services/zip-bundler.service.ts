import archiver from 'archiver';
import fs from 'fs';

/**
 * Bundle multiple files into a ZIP archive.
 */
export function bundleZip(
  outputFiles: Array<{ path: string; name: string }>,
  zipPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => resolve());
    archive.on('error', (err) => reject(err));

    archive.pipe(output);

    for (const file of outputFiles) {
      archive.file(file.path, { name: file.name });
    }

    archive.finalize();
  });
}
