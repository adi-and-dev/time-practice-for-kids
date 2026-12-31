# Security policy

## Scope

Time Club is a static educational PWA. It has no authentication, backend, database, analytics, external runtime dependencies or server-side user data. Scores are session-only. Optional nickname/avatar preferences are stored locally, with edit and removal controls.

## Reporting

Please report a suspected vulnerability through GitHub's private vulnerability reporting feature if enabled; otherwise open an issue with a non-sensitive summary and request a private contact before sharing exploit details. Do not include learner information, credentials or sensitive proof-of-concept data publicly.

## Controls

- Strict meta Content Security Policy: self-hosted scripts, styles, manifest and images; no inline scripts, forms, external connections or objects.
- Service worker caches only the explicitly listed app assets, namespaces storage by registration scope and version, leaves other projects' caches untouched and does not intercept unrelated paths. Update activation is requested only from the idle Home screen; the waiting worker verifies the requesting client and defers when multiple scoped app windows exist.
- Allowlisted configuration, validated numeric, time and AM/PM answer data, no URL-derived rendering, no cookies or persistent quiz data. Nicknames are normalized, length-limited, and inserted with textContent. Avatar asset URLs come from a fixed allowlist. The local preference key is scoped by app path, but other scripts on the same origin can access origin storage; use a nickname rather than a full name.
- PR checks are read-only. Deployment uses the minimum Pages/OIDC permissions, pinned action revisions and only verified static artifacts from main.
- Development-only dependencies are lockfile-pinned; CI checks known high-severity advisories.

GitHub Pages controls HTTP response headers; meta CSP does not provide a frame-ancestors header. Browser or host bugs, newly discovered vulnerabilities, malicious extensions and compromised maintainer accounts remain outside these controls. The checks are not a certification or a guarantee that no vulnerabilities exist.
