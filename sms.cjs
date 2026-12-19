// Shared by the Node server and the hosted worker. Never send provider secrets to the client.
function mobileNumber(input) {
  let value = typeof input === "string" ? input.replace(/[ ()-]/g, "") : "";
  value = value.replace(/^\+91/, "");
  if (!/^[6-9]\d{9}$/.test(value))
    throw Error("Enter a valid 10-digit Indian mobile number.");
  return "+91" + value;
}

async function recover(b, env, ip, get, db, hash, finish, send = fetch) {
  const {
    TWILIO_ACCOUNT_SID: account,
    TWILIO_AUTH_TOKEN: token,
    TWILIO_VERIFY_SERVICE_SID: service,
  } = env;
  if (!account || !token || !service)
    throw Error(
      "SMS recovery is not configured yet. Please contact your gym owner.",
    );
  const email = String(b.email || "")
    .trim()
    .toLowerCase();
  const phone = mobileNumber(b.mobile);
  const invalid = "Invalid or expired OTP. Request a new code.";
  const now = Date.now();
  const generic = { requested: true };
  const checkCode = b.action === "resetPassword";
  if (
    checkCode &&
    (typeof b.password !== "string" ||
      b.password.length < 8 ||
      b.password.length > 128 ||
      b.password !== b.confirm)
  )
    throw Error("Use matching passwords of 8–128 characters.");
  if (checkCode && !/^\d{4,10}$/.test(String(b.otp))) throw Error(invalid);
  const query = (sql, ...values) => db.prepare(sql).bind(...values);
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS sms_limits (key TEXT PRIMARY KEY, until INTEGER, hits INTEGER)",
    )
    .run();
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS sms_codes (id TEXT PRIMARY KEY, sid TEXT, expires INTEGER, tries INTEGER)",
    )
    .run();
  await query("DELETE FROM sms_limits WHERE until<=?", now).run();
  await query("DELETE FROM sms_codes WHERE expires<=?", now).run();
  async function limit(key, ms, n) {
    const result = await query(
      "INSERT INTO sms_limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=hits+1 WHERE hits<?",
      key,
      now + ms,
      n,
    ).run();
    return result.meta.changes === 1;
  }
  if (!(await limit("ip:" + ip, 600000, 25)))
    throw Error("Too many attempts. Please wait 10 minutes.");
  const user = get("SELECT * FROM users WHERE email=?", email);
  const gym =
    user &&
    user.gym !== "DEMO" &&
    JSON.parse(get("SELECT data FROM gyms WHERE id=?", user.gym).data);
  const member = gym?.people?.find((x) => x.id === user.id);
  const eligible =
    member &&
    member.mobile === phone &&
    (member.role !== "Member" || (member.ownerApproved && !member.blocked));
  if (!eligible) {
    if (checkCode) throw Error(invalid);
    return generic;
  }
  // The password salt changes on every password change, invalidating previous requests.
  const id = user.id + ":" + user.hash.split(":")[0];
  async function provider(path, params) {
    try {
      const response = await send(
        "https://verify.twilio.com/v2/Services/" +
          encodeURIComponent(service) +
          "/" +
          path,
        {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: "Basic " + btoa(account + ":" + token),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams(params).toString(),
        },
      );
      if (response.status === 404 && checkCode) return {};
      if (!response.ok) throw Error();
      return await response.json();
    } catch {
      throw Error("SMS verification is unavailable. Please try again later.");
    }
  }
  if (!checkCode) {
    if (
      !(await limit("minute:" + phone, 60000, 1)) ||
      !(await limit("hour:" + phone, 3600000, 5))
    )
      return generic;
    const verification = await provider("Verifications", {
      To: phone,
      Channel: "sms",
    });
    if (verification.status !== "pending" || !verification.sid)
      throw Error("SMS could not be sent.");
    await query(
      "INSERT OR REPLACE INTO sms_codes VALUES(?,?,?,0)",
      id,
      verification.sid,
      now + 300000,
    ).run();
    return generic;
  }
  const record = await query("SELECT * FROM sms_codes WHERE id=?", id).first();
  if (!record) throw Error(invalid);
  const attempt = await query(
    "UPDATE sms_codes SET tries=tries+1 WHERE id=? AND sid=? AND expires>? AND tries<5",
    id,
    record.sid,
    now,
  ).run();
  if (!attempt.meta.changes) throw Error(invalid);
  const verified = await provider("VerificationCheck", {
    VerificationSid: record.sid,
    Code: String(b.otp),
  });
  if (
    verified.status !== "approved" ||
    verified.to !== phone ||
    verified.sid !== record.sid
  )
    throw Error(invalid);
  const updated = await hash(b.password);
  const consumed = await query(
    "DELETE FROM sms_codes WHERE id=? AND sid=? AND expires>?",
    id,
    record.sid,
    Date.now(),
  ).run();
  if (!consumed.meta.changes) throw Error(invalid);
  finish(user, updated);
  return { reset: true };
}
module.exports = { mobileNumber, recover };
