const assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const server = spawn(process.execPath, ["server.cjs"], {
  env: { ...process.env, PORT: "39477", DB: ":memory:" },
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
      mobile: "9876543210",
    });
    assert.deepEqual(await a("load"), {});
    await a("join", { ...info("new"), code: "DEMO" }, true);
    await a("register", { ...info("invalid"), mobile: "123" }, true);
    const g = await a("register", info("first"));
    assert.equal(g.me.mobile, "+919876543210");
    await b("register", info("second"));
    await c("join", { ...info("member"), code: "ANYCODE" }, true);
    const details = { dob: "2000-02-29", address: "Test Street, Raipur" };
    await c(
      "join",
      { ...info("bad-date"), code: g.code, dob: "2001-02-29" },
      true,
    );
    await c(
      "join",
      {
        ...info("bad-file"),
        code: g.code,
        photo: "data:text/plain;base64,WA==",
      },
      true,
    );
    const request = await c("join", {
      ...details,
      ...info("member"),
      code: g.code.toLowerCase(),
      role: "Owner",
      ownerApproved: true,
    });
    assert.deepEqual(request, { submitted: true });
    assert.deepEqual(await c("load"), {});
    await c("login", info("member"), true);
    const pending = await a("load");
    assert.equal(pending.people.length, 1);
    const applicant = pending.requests[0].id;
    assert.equal(pending.requests[0].dob, details.dob);
    const review = { applicant, status: "pending", decision: "approve" };
    await b("reviewRequest", review, true);
    await a(
      "pay",
      { member: applicant, amount: 200, days: 30, method: "Cash" },
      true,
    );
    await a("reviewRequest", { ...review, decision: "reject" });
    await a("reviewRequest", review, true);
    await c("login", info("member"), true);
    await a("reviewRequest", { ...review, status: "rejected" });
    await a("reviewRequest", review, true);
    const m = await c("login", info("member"));
    assert.equal(m.me.ownerApproved, true);
    assert.equal(m.me.role, "Member");
    assert.equal(m.requests, undefined);
    assert.equal(m.code, undefined);
    const member = m.me.id;
    assert.equal(m.me.address, details.address);
    assert.equal(
      (await a("load")).people.find((x) => x.id === member).dob,
      details.dob,
    );
    await b("editProfile", { member, ...details }, true);
    await c("editProfile", { member, ...details }, true);
    await a("editProfile", { member, ...details, address: "Updated address" });
    assert.equal((await c("load")).me.address, "Updated address");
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
    const remove = { member, confirm: member };
    const desk = client();
    await a("add", { ...info("desk"), role: "Reception" });
    const staff = await desk("login", info("desk"));
    assert.equal(staff.requests, undefined);
    for (const staffUser of [desk, t]) {
      const view = (await staffUser("load")).people.find(
        (x) => x.id === member,
      );
      assert.ok(view && !view.dob && !view.address && !view.photoId);
      await staffUser("memberPhoto", { member }, true);
    }
    assert.ok(staff.people.every((x) => x.id === staff.me.id || !x.mobile));
    await desk("reviewRequest", review, true);
    await desk("blockMember", { member }, true);
    const issue = { member, old: "test-password" };
    for (const other of [b, c, desk, t]) await other("ownerCode", issue, true);
    await a("ownerCode", { ...issue, old: "wrong-pass" }, true);
    const firstCode = await a("ownerCode", issue);
    const reset = {
      email: info("member").email,
      code: firstCode.code,
      password: "fresh-pass-01",
      confirm: "fresh-pass-01",
    };
    assert.ok(!JSON.stringify(await a("load")).includes(reset.code));
    const newer = await a("ownerCode", issue);
    await c("useOwnerCode", reset, true);
    await a("blockMember", { member });
    await a("ownerCode", issue, true);
    await c("useOwnerCode", { ...reset, code: newer.code }, true);
    assert.deepEqual(await c("load"), {});
    await c("login", { ...info("member"), password: "another-password" }, true);
    await a("approveMember", { member });
    await c("login", { ...info("member"), password: "another-password" });
    await c("useOwnerCode", { ...reset, code: newer.code }, true);
    const code = (await a("ownerCode", issue)).code;
    await c(
      "useOwnerCode",
      { ...reset, code, email: info("coach").email },
      true,
    );
    await c("useOwnerCode", { ...reset, code, confirm: "not-the-same" }, true);
    await client()("useOwnerCode", { ...reset, code });
    assert.deepEqual(await c("load"), {});
    await c("useOwnerCode", { ...reset, code }, true);
    await c("login", { ...info("member"), password: "another-password" }, true);
    await c("login", { email: reset.email, password: reset.password });
    await desk("add", { ...info("outsider"), role: "Member" }, true);
    for (const other of [b, t, c, desk])
      await other("approveMember", { member }, true);
    for (const other of [b, t, c, desk])
      await other("deleteMember", remove, true);
    await a("deleteMember", { member }, true);
    const after = await a("deleteMember", remove);
    assert.equal(
      after.people.some((x) => x.id === member),
      false,
    );
    assert.equal(after.payments[0].amount, 800);
    assert.equal(after.visits.length, 1);
    assert.equal(JSON.stringify(after).includes(member), false);
    assert.equal((await c("load")).me, undefined);
    await c("login", { ...info("member"), password: "another-password" }, true);
    await a("deleteMember", remove, true);
    await a("add", { ...info("member"), role: "Member" });
    const rejoined = await c("login", info("member"));
    assert.notEqual(rejoined.me.id, member);
    assert.equal(rejoined.payments.length, 0);
    console.log("GymNexaGen API tests passed");
  } finally {
    server.kill();
  }
});
