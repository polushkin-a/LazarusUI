# Security

## Report a vulnerability

Please don't open a public issue for it. On GitHub, go to
[Security → Report a vulnerability](https://github.com/polushkin-a/LazarusUI/security/advisories/new): only the
maintainers see what you write there. If that page isn't available to you, open an issue that only asks for a private
contact, without any details.

What helps:

- the package (`@unspoken/vessel-ui`, `-native` or `-core`) and its version or commit;
- the smallest code that shows the problem;
- what someone could do with it.

You will hear back in the report itself. Once there is a fix, the advisory is published with it, and names you if you
like.

## Which versions get fixes

The newest one. Until the first release on npm that is the `main` branch.

## Dependencies

CI fails on a known vulnerability of high or critical severity in any dependency, those of the build included, and
Dependabot proposes updates. A dependency that is only out of date is an ordinary issue.
