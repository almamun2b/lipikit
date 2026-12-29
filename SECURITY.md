# Security

## Reporting

Please report vulnerabilities privately through GitHub's
**Security → Report a vulnerability** on this repository, not in a public issue.

## Model

- Editor output is **untrusted**. Sanitize it on the server with
  `@kolom-editor/server` before storing or showing it.
- The packages contain no secrets and call no service of their own. Every
  external call goes through an adapter you provide.
- URL protocols and embed hosts are allow-lists.
