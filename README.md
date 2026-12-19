<div align="center">

<img src="public/192.png" width="72" alt="GymNexaGen logo">

# GymNexaGen

**Manage memberships, check-ins and training across multiple gyms.**

![Node.js](https://img.shields.io/badge/Node.js-24-417E38?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232a?logo=react)
![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite)
[![License](https://img.shields.io/badge/License-MIT-bcfc55)](LICENSE)

[Get started](#windows-11-quick-start) · [Try the demo](#try-the-demo) · [Deployment](#development-and-hosting) · [Author](#author)

</div>

![Owner dashboard showing daily attendance, payments and upcoming renewals with sample data](docs/overview.png)

GymNexaGen replaces a paper fee register with a shared record of who joined, who paid and who checked in. Each gym has a separate join code. One sign-in screen routes users to the tools available for their role.

## Try the demo

Start the app and choose a role on the welcome screen. Demo accounts use fictional records and share changes within the same installation.

| Role | Try this first |
| --- | --- |
| Owner | Open Reports, compare 7 and 30 days, then export the workbook. |
| Reception | Record a payment, print the receipt and display a rotating attendance QR. |
| Trainer | Open an assigned member and edit the workout and meal plans. |
| Member | Check in, view the digital membership card and log today's weight. |

For a two-screen demo, open Reception in one browser and Member in a private window. Enter the six-digit code from the reception screen. A second check-in on the same day is rejected.

## Navigation and member removal

Use the phone or browser Back button to close a dialog or return to the previous workspace. The in-app Back button also moves one screen at a time.

Owners can select **Delete** next to **Renew** or open a member in **Members**. Check the name and email before selecting **Delete permanently**. This revokes access and removes the profile, training plans and weight history. Payment and attendance records remain under **Deleted member** so totals stay accurate. Rejoining creates a new profile. The shared demo member login is reserved.

## Run from source

Use Node.js 24 or newer. The browser bundle is included, so the first launch needs no package downloads.

```sh
git clone https://github.com/pawan-kr-pandit/GymNexaGen.git
cd GymNexaGen
node server.cjs
```

Open [the local dashboard](http://127.0.0.1:3000).

## Windows 11 quick start

1. Extract the ZIP to a writable folder. Keep all files together.
2. Install Node.js 24 LTS from https://nodejs.org if needed.
3. Double-click Start-GymNexaGen.bat. Leave the terminal open. If the browser does not launch, visit http://127.0.0.1:3000 after the ready message.
4. Pick Owner under Explore the demo. Use the sign-out icon beside your name to switch roles. On mobile, open the menu first.
5. Press Ctrl+C to stop. Use the same launcher next time. Alternatively open a terminal in the folder containing server.cjs and run `node server.cjs`.

## First real gym

- Choose Create a gym. Use a unique email. The sidebar shows a join code. Share it only with intended members. Each email can have one role in one gym on this server.
- Members can use Join a gym. They start with no active plan. Reception or the owner can also create members. Under Team the owner can create trainers and receptionists. Share initial passwords privately and have users change them in the sidebar.
- Open Members and select a member to record fees and assign a trainer. Record only money already received. The app does not charge cards or verify UPI. A new plan starts today and counts today as day one. Renewals extend the paid period. Receipts use the browser print dialog. Choose Save as PDF.
- The trainer can edit both plans for assigned members. Members can view their plans and ID, calculate BMI and record one weight per day. Assigned trainers see recent weights.
- Show Attendance QR on the reception screen. Sign in as an active member in a different browser profile or private window. Choose Scan to check in. Scan or enter the six digits before they rotate. A short-lived code can be shared, so use desk supervision. Manual check-in is also available.
- Reports exports the selected daily range and all member, attendance and payment records to Excel. Dates use India time. Renewal prompts appear inside the app. There is no SMS, WhatsApp or email delivery.
- Demo accounts share sample data and fixed passwords. Never add personal information to the demo. For a private local database without demos run `$env:NO_DEMO='1'; node server.cjs` in PowerShell. Changes persist in gymnexagen.sqlite. Stop the server before backing up that file. Keep backups and exported reports private.

## Development and hosting

Run `node test.cjs` for isolated API tests. To modify the frontend run `npm ci`, edit app.jsx and style.css, and run `npm run build`. Restart the server after backend edits. For testing an updated offline shell clear site data if needed.

The launcher binds only to this PC. For phone access use a Node host with persistent writable storage, one running server process and HTTPS. Set HOST, PORT, DB (persistent file path), NO_DEMO=1 and SECURE=1. Preserve the original Host header at the reverse proxy. Static hosting alone cannot run the API. Install from the browser menu where supported. The service worker caches static files only. Sign-in and all data access require a running server. QR camera access requires localhost or HTTPS.

This is a local MVP. Before handling real customer data online add account recovery and staff removal, audit logs and correction workflows, production rate limits and backups, and review access controls and privacy. No subscription billing, external notifications or online payment processing is included.

### Docker

```sh
docker build -t gymnexagen .
docker run --rm -p 127.0.0.1:3000:3000 -v gymnexagen-data:/data gymnexagen
```

The container starts without shared demo accounts. Create your gym on first use. The named volume keeps records across restarts.

## Project map

| Path | Purpose |
| --- | --- |
| [app.jsx](app.jsx) | React views, role navigation, QR scanner and report export |
| [server.cjs](server.cjs) | Node HTTP API, sessions, role checks and SQLite transactions |
| [style.css](style.css) | Responsive layouts and dark and light themes |
| [public](public) | Built client, install manifest, service worker and icons |
| [test.cjs](test.cjs) | Isolated integration tests with an in-memory database |
| [CI workflow](.github/workflows/ci.yml) | Rebuild and run tests on pushes and pull requests |

The server checks gym membership and role for each request. Passwords are stored as salted scrypt hashes. A 12-hour HTTP-only session cookie identifies the signed-in account. The server rejects cross-gym payment attempts, invalid attendance codes and repeated daily check-ins.

## Contributing

Open an issue describing the workflow and expected result. For changes, rebuild the client and run the tests before submitting a pull request. Use synthetic data in examples and screenshots.

## Author

**Pawan Kumar Pandit** · [GitHub](https://github.com/pawan-kr-pandit) · [LinkedIn](https://www.linkedin.com/in/pawan-kumar-pandit-651954302/)

## License

Copyright © 2026 Pawan Kumar Pandit. Distributed under the [MIT License](LICENSE). Bundled dependencies retain their [third-party notices](ThirdParty.txt).
