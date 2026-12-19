<div align="center">

<img src="public/192.png" width="72" alt="GymNexaGen logo">

# GymNexaGen

**Manage memberships, check-ins and training across multiple gyms.**

![Node.js](https://img.shields.io/badge/Node.js-24-417E38?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232a?logo=react)
![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite)
[![License](https://img.shields.io/badge/License-MIT-bcfc55)](LICENSE)

[Get started](#windows-11-quick-start) · [Roles](#roles) · [Deployment](#development-and-hosting) · [Author](#author)

</div>

![Owner dashboard showing daily attendance, payments and upcoming renewals with sample data](docs/overview.png)

GymNexaGen replaces a paper fee register with a shared record of who joined, who paid and who checked in. Each gym has its own account list. One sign-in screen routes users to the tools available for their role.

## Roles

Sign in with your own account. Owners create a gym and add staff. Members can request access using the owner’s gym code. Only the owner can grant access.

| Role | Try this first |
| --- | --- |
| Owner | Open Reports, compare 7 and 30 days, then export the workbook. |
| Reception | Record a payment, print the receipt and display a rotating attendance QR. |
| Trainer | Open an assigned member and edit the workout and meal plans. |
| Member | Check in, view the digital membership card and log today's weight. |

To check attendance, open Reception in one browser and Member in a private window. Enter the six-digit code from the reception screen. A second check-in on the same day is rejected.

## Member profiles

Both **Join a gym** and **Add member** accept an optional date of birth, address and photo. The browser crops the photo to a 320 × 320 JPEG before upload. The owner sees these fields while reviewing the request and in Member details after approval. The Members list shows full names, member IDs and membership status. Owners also see login approval reminders and blocked logins. Expired IDs appear in red. Select a row to see contact information, membership status and actions. Use **Members → select a member → Edit profile** to update existing records. Only the member and their gym owner have API access to those fields. Photos are stored separately in the local SQLite database, with authenticated access.

## Navigation and member removal

Use the phone or browser Back button to close a dialog or return to the previous workspace. The in-app Back button also moves one screen at a time.

Owners can select **Delete** next to **Renew** or open a member in **Members**. Check the name and email before selecting **Delete permanently**. This revokes access and removes the profile, training plans and weight history. Payment and attendance records remain under **Deleted member** so totals stay accurate. Rejoining creates a new profile.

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
4. Sign in or use **Join a gym** to request access. New gym owners can register a separate gym. Use the sign-out icon beside your name to switch roles. On mobile, open the menu first.
5. Press Ctrl+C to stop. Use the same launcher next time. Alternatively open a terminal in the folder containing server.cjs and run `node server.cjs`.

## First real gym

- Choose Create a gym. Use a unique email. Each email can have one role in one gym on this server.
- Owners can find their gym code under **Overview → Joining requests**. Members choose **Join a gym**, enter the code, their name, email and password, then select **Send request**. This does not start a session.
- Use **Requests** to approve or reject applications. Rejected requests remain available for reconsideration. Approving grants login. Membership validity still depends on payment.
- Use **Members → View → Block login** to revoke current sessions and stop check-ins. **Restore login** lets the member sign in again.
- Only owners can use Members → Add member. Older member accounts need one-time approval under Members → View → Approve login. Under Team the owner can create trainers and receptionists. Share initial passwords privately and have users change them in the sidebar.
- IDs turn red the day after expiry (India time). Expired members can sign in but cannot check in until renewal.
- Open Members and select a member to record fees and assign a trainer. Record only money already received. The app does not charge cards or verify UPI. A new plan starts today and counts today as day one. Renewals extend the paid period. Receipts use the browser print dialog. Choose Save as PDF.
- The trainer can edit both plans for assigned members. Members can view their plans and ID, calculate BMI and record one weight per day. Assigned trainers see recent weights.
- Show Attendance QR on the reception screen. Sign in as an active member in a different browser profile or private window. Choose Scan to check in. Scan or enter the six digits before they rotate. A short-lived code can be shared, so use desk supervision. Manual check-in is also available.
- Reports exports the selected daily range and all member, attendance and payment records to Excel. Dates use India time. Renewal prompts appear inside the app. There is no SMS, WhatsApp or email delivery.
- Changes persist in gymnexagen.sqlite. Stop the server before backing up that file. Keep backups and exported reports private.

## Development and hosting

Run `node test.cjs` for isolated API tests. To modify the frontend run `npm ci`, edit app.jsx and style.css, and run `npm run build`. Restart the server after backend edits. For testing an updated offline shell clear site data if needed.

The launcher binds only to this PC. For phone access use a Node host with persistent writable storage, one running server process and HTTPS. Set HOST, PORT, DB (persistent file path), and SECURE=1. Preserve the original Host header at the reverse proxy. Static hosting alone cannot run the API. Install from the browser menu where supported. The service worker caches static files only. Sign-in and all data access require a running server. QR camera access requires localhost or HTTPS.

This is a local MVP. Before handling real customer data online add account recovery and staff removal, audit logs and correction workflows, production rate limits and backups, and review access controls and privacy. No subscription billing, external notifications or online payment processing is included.

### Docker

```sh
docker build -t gymnexagen .
docker run --rm -p 127.0.0.1:3000:3000 -v gymnexagen-data:/data gymnexagen
```

Create your gym on first use. The named volume keeps records across restarts.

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

## Owner recovery codes

New gym registration starts a PDF download with 20 single-use codes. If your browser blocks the download, select **Download PDF** on the confirmation screen. Store the file privately, preferably offline. Anyone with a code and your email can reset your password.

- Existing owners can sign in and open **Settings → Security → Recovery Codes → Generate New Codes**. Enter the current password to create the first set or replace a lost set. Replacement immediately invalidates the entire previous set.
- **Settings → Security** shows the remaining count, last generation time and **Change Password**. Overview shows a reminder at three or fewer unused codes.
- To recover access, choose **Forgot password? → Owner recovery** and enter the registered email, one unused code and a new password. A successful reset consumes that code and signs out all sessions.
- Only the initial registration or generation response includes the codes. The database keeps SHA-256 hashes of the random codes. The PDF is generated locally in the browser and cannot be retrieved after leaving the screen.
- Set up codes while you still know your password. If you lose both your password and all codes, this method cannot recover your account.

## Owner-assisted member recovery

1. Verify the member in person. In **Members**, open their profile and check the member ID and registered contact details.
2. Select **Reset password**, enter your own owner password, and generate a code. Share it privately with the member. The latest code works once for 10 minutes. Blocking the member invalidates it.
3. The member chooses **Forgot password? → Member code**, enters their email and code, then sets a new password. Existing sessions are signed out. The owner cannot view the old or new password.

## Mobile password recovery

Registration requires a 10-digit Indian mobile number. Existing users can sign in and select **Add mobile number** with their current password. The registration form records the number without verifying it by SMS. Double-check it before saving.

**Forgot password?** uses the registered email and mobile number. Eligible users enter the SMS code and confirm their new password. The app accepts a code for up to five minutes, limits attempts and invalidates all sessions on success. Resetting a password never approves or unblocks a member.

Configure a dedicated Twilio Verify service for SMS and set the three secret values listed in [.env.example](.env.example) on the server. Use a six-digit code, enable the intended destination country, set spend controls and test delivery with a number you control. SMS usage may incur charges. Never commit credentials. For local testing use Node 24 with `node --env-file=.env server.cjs`. Without configuration, registration and sign-in still work and recovery reports that SMS is unavailable. Automated tests use a simulated provider only.
