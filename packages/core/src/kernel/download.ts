/** Long enough for every browser to have started reading the file. */
const KEEP = 60_000;

/** Gives the reader a file to keep. */
export function downloadFile(file: Blob, name: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, KEEP);
}
