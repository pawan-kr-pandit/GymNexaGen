const assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const server = spawn(process.execPath, ["server.cjs"], {
  env: { ...process.env, PORT: "39477", NO_DEMO: "1", DB: ":memory:" },
});
function client() {
  let cookie = "";
  return async (action, data = {}, fail = false) => {
    const r = await fetch("http://127.0.0.1:39477/api", {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...data }),
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const j = await r.json();
    assert.equal(r.ok, !fail, action + " " + (j.error || ""));
    return j;
  };
}
server.stdout.once("data", async () => {
  try {
    const a = client(),
      b = client(),
      c = client(),
      t = client();
    const info = (name) => ({
      email: name + "@test.org",
      name,
      password: "test-password",
      gym: name,
    });
    const g = await a("register", info("first"));
    await b("register", info("second"));
    const m = await c("join", { ...info("member"), code: g.code });
    const member = m.me.id;
    const fee = { member, days: 30, method: "UPI", amount: 800 };
    await b("pay", fee, true);
    await c("pay", fee, true);
    await a("visit", { member }, true);
    const pay = await a("pay", fee);
    assert.equal(pay.payments.length, 1);
    assert.equal((await b("load")).payments.length, 0);
    const q = await a("qr");
    await c("scan", { pin: "000000" }, true);
    assert.equal((await c("scan", q)).visits.length, 1);
    await c("scan", q, true);
    await a("add", { ...info("coach"), role: "Trainer" });
    const tr = await t("login", info("coach"));
    assert.equal(tr.people.length, 1);
    await a("assign", { member, trainer: tr.me.id });
    await t("plan", { member, diet: "demo", workout: "squat" });
    assert.equal((await c("load")).me.workout, "squat");
    await c("password", { old: "test-password", password: "another-password" });
    await c("logout");
    assert.equal((await c("load")).me, undefined);
    await c("login", info("member"), true);
    await c("login", { ...info("member"), password: "another-password" });
    console.log("GymNexaGen API tests passed");
  } finally {
    server.kill();
  }
});
