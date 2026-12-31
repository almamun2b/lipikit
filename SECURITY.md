# Security

## Reporting

Please report vulnerabilities privately through GitHub's
**Security → Report a vulnerability** on this repository, not in a public issue.

Say which version it is, and give the smallest HTML, option or steps that show it. You get a first
answer within 7 days. A confirmed problem is fixed in a new release, and an advisory on GitHub names
who found it, if they want that.

## Supported versions

Fixes go into the newest minor release. While the version starts with `0.`, that is the only one that
gets them.

## Model

- Editor output is **untrusted**. Sanitize it on the server with
  `@lipikit/server` before storing or showing it.
- The packages contain no secrets and call no service of their own. Every
  external call goes through an adapter you provide.
- URL protocols and embed hosts are allow-lists.

How to set up a site around it, with a Content Security Policy and uploads, is in the
[security guide](https://almamun2b.github.io/lipikit/docs/security).
