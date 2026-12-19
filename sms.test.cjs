// No network or real SMS. Only the isolated child server loads this mock.
const assert = require("node:assert/strict");
if (require.main !== module) {
  global.fetch = async (url, opts) => {
    const form = new URLSearchParams(opts.body);
    const checking = url.endsWith("/VerificationCheck");
    assert.equal(
      checking ? form.get("VerificationSid") : form.get("To"),
      checking ? "VEtest" : "+919876543210",
    );
    return Response.json({
      sid: "VEtest",
      to: "+919876543210",
      status:
        checking && form.get("Code") === "312456" ? "approved" : "pending",
    });
  };
} else {
  const { spawn } = require("node:child_process");
  const server = spawn(
    process.execPath,
    ["--require", __filename, "server.cjs"],
    {
      env: {
        ...process.env,
        DB: ":memory:",
        PORT: "39327",
        TWILIO_ACCOUNT_SID: "ACtest",
        TWILIO_AUTH_TOKEN: "test",
        TWILIO_VERIFY_SERVICE_SID: "VAtest",
      },
    },
  );
  server.stdout.once("data", async () => {
    try {
      const account = { email: "owner@example.org", mobile: "9876543210" };
      let cookie = "";
      async function post(action, params, ok = true) {
        const resp = await fetch("http://127.0.0.1:39327/api", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie },
          body: JSON.stringify({ ...account, ...params, action }),
        });
        const result = await resp.json();
        assert.equal(resp.ok, ok, action + " " + result.error);
        if (resp.headers.has("set-cookie"))
          cookie = resp.headers.get("set-cookie").split(";")[0];
        return result;
      }
      const orig = { password: "previous123" };
      await post("register", { ...orig, name: "Owner", gym: "Example" });
      const reset = {
        otp: "312456",
        password: "changed456",
        confirm: "changed456",
      };
      await post("sendOTP", { mobile: "9876543200" });
      await post("resetPassword", reset, false);
      await post("sendOTP", {});
      await post("resetPassword", { ...reset, confirm: "different" }, false);
      await post("resetPassword", { ...reset, otp: "000000" }, false);
      await post("resetPassword", reset);
      await post("resetPassword", reset, false);
      assert.deepEqual(await post("load", {}), {});
      await post("login", orig, false);
      assert.equal((await post("login", reset)).me.role, "Owner");
      console.log("SMS reset, wrong code, replay and logout tests passed");
    } finally {
      server.kill();
    }
  });
}
