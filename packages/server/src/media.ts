import { mediaPixels, mediaSizeAttrs, sideFor } from '@kolom-editor/core/content';

/**
 * Gives a picture or video the proportions of the file it shows now, after that file was
 * replaced. One an author sized keeps its width, so the text around it stays where it is.
 */
export function resizeMedia(
  html: string,
  src: string,
  size: { width: number; height: number },
): string {
  return html.replace(/<(?:img|video)\b[^>]*>/g, (tag) => {
    const width = mediaPixels(/\swidth="(\d+)"/.exec(tag)?.[1]);
    if (!tag.includes(`src="${src}"`) || width === null) return tag;
    const height = sideFor('width', width, size.width / size.height);
    const { style = '' } = mediaSizeAttrs(width, height);
    return tag
      .replace(/\sheight="\d+"/, ` height="${height}"`)
      .replace(/\sstyle="[^"]*"/, ` style="${style}"`);
  });
}
