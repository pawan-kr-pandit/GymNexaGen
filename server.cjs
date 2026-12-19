const { mobileNumber, recover } = require("./sms.cjs");
const { DatabaseSync } = require("node:sqlite"),
  http = require("node:http"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const db = new DatabaseSync(process.env.DB || "gymnexagen.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS gyms(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,hash TEXT,gym TEXT,id TEXT);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,until INTEGER)`);
const run = (s, ...v) => db.prepare(s).run(...v),
  get = (s, ...v) => db.prepare(s).get(...v);
const photos = {
  put: (id, data) => run("INSERT INTO photos VALUES(?,?)", id, data),
  remove: (id) => run("DELETE FROM photos WHERE id=?", id),
  read: (id) => get("SELECT data FROM photos WHERE id=?", id)?.data,
};
const uid = () => crypto.randomBytes(16).toString("hex"),
  day = (n = 0) =>
    new Date(Date.now() + 19800000 + n * 86400000).toISOString().slice(0, 10);
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
function field(v, len = 80) {
  check(
    typeof v === "string" && v.trim() && v.length <= len,
    "Check required fields and length",
  );
  return v.trim();
}
function password(p, salt = uid()) {
  check(
    typeof p === "string" && p.length >= 8 && p.length <= 128,
    "Use 8–128 characters for password",
  );
  return salt + ":" + crypto.scryptSync(p, salt, 64).toString("hex");
}
// Only accept the small JPEG preview, never the original camera file.
function validPortrait(bytes) {
  if (!bytes.startsWith("\xff\xd8") || !bytes.endsWith("\xff\xd9"))
    return false;
  const word = (i) => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  for (let i = 2; i + 10 < bytes.length;) {
    if (bytes.charCodeAt(i) !== 255) return false;
    const marker = bytes.charCodeAt(i + 1),
      length = word(i + 2);
    if (length < 2 || i + 2 + length > bytes.length) return false;
    if (marker === 192 || marker === 194)
      return length >= 8 && word(i + 5) === 320 && word(i + 7) === 320;
    i += length + 2;
  }
  return false;
}
function profileFields(u, b) {
  if (b.dob) {
    const dob = field(b.dob, 10);
    const timestamp = Date.parse(dob);
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(dob) &&
        Number.isFinite(timestamp) &&
        new Date(timestamp).toISOString().slice(0, 10) === dob &&
        dob < day() &&
        dob >= "1900-01-01",
      "Enter a valid date of birth in the past.",
    );
    u.dob = dob;
  } else delete u.dob;
  if (typeof b.address === "string" && b.address.trim())
    u.address = field(b.address, 300);
  else delete u.address;
  check(b.photo !== "processing", "Please wait for the photo preview.");
  if (b.photo || b.removePhoto === "yes") {
    if (b.photo) {
      const image = field(b.photo, 100000);
      check(
        /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image),
        "Choose a valid photo.",
      );
      const bytes = atob(image.split(",")[1]);
      check(validPortrait(bytes), "Invalid JPEG image.");
      const key = uid();
      photos.put(key, image);
      if (u.photoId) photos.remove(u.photoId);
      u.photoId = key;
    } else if (u.photoId) {
      photos.remove(u.photoId);
      delete u.photoId;
    }
  }
}
function person(g, b, role, applicant = false) {
  const email = field(b.email, 180).toLowerCase();
  check(
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
      !get("SELECT id FROM users WHERE email=?", email),
    "Invalid or already registered email",
  );
  const u = {
    id: uid(),
    name: field(b.name),
    role,
    email,
    mobile: mobileNumber(b.mobile),
    joined: day(),
  };
  run(
    "INSERT INTO users VALUES(?,?,?,?)",
    email,
    password(b.password),
    g.code,
    u.id,
  );
  if (role === "Member") profileFields(u, b);
  if (!applicant) g.people.push(u);
  return u;
}
function save(g) {
  run("INSERT OR REPLACE INTO gyms VALUES(?,?)", g.code, JSON.stringify(g));
}
function create(name, code = uid().slice(0, 10).toUpperCase()) {
  check(!get("SELECT id FROM gyms WHERE id=?", code), "Code unavailable");
  return { name: field(name), code, people: [], payments: [], visits: [] };
}
function pay(g, m, amount, days, method, date = day()) {
  check(
    Number.isInteger(amount) &&
      amount > 0 &&
      amount <= 10000000 &&
      Number.isInteger(days) &&
      days > 0 &&
      days <= 730 &&
      ["Cash", "UPI", "Card"].includes(method),
    "Check payment amount, days and method",
  );
  const from = m.expiry >= date ? m.expiry : date;
  m.expiry = new Date(
    Date.parse(from) +
      (days - (from === date && m.expiry !== date ? 1 : 0)) * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  g.payments.unshift({
    id: uid(),
    member: m.id,
    amount,
    days,
    method,
    date,
    expiry: m.expiry,
  });
}
const attempts = new Map(),
  qr = new Map();
// High-entropy random codes. Only digests live in the private gym record.
function backupDigest(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}
function issueBackups(g, id) {
  const codes = Array.from({ length: 20 }, () => uid().toUpperCase());
  g.ownerBackup = {
    id,
    generated: new Date().toISOString(),
    hashes: codes.map(backupDigest),
  };
  return codes.map((code) => code.match(/.{4}/g).join("-"));
}
function api(req, res, b) {
  let issued;
  // Older profiles do not record whether the owner added them.
  const canSignIn = (x) => x.role !== "Member" || x.ownerApproved === true;
  const token = req.headers.cookie?.match(/(?:^|; )gf=([a-f0-9]+)/)?.[1] || "";
  const cookie = (t) =>
    res.setHeader(
      "Set-Cookie",
      "gf=" +
        t +
        "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
        (t ? 43200 : 0) +
        (process.env.SECURE ? " ; Secure" : ""),
    );
  let user = get(
    "SELECT users.* FROM sessions JOIN users USING(email) WHERE token=? AND until>?",
    token,
    Date.now(),
  );
  const action = b.action;
  if (action === "logout") {
    run("DELETE FROM sessions WHERE token=?", token);
    cookie("");
    return {};
  }

  if (
    [
      "register",
      "login",
      "scan",
      "join",
      "ownerCode",
      "useOwnerCode",
      "recoverOwner",
      "generateBackups",
    ].includes(action)
  ) {
    const key = req.socket.remoteAddress + ":" + Math.floor(Date.now() / 60000);
    attempts.set(key, (attempts.get(key) || 0) + 1);
    check(attempts.get(key) <= 40, "Please try again in a minute");
  }
  if (action === "recoverOwner") {
    const invalid = "Check your owner email and use an unused recovery code.";
    const code = field(b.code, 64).replace(/[ -]/g, "").toUpperCase();
    const account = get(
      "SELECT * FROM users WHERE email=?",
      field(b.email, 180).toLowerCase(),
    );
    check(
      account && account.gym !== "DEMO" && /^[A-F0-9]{32}$/.test(code),
      invalid,
    );
    const gym = JSON.parse(
      get("SELECT data FROM gyms WHERE id=?", account.gym).data,
    );
    const batch = gym.ownerBackup;
    check(
      batch?.id === account.id &&
        gym.people.some((x) => x.id === account.id && x.role === "Owner"),
      invalid,
    );
    const index = batch.hashes.indexOf(backupDigest(code));
    check(index >= 0, invalid);
    check(
      typeof b.password === "string" &&
        b.password === b.confirm &&
        b.password.replace(/[ -]/g, "").toUpperCase() !== code,
      "Choose a new password and confirm it.",
    );
    const updated = password(b.password);
    batch.hashes.splice(index, 1);
    save(gym);
    run("UPDATE users SET hash=? WHERE email=?", updated, account.email);
    run("DELETE FROM sessions WHERE email=?", account.email);
    return { reset: true };
  }
  if (action === "useOwnerCode") {
    const invalid =
      "Invalid or expired code. Ask your gym owner for a new one.";
    const account = get(
      "SELECT * FROM users WHERE email=?",
      field(b.email, 180).toLowerCase(),
    );
    const code = field(b.code, 40).replace(/[ -]/g, "").toLowerCase();
    check(
      account && account.gym !== "DEMO" && /^[a-f0-9]{20}$/.test(code),
      invalid,
    );
    const gym = JSON.parse(
      get("SELECT data FROM gyms WHERE id=?", account.gym).data,
    );
    const profile = gym.people.find((x) => x.id === account.id);
    const ticket = gym.recovery?.[account.id];
    check(
      profile?.role === "Member" &&
        canSignIn(profile) &&
        !profile.blocked &&
        ticket &&
        ticket.expires > Date.now() &&
        ticket.version === account.hash.split(":")[0] &&
        password(code, ticket.hash.split(":")[0]) === ticket.hash,
      invalid,
    );
    check(
      b.password === b.confirm && b.password !== b.code && b.password !== code,
      "Choose a new password and confirm it.",
    );
    run(
      "UPDATE users SET hash=? WHERE email=?",
      password(b.password),
      profile.email,
    );
    run("DELETE FROM sessions WHERE email=?", profile.email);
    delete gym.recovery[profile.id];
    save(gym);
    return { reset: true };
  }
  if (action === "join") {
    const code = field(b.code, 16).toUpperCase();
    check(/^[A-F0-9]{10}$/.test(code), "Invalid gym code.");
    const gym = JSON.parse(
      get("SELECT data FROM gyms WHERE id=?", code)?.data || "null",
    );
    check(gym, "Invalid gym code.");
    gym.requests ||= [];
    const applicant = person(gym, b, "Member", true);
    // Keep applicants out of all membership and billing queries until approval.
    gym.requests.push({ ...applicant, status: "pending" });
    save(gym);
    return { submitted: true };
  }
  if (["register", "login"].includes(action)) {
    if (action === "login") {
      user = get(
        "SELECT * FROM users WHERE email=?",
        field(b.email, 180).toLowerCase(),
      );
      check(
        user &&
          user.gym !== "DEMO" &&
          password(b.password, user.hash.split(":")[0]) === user.hash,
        "Incorrect email or password",
      );
    } else {
      const g = create(b.gym);
      const u = person(g, b, "Owner");
      issued = issueBackups(g, u.id);
      save(g);
      user = { gym: g.code, id: u.id, email: u.email };
    }
    if (action === "login") {
      const gym = JSON.parse(
        get("SELECT data FROM gyms WHERE id=?", user.gym).data,
      );
      const profile = gym.people.find((x) => x.id === user.id);
      const request = gym.requests?.find((x) => x.id === user.id);
      check(
        !request,
        request?.status === "rejected"
          ? "Request rejected. Contact your gym owner."
          : "Request pending. Wait for owner approval.",
      );
      check(!profile?.blocked, "Login blocked. Contact your gym owner.");
      check(
        profile && canSignIn(profile),
        "Ask the gym owner to approve your login.",
      );
    }
    const t = uid();
    run("DELETE FROM sessions WHERE token=? OR until<=?", token, Date.now());
    run(
      "INSERT INTO sessions VALUES(?,?,?)",
      t,
      user.email,
      Date.now() + 43200000,
    );
    cookie(t);
  }
  // Deny sessions issued before the shared demo was retired.
  if (user?.gym === "DEMO") return {};
  if (!user) return {};
  const g = JSON.parse(get("SELECT data FROM gyms WHERE id=?", user.gym).data),
    me = g.people.find((x) => x.id === user.id);
  if (!me || !canSignIn(me)) {
    run("DELETE FROM sessions WHERE token=?", token);
    cookie("");
    return {};
  }
  const owner = me.role === "Owner",
    desk = owner || me.role === "Reception",
    trainer = me.role === "Trainer";
  const m = g.people.find((x) => x.id === b.member && x.role === "Member");
  const permit = (ok) => check(ok, "Access denied");
  if (action === "generateBackups") {
    permit(owner);
    check(
      password(b.old, user.hash.split(":")[0]) === user.hash,
      "Incorrect current password",
    );
    issued = issueBackups(g, me.id);
    save(g);
  }
  if (action === "memberPhoto") {
    const target = m || g.requests?.find((x) => x.id === b.member);
    permit(target && (owner || target.id === me.id) && target.photoId);
    return { photo: photos.read(target.photoId) || null };
  }
  if (action === "editProfile") {
    permit(owner && m);
    profileFields(m, b);
    save(g);
  }
  if (action === "ownerCode") {
    permit(owner && m && canSignIn(m) && !m.blocked);
    check(
      password(b.old, user.hash.split(":")[0]) === user.hash,
      "Incorrect owner password",
    );
    const account = get("SELECT * FROM users WHERE email=?", m.email);
    const code = uid().slice(0, 12) + uid().slice(0, 8);
    const expires = Date.now() + 10 * 60 * 1000;
    // Never include the private recovery map in a dashboard response.
    g.recovery ||= {};
    g.recovery[m.id] = {
      hash: password(code),
      expires,
      version: account.hash.split(":")[0],
    };
    save(g);
    return { code: code.toUpperCase().match(/.{4}/g).join("-"), expires };
  }
  if (action === "addMobile") {
    check(
      !me.mobile && password(b.old, user.hash.split(":")[0]) === user.hash,
      "Unable to add number. Check your current password.",
    );
    me.mobile = mobileNumber(b.mobile);
    save(g);
  }
  if (action === "password") {
    check(
      password(b.old, user.hash.split(":")[0]) === user.hash,
      "Incorrect current password",
    );
    run(
      "UPDATE users SET hash=? WHERE email=?",
      password(b.password),
      me.email,
    );
    run("DELETE FROM sessions WHERE email=? AND token<>?", me.email, token);
  }
  if (action === "weight") {
    permit(me.role === "Member");
    check(+b.kg > 0 && +b.kg <= 700, "Check weight");
    me.weights = { ...me.weights, [day()]: +b.kg };
    save(g);
  }
  if (action === "deleteMember") {
    permit(owner && m);
    check(b.confirm === m.id, "Confirm the selected member first");
    run("DELETE FROM sessions WHERE email=?", m.email);
    run("DELETE FROM users WHERE gym=? AND id=?", g.code, m.id);
    if (g.recovery) delete g.recovery[m.id];
    if (m.photoId) photos.remove(m.photoId);
    g.people = g.people.filter((x) => x.id !== m.id);
    // Keep historical totals, without retaining the member profile.
    for (const entry of [...g.payments, ...g.visits]) {
      if (entry.member === m.id) entry.member = "deleted-" + uid();
    }
    save(g);
  }
  if (action === "add") {
    permit(owner && ["Member", "Trainer", "Reception"].includes(b.role));
    const added = person(g, b, b.role);
    if (added.role === "Member") added.ownerApproved = true;
  }
  if (action === "reviewRequest") {
    const applicant = g.requests?.find((x) => x.id === b.applicant);
    permit(owner && applicant && ["approve", "reject"].includes(b.decision));
    check(applicant.status === b.status, "Request changed. Refresh the list.");
    if (b.decision === "approve") {
      g.requests = g.requests.filter((x) => x.id !== applicant.id);
      const { status, ...profile } = applicant;
      g.people.push({ ...profile, joined: day(), ownerApproved: true });
    } else {
      permit(applicant.status === "pending");
      applicant.status = "rejected";
    }
    save(g);
  }
  if (action === "blockMember") {
    permit(owner && m && m.ownerApproved);
    run("DELETE FROM sessions WHERE email=?", m.email);
    if (g.recovery) delete g.recovery[m.id];
    m.blocked = true;
    m.ownerApproved = false;
    save(g);
  }
  if (action === "approveMember") {
    permit(owner && m);
    run("DELETE FROM sessions WHERE email=?", m.email);
    m.blocked = false;
    m.ownerApproved = true;
    save(g);
  }
  if (action === "pay") {
    permit(desk && m);
    pay(g, m, +b.amount, +b.days, b.method);
  }
  if (action === "assign") {
    permit(
      owner &&
        m &&
        (!b.trainer ||
          g.people.some((x) => x.id === b.trainer && x.role === "Trainer")),
    );
    m.trainer = b.trainer;
  }
  if (action === "plan") {
    permit(m && (owner || (trainer && m.trainer === me.id)));
    m.workout = field(b.workout, 3000);
    m.diet = field(b.diet, 3000);
  }
  if (action === "qr") {
    permit(desk);
    let q = qr.get(g.code);
    if (!q || q.until < Date.now()) {
      q = {
        pin: String(crypto.randomInt(100000, 1000000)),
        until: Date.now() + 60000,
      };
      qr.set(g.code, q);
    }
    return q;
  }
  if (action === "scan" || action === "visit") {
    const who = action === "scan" ? me : m;
    if (action === "scan") {
      const q = qr.get(g.code);
      permit(me.role === "Member");
      check(
        q && q.until > Date.now() && q.pin === b.pin,
        "Invalid or expired code",
      );
    } else permit(desk && m);
    check(canSignIn(who), "Member access is not active.");
    check(who.expiry >= day(), "Membership inactive. Record a payment first.");
    check(
      !g.visits.some((x) => x.member === who.id && x.date === day()),
      "Already checked in today",
    );
    g.visits.unshift({
      date: day(),
      member: who.id,
      time: new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  }
  if (["add", "pay", "assign", "plan", "scan", "visit"].includes(action))
    save(g);
  const people = g.people
    .filter(
      (x) =>
        desk ||
        x === me ||
        (trainer ? x.trainer === me.id : x.id === me.trainer),
    )
    .map((x) => {
      if (x === me || owner) return x;
      if (trainer) {
        const { mobile, address, dob, photoId, ...profile } = x;
        return profile;
      }
      if (!desk) return { name: x.name, id: x.id, role: x.role };
      const { mobile, address, dob, photoId, workout, diet, weights, ...rest } =
        x;
      return rest;
    });
  return {
    ...(owner
      ? {
          code: g.code,
          requests: g.requests || [],
          backup: {
            remaining: g.ownerBackup?.hashes.length ?? 0,
            generated: g.ownerBackup?.generated ?? null,
          },
          ...(issued ? { issued } : {}),
        }
      : {}),
    name: g.name,
    today: day(),
    me,
    people,
    payments: trainer
      ? []
      : g.payments.filter((x) => desk || x.member === me.id),
    visits: g.visits.filter(
      (x) => desk || people.some((p) => p.id === x.member),
    ),
  };
}
const smsDb = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      run: () => stmt.run(),
      bind: (...args) => ({
        run: () => ({ meta: stmt.run(...args) }),
        first: () => stmt.get(...args),
      }),
    };
  },
};
function finishReset(user, updated) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const saved = run(
      "UPDATE users SET hash=? WHERE email=? AND id=? AND hash=?",
      updated,
      user.email,
      user.id,
      user.hash,
    );
    check(saved.changes === 1, "Account changed. Request a new OTP.");
    run("DELETE FROM sessions WHERE email=?", user.email);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  woff2: "font/woff2",
  webmanifest: "application/manifest+json",
};
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.url === "/api") {
      res.setHeader("Content-Type", "application/json");
      try {
        check(
          req.method === "POST" &&
            req.headers["content-type"] === "application/json" &&
            (!req.headers.origin ||
              new URL(req.headers.origin).host === req.headers.host),
          "Invalid request",
        );
        let raw = "";
        req.setEncoding("utf8");
        for await (const c of req) {
          raw += c;
          check(raw.length < 125000, "Request too large");
        }
        const body = JSON.parse(raw);
        if (["sendOTP", "resetPassword"].includes(body.action)) {
          const result = await recover(
            body,
            process.env,
            req.socket.remoteAddress,
            get,
            smsDb,
            password,
            finishReset,
          );
          res.end(JSON.stringify(result));
          return;
        }
        db.exec("BEGIN IMMEDIATE");
        try {
          const result = api(req, res, body);
          db.exec("COMMIT");
          res.end(JSON.stringify(result));
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      } catch (e) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({ error: e.code ? "Unable to save data" : e.message }),
        );
      }
      return;
    }
    const file = req.url === "/" ? "index.html" : req.url.slice(1);
    if (
      !/^[\w.-]+$/.test(file) ||
      !mime[file.split(".").pop()] ||
      !fs.existsSync("public/" + file)
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", mime[file.split(".").pop()]);
    fs.createReadStream("public/" + file).pipe(res);
  })
  .listen(process.env.PORT || 3000, process.env.HOST || "127.0.0.1", () =>
    console.log(
      "GymNexaGen ready at http://localhost:" + (process.env.PORT || 3000),
    ),
  );
