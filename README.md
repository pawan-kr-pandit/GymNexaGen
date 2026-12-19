<div align="center">

<img src="public/192.png" width="76" alt="GymNexaGen logo">

# GymNexaGen

**Track gym memberships, payments and attendance from the front desk or a phone.**

[![CI](https://github.com/pawan-kr-pandit/GymNexaGen/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pawan-kr-pandit/GymNexaGen/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-24-417E38?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232a?logo=react)
![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite)
[![License](https://img.shields.io/badge/License-MIT-bcfc55)](LICENSE)

**[Open GymNexaGen](https://gymnexagen.bladedcow10.chatgpt.site)** · [Quick start](#quick-start) · [Operator guide](docs/guide.md) · [Development and deployment](docs/development.md)

</div>

![Owner dashboard with today's check-ins, monthly revenue, a weekly attendance chart and upcoming renewals](docs/overview.png)

*The screenshots use fictional gym records. The hosted app uses real accounts. For a private test, run the app locally.*

## What each role can do

| Role | Daily tasks |
| --- | --- |
| **Owner** | Approve requests, manage staff, assign trainers, review renewals and export Excel reports. |
| **Reception** | Record payments, print receipts, display the attendance QR and check members in. |
| **Trainer** | Update workout and meal plans for assigned members and review weight history. |
| **Member** | Scan in, open a digital ID, check validity, view plans and log weight. |

Each gym has its own member list and records. Owners control login approval separately from paid membership. The app records fees already collected. It does not process payments.

## Quick start

### Windows 11

1. Install [Node.js 24](https://nodejs.org/) and [download the project ZIP](https://github.com/pawan-kr-pandit/GymNexaGen/archive/refs/heads/main.zip).
2. Extract the entire folder and double-click **Start-GymNexaGen.bat**.
3. Keep the terminal open. If the browser does not open automatically, visit [localhost on port 3000](http://127.0.0.1:3000). Press **Ctrl+C** to stop.

### Terminal

The repository includes the built client. You can start the server without downloading npm packages.

```sh
git clone https://github.com/pawan-kr-pandit/GymNexaGen.git
cd GymNexaGen
node server.cjs
```

Open [the local app](http://127.0.0.1:3000). Local data stays in `gymnexagen.sqlite` and is separate from the hosted site.

## Try the first check-in

1. Select **Create a gym** and save your private recovery PDF.
2. Find the gym code under **Overview → Joining requests**. In a private browser window, choose **Join a gym** and apply with a different email.
3. In the owner window, approve the request under **Requests**. Open the member under **Members** and record a test payment on your local instance.
4. Open **Attendance QR**. Sign in as the member in the private window and enter the six-digit code under **Scan to check in**.

## Members and account security

<p align="center">
  <img src="docs/members.png" width="36%" alt="Member directory with active, expired and login approval indicators">
  &nbsp;&nbsp;
  <img src="docs/settings.png" width="36%" alt="Owner security settings with remaining recovery codes and password controls">
</p>

Search by name or member ID. Expired IDs turn red. Open a row for the photo, contact details, plan and actions. [See how approvals and renewals work](docs/guide.md#approve-a-member).

| Password recovery | How it works |
| --- | --- |
| [Owner](docs/guide.md#owner-recovery-codes) | Registration creates 20 single-use codes. Existing owners can generate a set under **Settings → Security** using their current password. |
| [Member](docs/guide.md#owner-assisted-member-recovery) | After verifying identity, the owner can issue a one-time code valid for 10 minutes. |
| [Optional SMS](docs/guide.md#mobile-password-recovery) | Requires a configured Twilio Verify service. The two code-based methods above work without SMS. |

> [!IMPORTANT]
> Save the owner PDF privately. A replacement set invalidates all previous codes. Never share a recovery code when someone asks for your gym code.

## For developers

Run `npm ci`, `npm run build` and `npm test` to rebuild and verify the project. See the [developer guide](docs/development.md) for the source map, Docker commands, environment variables and hosting limits.

## Author

**Pawan Kumar Pandit** · [GitHub](https://github.com/pawan-kr-pandit) · [LinkedIn](https://www.linkedin.com/in/pawan-kumar-pandit-651954302/)

## License

Copyright © 2026 Pawan Kumar Pandit. Distributed under the [MIT License](LICENSE). Bundled dependencies retain their [third-party notices](ThirdParty.txt).
