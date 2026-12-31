# Documents for people who work on the code

The guide for people who **use** the editor is the
[documentation site](https://almamun2b.github.io/lipikit/), written in `apps/docs/docs`.

| Read                                         | When                                                  |
| -------------------------------------------- | ----------------------------------------------------- |
| [DEVELOPMENT.md](DEVELOPMENT.md)             | first: set up, folders, commands, a new tool, tests   |
| [../ARCHITECTURE.md](../ARCHITECTURE.md)     | before you move or add a part: what belongs where     |
| [../DESIGN.md](../DESIGN.md)                 | before you draw something: tokens, anatomy, behaviour |
| [../FEATURES.md](../FEATURES.md)             | to see what exists and which test proves it           |
| [../CONTRIBUTING.md](../CONTRIBUTING.md)     | before you commit                                     |
| [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md) | to choose what to do next (in Bengali)                |
| [RELEASE.md](RELEASE.md)                     | to publish a version (in Bengali)                     |
| [adr](adr/)                                  | why it is built this way, one decision per file       |
| [audits](audits/)                            | what each full review of the code found (in Bengali)  |

A decision that is hard to turn back gets a new file in `adr`, with the next number. An old one is
not rewritten: a new one says that it replaces it.
