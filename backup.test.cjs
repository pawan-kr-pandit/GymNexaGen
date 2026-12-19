const assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const server = spawn(process.execPath, ["server.cjs"], {
  env: { ...process.env, PORT: "39480", DB: ":memory:" },
});
function client() {
  let cookie = "";
  return async (action, data = {}, fail = false) => {
    const r = await fetch("http://127.0.0.1:39480/api", {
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
      c = client();
    const info = (name) => ({
      email: name + "@test.org",
      name,
      password: "test-password",
      gym: name,
      mobile: "9876543210",
    });
    const g = await a("register", info("first"));
    await b("register", info("second"));
    await a("add", { ...info("member"), role: "Member" });
    const memberLogin = await c("login", info("member"));
    const ownerData = info("first");
    assert.equal(new Set(g.issued).size, 20);
    assert.equal(g.backup.remaining, 20);
    assert.ok(g.backup.generated);
    assert.equal(memberLogin.backup, undefined);
    assert.equal((await a("load")).issued, undefined);
    assert.equal(g.ownerBackup, undefined);
    await c("generateBackups", { old: ownerData.password }, true);
    await a("generateBackups", { old: "wrong-password" }, true);
    const otherSession = client();
    await otherSession("login", ownerData);
    const fresh = await a("generateBackups", { old: ownerData.password });
    assert.equal(new Set(fresh.issued).size, 20);
    const ownerReset = {
      email: ownerData.email,
      code: fresh.issued[0],
      password: "new-owner-password",
      confirm: "new-owner-password",
    };
    const guest = client();
    for (const changes of [
      { code: g.issued[0] },
      { email: info("second").email },
      { email: info("member").email },
      { confirm: "wrong-pass" },
    ])
      await guest("recoverOwner", { ...ownerReset, ...changes }, true);
    assert.equal((await a("load")).backup.remaining, 20);
    await guest("recoverOwner", ownerReset);
    assert.deepEqual(await a("load"), {});
    assert.deepEqual(await otherSession("load"), {});
    await guest("recoverOwner", ownerReset, true);
    await a("login", ownerData, true);
    const next = await a("login", ownerReset);
    assert.equal(next.backup.remaining, 19);
    assert.equal(next.issued, undefined);
    assert.equal(next.backup.generated, fresh.backup.generated);
    console.log("Owner backup tests passed");
  } finally {
    server.kill();
  }
});
