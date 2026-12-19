# Development and deployment

[Project home](../README.md) · [Operator guide](guide.md)

## Local development

Use Node.js 24. The server uses built-in Node modules. Install the locked dependencies to rebuild the React client.

```sh
npm ci
npm run build
npm test
npm start
```

Edit `app.jsx`, `recovery-pdf.js` or `style.css` and rebuild. Commit the updated `public/app.js` and `public/app.css` alongside source changes. Restart Node after changing the server. The test suites use temporary databases and a simulated SMS provider.

## Project map

| Path | Purpose |
| --- | --- |
| [app.jsx](../app.jsx) | React views, role navigation, QR scanner and workbook export |
| [style.css](../style.css) | Responsive layouts and themes |
| [server.cjs](../server.cjs) | HTTP API, sessions, permissions and SQLite transactions |
| [recovery-pdf.js](../recovery-pdf.js) | Browser-generated owner code sheet |
| [sms.cjs](../sms.cjs) | Optional Twilio Verify integration |
| [public](../public) | Browser bundle, install manifest, service worker and icons |
| [API tests](../test.cjs) | Gym isolation, approvals, payments, check-ins and member recovery |
| [Owner tests](../backup.test.cjs) | Code replacement, reuse prevention and session revocation |
| [SMS tests](../sms.test.cjs) | Simulated codes, failed attempts and replay prevention |
| [CI workflow](../.github/workflows/ci.yml) | Rebuild and run all suites on pushes and pull requests |

## Node hosting

The following settings apply to the Node server in this repository. Running it locally creates a separate database from the hosted app.

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Interface to listen on |
| `PORT` | `3000` | HTTP port |
| `DB` | `gymnexagen.sqlite` | SQLite file path on persistent storage |
| `SECURE` | Unset | Set to `1` behind HTTPS for secure cookies |

Use one Node process and a writable persistent volume. Preserve the original Host header at the HTTPS reverse proxy. A static file host alone cannot run this API. Camera access requires HTTPS or localhost. The service worker caches static files only. Data access and sign-in require the server.

Stop the server before copying the SQLite file for backup. Keep database copies, reports and recovery PDFs out of Git. Test restores on a separate instance. See [optional SMS configuration](guide.md#mobile-password-recovery).

## Docker

```sh
docker build -t gymnexagen .
docker run --rm -p 127.0.0.1:3000:3000 -v gymnexagen-data:/data gymnexagen
```

The named volume keeps records across restarts.

## Operational limits

The Node server uses salted scrypt password hashes and 12-hour HTTP-only session cookies. The server checks roles and gym ownership on requests. Before using real customer data, review access controls, data retention, backup procedures and rate limits. Staff removal, payment corrections and audit logs remain open work.

## Contributing

Describe the workflow, expected result and steps to reproduce in an issue. Use synthetic data in screenshots and tests. Run the build and all tests before submitting a pull request. Never post credentials or recovery codes in a public issue.
