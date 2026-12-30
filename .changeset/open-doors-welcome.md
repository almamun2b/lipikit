---
'@lipikit/core': minor
'@lipikit/react': minor
'@lipikit/element': minor
'@lipikit/themes': minor
---

Pictures, videos and sounds can always be added from the device, first in every list, even before an
`upload` function is given. A file nobody stores is marked "Not uploaded yet", and `uploadPending()`
says so instead of dropping it. `adapters.media.sources` sets the ways to add media and their order.

`toolOptions` puts options of your own in the ▾ list of any tool and in the `/` menu, such as a media
library with a window of yours. `insertMedia(editor, kind, file)` puts its files in the text.

A form around a named editor, or `<lipikit-editor>`, stores waiting files before it is sent.
`sendFilesFirst` does the same for a form of your own. Pictures written into the HTML as `data:`
addresses are stored like added files, and a file that waits stays when the language or preset changes.

`theme.radius` sets the corners: `none`, `sm`, `md`, `lg` or any CSS length.
