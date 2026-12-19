# GymNexaGen operator guide

[Project home](../README.md) · [Account recovery](#owner-recovery-codes) · [Member profiles](#member-profiles)

## Set up a gym

1. Choose **Create a gym**. Enter a unique email, your mobile number and a password. Each email can hold one role in one gym per server.
2. Save the recovery PDF privately. Never share these codes with staff or members.
3. Open **Team** to create trainer or reception accounts. Share initial passwords privately and have each staff member change theirs after signing in.
4. Share the **gym code** from **Overview → Joining requests** with prospective members. This code lets them request access. It cannot reset a password.

## Approve a member

Members choose **Join a gym**, enter the gym code and registration details, then select **Send request**. In **Requests**, an owner can approve, reject or reconsider a rejected application. Alternatively, owners can register a member directly under **Members → Add member**.

**Login approval and paid membership are separate.** An active plan can still show **Login approval needed** for an older account. Open the member’s details and choose **Approve login** after verifying their identity. **Block login** closes sessions and prevents check-ins. **Restore login** restores access.

## Member profiles

Both **Join a gym** and **Add member** accept an optional date of birth, address and photo. The browser crops the photo to a 320 × 320 JPEG before upload. The owner sees these fields while reviewing the request and in Member details after approval. The Members list shows full names, member IDs and membership status. Owners also see login approval reminders and blocked logins. Expired IDs appear in red. Select a row to see contact information, membership status and actions. Use **Members → select a member → Edit profile** to update existing records. Only the member and their gym owner have API access to those fields. Photos are stored separately in the local SQLite database, with authenticated access.

## Navigation and member removal

Use the phone or browser Back button to close a dialog or return to the previous workspace. The in-app Back button also moves one screen at a time.

Owners can select **Delete** next to **Renew** or open a member in **Members**. Check the name and email before selecting **Delete permanently**. This revokes access and removes the profile, training plans and weight history. Payment and attendance records remain under **Deleted member** so totals stay accurate. Rejoining creates a new profile.

## Payments and renewals

Open a member and choose **Record payment**. Enter only money already received. The app records payments without charging cards or verifying UPI. A new plan counts today as day one. A renewal extends the paid period. Use the receipt print dialog to save a PDF.

A member ID turns red the day after expiry in India. An approved member with an expired plan can still sign in. Check-in requires renewal.

## Attendance and training

Open **Attendance QR** at the desk. An active member can scan the rotating code or type the six digits. Use separate browser profiles to test both roles. The app rejects a second check-in on the same day. Supervise the desk because a short-lived code can be shared. Staff can also check members in manually.

Owners assign trainers in member details. Trainers can edit workout and meal plans and see recent weights for assigned members. Members can view their plans and ID, calculate BMI and log one weight per day.

## Reports

Owners can compare 7 or 30 days of attendance. Excel exports include the selected daily summary and the full member, visit and payment records. Dates follow India time. Keep these workbooks private. Renewal reminders appear inside the app.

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

**Forgot password? → Use SMS** uses the registered email and mobile number. Eligible users enter the SMS code and confirm their new password. The app accepts a code for up to five minutes, limits attempts and invalidates all sessions on success. Resetting a password never approves or unblocks a member.

Configure a dedicated Twilio Verify service for SMS and set the three secret values listed in [.env.example](../.env.example) on the server. Use a six-digit code, enable the intended destination country, set spend controls and test delivery with a number you control. SMS usage may incur charges. Never commit credentials. For local testing use Node 24 with `node --env-file=.env server.cjs`. Without configuration, registration and sign-in still work and recovery reports that SMS is unavailable. Automated tests use a simulated provider only.
