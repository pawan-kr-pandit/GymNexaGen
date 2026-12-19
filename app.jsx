import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Settings,
  ShieldCheck,
  LayoutDashboard,
  Users,
  ScanLine,
  Wallet,
  CalendarClock,
  Dumbbell,
  LogOut,
  Plus,
  Menu,
  X,
  ArrowUpRight,
  Sun,
  Moon,
  Download,
  Search,
  Check,
  ChevronRight,
  ArrowLeft,
  Trash2,
  ChartNoAxesCombined,
  UserCheck,
  IndianRupee,
  Building2,
  CalendarDays,
  Printer,
  Activity,
  QrCode,
  UserPlus,
  IdCard,
} from "lucide-react";
import QR from "qrcode";
import jsQR from "jsqr";
import * as XLSX from "xlsx";
import "./style.css";
import { downloadCodes } from "./recovery-pdf.js";
const money = (n) => "₹" + n.toLocaleString("en-IN"),
  date = (s) =>
    s
      ? new Date(s).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        })
      : "No plan";
const initials = (s) =>
  s
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
const logo = (
  <div className="logo">
    <img width="36" src="/192.png" />
    GymNexaGen
  </div>
);
async function api(action, data = {}) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, action }),
  });
  const v = await r.json();
  if (v.error) throw Error(v.error);
  return v;
}
function Field({ label, name, type = "text", options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select name={name} {...props}>
          {options.map((x) => (
            <option key={x[0]} value={x[0]}>
              {x[1]}
            </option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea name={name} required rows="5" maxLength="3000" {...props} />
      ) : (
        <input
          type={type}
          required
          name={name}
          maxLength={type === "password" ? 128 : 80}
          {...props}
        />
      )}
    </label>
  );
}
const mobileField = (
  <Field
    type="tel"
    name="mobile"
    label="Mobile number (+91)"
    placeholder="10-digit mobile number"
    inputMode="tel"
    autoComplete="tel-national"
    maxLength={16}
  />
);
function Portrait({ person }) {
  const [image, display] = state("");
  const node = useRef(null);
  effect(() => {
    let live = true;
    if (!person.photoId) return;
    function load() {
      api("memberPhoto", { member: person.id })
        .then((v) => {
          if (live) display(v.photo);
        })
        .catch(() => {});
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(node.current);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [person.id, person.photoId]);
  return (
    <span
      ref={node}
      className={"ava portrait a" + (person.name.charCodeAt(0) % 4)}
    >
      {image ? (
        <img src={image} alt={person.name + " profile"} />
      ) : (
        initials(person.name)
      )}
    </span>
  );
}
function ProfileFields({ person }) {
  const [photo, preview] = state(""),
    [error, warn] = state(""),
    [remove, clear] = state(false);
  const picker = useRef(null);
  const generation = useRef(0);
  async function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    const id = ++generation.current;
    warn("");
    preview("processing");
    let image;
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 10 * 1024 * 1024
      )
        throw Error();
      image = await createImageBitmap(file);
      if (id !== generation.current) return;
      const size = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 320;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 320, 320);
      ctx.drawImage(
        image,
        (image.width - size) / 2,
        (image.height - size) / 2,
        size,
        size,
        0,
        0,
        320,
        320,
      );
      let jpeg = canvas.toDataURL("image/jpeg", 0.85);
      if (jpeg.length > 99000) jpeg = canvas.toDataURL("image/jpeg", 0.58);
      if (jpeg.length > 99000) throw Error();
      preview(jpeg);
      clear(false);
    } catch {
      if (id === generation.current) {
        preview("");
        warn("Choose a JPG, PNG or WebP under 10 MB.");
        picker.current.value = "";
      }
    } finally {
      image?.close();
    }
  }
  return (
    <fieldset className="profile-fields">
      <legend>Member profile · Optional</legend>
      <label>
        Date of birth
        <input
          type="date"
          name="dob"
          min="1900-01-01"
          max={new Date(Date.now() + 19800000 - 86400000)
            .toISOString()
            .slice(0, 10)}
          defaultValue={person?.dob || ""}
        />
      </label>
      <label>
        Address
        <textarea
          name="address"
          rows={2}
          maxLength={300}
          placeholder="Street, city, state and PIN code"
          defaultValue={person?.address || ""}
        />
      </label>
      <div className="photo-tools">
        {photo && photo !== "processing" ? (
          <img className="preview-photo" src={photo} alt="Photo preview" />
        ) : person?.photoId && !remove ? (
          <Portrait key={person.photoId} person={person} />
        ) : null}
        <button type="button" onClick={() => picker.current.click()}>
          {photo === "processing"
            ? "Preparing…"
            : photo || (person?.photoId && !remove)
              ? "Change photo"
              : "Add photo"}
        </button>
        {(photo || (person?.photoId && !remove)) && (
          <button
            type="button"
            className="link"
            onClick={() => {
              generation.current++;
              picker.current.value = "";
              preview("");
              clear(true);
              warn("");
            }}
          >
            Remove
          </button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        aria-label="Member photo"
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={choose}
      />
      <input type="hidden" name="photo" value={photo} />
      <input type="hidden" name="removePhoto" value={remove ? "yes" : "no"} />
      {error && <p role="alert">{error}</p>}
      <p>
        JPG, PNG or WebP up to 10 MB. These details are visible to the gym owner
        and the member only.
      </p>
    </fieldset>
  );
}
function PersonalDetails({ person }) {
  return (
    <div className="personal-details">
      <p>
        <b>DOB</b> {person.dob ? date(person.dob) : "Not provided"}
      </p>
      <p>
        <b>Address</b> {person.address || "Not provided"}
      </p>
    </div>
  );
}
const identity = (
  <>
    <Field name="name" label="Full name" />
    {mobileField}
    <Field type="email" label="Email address" name="email" />
    <Field
      name="password"
      label="Password"
      type="password"
      minLength="8"
      placeholder="At least 8 characters"
    />
  </>
);
function OwnerCode({ member, close }) {
  const [ticket, setTicket] = state(null),
    [error, warn] = state(""),
    [busy, lock] = state(false);
  effect(() => {
    if (!ticket) return;
    const timer = setTimeout(
      () => {
        setTicket(null);
        warn("Code expired. Generate a new one if needed.");
      },
      Math.max(0, ticket.expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [ticket]);
  async function generate(e) {
    e.preventDefault();
    if (busy) return;
    const old = new FormData(e.currentTarget).get("old");
    e.currentTarget.reset();
    lock(true);
    warn("");
    try {
      setTicket(await api("ownerCode", { member: member.id, old }));
    } catch (err) {
      warn(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <h2>{member.name}</h2>
      <p>{member.email}</p>
      {ticket ? (
        <div className="approval-box">
          <p>One-time reset code · Valid for 10 minutes</p>
          <strong className="recovery-code">{ticket.code}</strong>
          <p>
            Share privately with this member. They can use Forgot password? →
            Member code. Closing this window hides the code.
          </p>
          <button className="primary" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <form className="approval-box" onSubmit={generate}>
          <p>
            Verify the member’s identity first. A new code replaces their
            previous code. Their password changes only when they redeem it.
          </p>
          <Field
            name="old"
            label="Your owner password"
            type="password"
            autoComplete="current-password"
          />
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="primary">
            Generate reset code
          </button>
        </form>
      )}
    </>
  );
}
function Recovery({ set }) {
  const [method, switchMethod] = state("Member code");
  const useBackup = method === "Owner recovery";
  const ownerMode = method !== "Use SMS";
  const [target, save] = state(null),
    [message, report] = state(""),
    [busy, lock] = state(false),
    [seconds, tick] = state(0),
    [done, complete] = state(false);
  effect(() => {
    if (seconds > 0) {
      const t = setTimeout(() => tick(seconds - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [seconds]);
  async function send(data) {
    await api("sendOTP", data);
    save(data);
    tick(60);
    report(
      "If the details match an eligible account, check your phone for an SMS. The code expires in 5 minutes.",
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    lock(true);
    report("");
    try {
      const data = Object.fromEntries(new FormData(e.target));
      if (!target && !ownerMode) await send(data);
      else {
        if (data.password !== data.confirm)
          throw Error("Passwords do not match.");
        await api(
          useBackup
            ? "recoverOwner"
            : ownerMode
              ? "useOwnerCode"
              : "resetPassword",
          {
            ...target,
            ...data,
          },
        );
        complete(true);
        save(null);
      }
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <form
      key={done ? "done" : ownerMode ? method : target ? "otp" : "start"}
      onSubmit={submit}
    >
      <h2>
        {done
          ? "Password updated"
          : target
            ? "Reset password"
            : "Forgot password?"}
      </h2>
      {done ? (
        <p>
          All previous sessions have been signed out. Sign in with your new
          password.
        </p>
      ) : (
        <>
          {!target && (
            <div className="recovery-tabs">
              {["Member code", "Use SMS", "Owner recovery"].map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={method === option}
                  disabled={busy}
                  onClick={() => {
                    switchMethod(option);
                    report("");
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          {target || ownerMode ? (
            <>
              {ownerMode ? (
                <>
                  <p>
                    {useBackup
                      ? "Gym owners only. Enter an unused code from your recovery PDF and your registered email."
                      : "Ask your gym owner for a one-time reset code. Enter it here with your registered email."}
                  </p>
                  <Field name="email" label="Email address" type="email" />
                  <Field
                    name="code"
                    label={useBackup ? "Recovery code" : "Owner reset code"}
                    autoComplete="one-time-code"
                    maxLength={40}
                    placeholder={
                      useBackup
                        ? "Enter one code from your PDF"
                        : "XXXX-XXXX-XXXX-XXXX-XXXX"
                    }
                  />
                </>
              ) : (
                <Field
                  name="otp"
                  label="SMS verification code"
                  pattern="[0-9]{4,10}"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                />
              )}
              <Field
                name="password"
                label="New password"
                type="password"
                autoComplete="new-password"
                minLength="8"
              />
              <Field
                name="confirm"
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                minLength="8"
              />
            </>
          ) : (
            <>
              <p>
                Enter the email and mobile number registered to your account.
              </p>
              <Field name="email" type="email" label="Email address" />
              {mobileField}
            </>
          )}
          {message && <p role="status">{message}</p>}
          <button className="primary" disabled={busy}>
            {busy
              ? "Please wait…"
              : target || ownerMode
                ? "Reset password"
                : "Send OTP"}
          </button>
          {target && (
            <button
              type="button"
              disabled={busy || seconds > 0}
              onClick={async () => {
                lock(true);
                try {
                  await send(target);
                } catch (e) {
                  report(e.message);
                } finally {
                  lock(false);
                }
              }}
            >
              {seconds ? "Resend in " + seconds + "s" : "Resend OTP"}
            </button>
          )}
        </>
      )}
      <button className="link" type="button" onClick={() => set("login")}>
        Back to sign in
      </button>
    </form>
  );
}
function Auth({ act, busy, mode, set }) {
  return (
    <div className="auth">
      <section>
        {logo}
        <div>
          <small>CLUB MANAGEMENT / 01</small>
          <h1>
            Your gym.
            <br />
            <em>In motion.</em>
          </h1>
          <p>Members, training and payments in one place.</p>
        </div>
        <div className="stripes">
          {Array.from({ length: 16 }, (_, i) => (
            <i
              key={i}
              style={{ height: 40 + Math.sin(i * 0.44 + 4) * 32 + "%" }}
            />
          ))}
        </div>
      </section>
      {mode === "forgot" ? (
        <Recovery set={set} />
      ) : (
        <form onSubmit={(e) => act(mode, e)}>
          <h2>
            {
              {
                login: "Welcome back",
                join: "Join a gym",
                register: "Create your gym",
              }[mode]
            }
          </h2>
          {mode === "join" && (
            <>
              <p>
                Enter the code from your gym owner. You can sign in after
                approval.
              </p>
              <Field
                name="code"
                label="Gym code"
                autoCapitalize="characters"
                maxLength={10}
              />
            </>
          )}
          {mode === "register" && <Field name="gym" label="Gym name" />}
          {mode === "login" && (
            <p>New member? Request access with your gym code.</p>
          )}
          {mode === "login" ? (
            <>
              <Field type="email" name="email" label="Email address" />
              <Field name="password" type="password" label="Password" />
              <button
                type="button"
                className="link forgot-link"
                onClick={() => set("forgot")}
              >
                Forgot password?
              </button>
            </>
          ) : (
            <>
              {identity}
              {mode === "join" && <ProfileFields />}
            </>
          )}
          <button disabled={busy} className="primary">
            {mode === "login"
              ? "Sign in"
              : mode === "join"
                ? "Send request"
                : "Create account"}
            <ArrowUpRight />
          </button>
          <div className="row">
            {["login", "join", "register"]
              .filter((x) => x !== mode)
              .map((x) => (
                <button
                  type="button"
                  className="link"
                  key={x}
                  onClick={() => set(x)}
                >
                  {
                    {
                      login: "Sign in",
                      join: "Join a gym",
                      register: "Create a gym",
                    }[x]
                  }
                </button>
              ))}
          </div>
        </form>
      )}
    </div>
  );
}
function LiveQR() {
  const [v, set] = state({});
  effect(() => {
    let live = true;
    async function load() {
      try {
        const q = await api("qr");
        const src = await QR.toDataURL(q.pin, { width: 250 });
        if (live) set({ ...q, src });
      } catch {
        set({});
      }
    }
    load();
    const t = setInterval(load, 2000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);
  return (
    <div className="center">
      {v.src && <img src={v.src} />}
      <h2>{v.pin || "Connecting…"}</h2>
      <p>
        Scan in the member panel or enter this code. Refreshes every minute.
      </p>
    </div>
  );
}
function Camera({ scan }) {
  const ref = useRef(),
    [msg, set] = state("Allow camera access or enter the code below.");
  effect(() => {
    let stream,
      t,
      dead = false;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (dead) return stream.getTracks().forEach((x) => x.stop());
        const video = ref.current;
        video.srcObject = stream;
        await video.play();
        if (dead) return;
        const c = document.createElement("canvas"),
          ctx = c.getContext("2d", { willReadFrequently: true });
        c.width = 480;
        c.height = 360;
        t = setInterval(() => {
          ctx.drawImage(video, 0, 0, 480, 360);
          const q = jsQR(ctx.getImageData(0, 0, 480, 360).data, 480, 360);
          if (q && /^\d{6}$/.test(q.data)) {
            clearInterval(t);
            scan(q.data);
          }
        }, 350);
      } catch {
        set("Camera unavailable. Enter the reception code.");
      }
    }
    start();
    return () => {
      dead = true;
      clearInterval(t);
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, []);
  return (
    <>
      <video muted playsInline ref={ref} />
      <p>{msg}</p>
    </>
  );
}
function SaveCodes({ batch, finish }) {
  const download = () => downloadCodes(batch.codes, batch.generated);
  const [error, warn] = state("");
  const requestDownload = () => {
    try {
      download();
    } catch {
      warn("Download unavailable. Save the codes below manually.");
    }
  };
  const started = useRef(false);
  effect(() => {
    if (!started.current) {
      started.current = true;
      requestDownload();
    }
  }, []);
  return (
    <div className="backup-screen">
      <article className="security-card">
        <small>OWNER SECURITY</small>
        <h2>Save your recovery codes</h2>
        <p>
          Keep these 20 single-use codes somewhere private. Each one can reset
          your owner password. You cannot view them again after leaving this
          screen.
        </p>
        <button className="primary" onClick={requestDownload}>
          <Download />
          Download PDF
        </button>
        {error && <p role="alert">{error}</p>}
        <details>
          <summary>View 20 codes</summary>
          {batch.codes.map((code) => (
            <code key={code}>{code}</code>
          ))}
        </details>
        <button onClick={finish}>
          <Check />I have saved my codes
        </button>
        <button
          className="link"
          onClick={() => {
            if (
              window.confirm(
                "Leave without saving? You will need your current password to generate a replacement set in Settings.",
              )
            )
              finish();
          }}
        >
          Skip for now
        </button>
      </article>
    </div>
  );
}
function App() {
  const [batch, setBatch] = state(null);
  const [d, set] = state(null),
    [route, setRoute] = state({}),
    [q, search] = state(""),
    [light, theme] = state(localStorage.theme === "light"),
    [msg, tell] = state(""),
    [busy, lock] = state(false),
    [range, period] = state(7),
    [bmi, calc] = state("");
  const timer = useRef();
  const account = d?.me?.id || "guest";
  const root = { account, tab: "Overview", mode: "login", depth: 0, layers: 0 };
  const current = route.account === account ? route : root;
  const { tab, menu, selected, mode } = current;
  const modal = current.modal || "";
  function navigate(next, replace = false) {
    const entry = {
      ...current,
      ...next,
      depth: current.depth + (replace ? 0 : 1),
    };
    history[replace ? "replaceState" : "pushState"](entry, "");
    setRoute(entry);
  }
  function back() {
    if (current.depth) history.back();
    else navigate(root, true);
  }
  effect(() => {
    if (!d) return;
    function restore() {
      const entry = history.state;
      // An old tab must never reopen a different user's workspace.
      if (entry?.account !== account) history.replaceState(root, "");
      setRoute(history.state);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [account, !!d]);
  effect(() => {
    if (
      modal &&
      selected &&
      modal !== "Receipt" &&
      !d?.people?.some((x) => x.id === selected)
    ) {
      navigate({ modal: "", selected: "", layers: 0 }, true);
    }
  }, [d, modal, selected]);
  effect(() => {
    search("");
  }, [account, tab]);
  function toggle(value) {
    if (value) navigate({ menu: true });
    else if (menu) back();
  }
  function nav(t) {
    if (tab === t) {
      if (menu) back();
      return;
    }
    navigate(
      { tab: t, menu: false, modal: "", selected: "", layers: 0 },
      !!menu,
    );
  }
  function show(t, id = "") {
    navigate(
      { menu: false, modal: t, selected: id, layers: current.layers + 1 },
      !!menu,
    );
  }
  function note(s) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 4000);
  }
  async function act(action, data = {}) {
    if (data.preventDefault) {
      data.preventDefault();
      data = Object.fromEntries(new FormData(data.target));
    }
    if (busy) return;
    lock(true);
    try {
      const r = await api(action, data);
      const { issued, ...workspace } = r;
      set(workspace);
      if (issued) {
        setBatch({ id: r.me.id, codes: issued, generated: r.backup.generated });
        if (modal) back();
        return;
      }
      if (action === "join") {
        back();
        note("Request sent. Sign in after the owner approves.");
        return;
      }
      if (action === "reviewRequest") {
        note(
          data.decision === "approve" ? "Member approved" : "Request rejected",
        );
        return;
      }
      if (action === "deleteMember") {
        history.go(-current.layers);
        note("Member deleted");
        return;
      }
      if (modal && action !== "load") back();
      if (!["login", "logout", "load"].includes(action))
        note(
          action === "blockMember"
            ? "Login blocked and sessions closed"
            : action === "approveMember"
              ? "Member login approved"
              : action === "scan" || action === "visit"
                ? "Checked in successfully"
                : "Saved successfully",
        );
    } catch (e) {
      note(e.message);
    } finally {
      lock(false);
    }
  }
  effect(() => {
    act("load");
  }, []);
  effect(() => {
    if (!d?.me) return;
    let live = true;
    const t = setInterval(async () => {
      try {
        const r = await api("load");
        if (live) set(r);
      } catch {}
    }, 15000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [d]);
  effect(() => {
    if (
      batch &&
      (batch.id !== account || batch.generated !== d?.backup?.generated)
    )
      setBatch(null);
  }, [batch, account, d?.backup?.generated]);
  const toast = msg && (
    <div role="status" className="toast">
      {msg}
    </div>
  );
  if (!d)
    return (
      <div className="center">
        {toast}
        <button onClick={() => act("load")}>
          {busy ? "Connecting…" : "Reconnect"}
        </button>
      </div>
    );
  if (!d.me)
    return (
      <>
        {toast}
        <Auth
          key={mode}
          mode={mode}
          set={(x) =>
            x === "login" ? back() : navigate({ mode: x }, mode !== "login")
          }
          act={act}
          busy={busy}
        />
      </>
    );
  if (batch && batch.id === account && batch.generated === d.backup?.generated)
    return (
      <div className={light ? "light shell" : "shell"}>
        <SaveCodes batch={batch} finish={() => setBatch(null)} />
      </div>
    );
  const { me, people, today, visits, payments } = d,
    owner = me.role === "Owner",
    desk = owner || me.role === "Reception",
    member = me.role === "Member",
    coach = me.role === "Trainer";
  const members = people.filter((x) => x.role === "Member"),
    staff = people.filter((x) => x.role !== "Member"),
    person = (id) => people.find((x) => x.id === id),
    recordMember = (id) => person(id) || { name: "Deleted member" },
    m = person(selected),
    receipt = payments.find((x) => x.id === selected);
  const offset = (n) =>
    new Date(Date.parse(today) + 86400000 * n).toISOString().slice(0, 10);
  const expired = (x) => Boolean(x.expiry && x.expiry < today);
  const memberId = (x) => "GF-" + x.id.slice(0, 8).toUpperCase();
  const idLabel = (x) => (
    <p className={expired(x) ? "member-id expired-id" : "member-id"}>
      {memberId(x)}
      {expired(x) && " · Expired"}
    </p>
  );
  const active = (x) => x.expiry >= today,
    due = members
      .filter((x) => !x.expiry || x.expiry <= offset(7))
      .sort((a, b) => (a.expiry || "").localeCompare(b.expiry || ""));
  const last = (x) =>
      visits
        .filter((v) => v.member === x.id)
        .map((v) => v.date)
        .sort()
        .pop(),
    absent = members.filter(
      (x) => active(x) && (last(x) || x.joined) <= offset(-7),
    );
  const here = visits.filter((x) => x.date === today),
    paid = (arr) => arr.reduce((s, x) => s + x.amount, 0);
  const requests = d.requests || [];
  const waiting = requests.filter((x) => x.status === "pending");
  const tabs = [
    ["Overview", LayoutDashboard],
    ...(owner ? [["Requests", UserPlus]] : []),
    ...(!member ? [[coach ? "My members" : "Members", Users]] : []),
    ["Attendance", ScanLine],
    ...(!coach ? [["Payments", Wallet]] : []),
    ...(desk ? [["Renewals", CalendarClock]] : []),
    ...(owner
      ? [
          ["Inactive", Activity],
          ["Team", Dumbbell],
          ["Reports", ChartNoAxesCombined],
          ["Settings", Settings],
        ]
      : []),
    ...(member
      ? [
          ["Training", Dumbbell],
          ["My ID", IdCard],
        ]
      : []),
  ];
  const link = (t, label) => (
    <button className="link" onClick={() => nav(t)}>
      {label}
      <ChevronRight />
    </button>
  );
  const avatar = (x) =>
    x.photoId ? (
      <Portrait key={x.photoId} person={x} />
    ) : (
      <span className={"ava a" + (x.name.charCodeAt(0) % 4)}>
        {initials(x.name)}
      </span>
    );
  function deleteButton(x) {
    if (!owner) return null;
    return (
      <button
        className="danger"
        aria-label={"Delete " + x.name}
        onClick={() => show("Delete member", x.id)}
      >
        <Trash2 />
        Delete
      </button>
    );
  }
  const membershipStatus = (x) => (
    <span
      className={
        "pill " + (expired(x) ? "expired-pill" : !active(x) ? "warn" : "")
      }
    >
      {active(x) ? "Active" : x.expiry ? "Expired" : "Pending"}
    </span>
  );
  function list(arr, mode = "members") {
    const directory = tab === "Members";
    const filtered = arr.filter((x) =>
      (x.name + " " + x.email + (directory ? " " + memberId(x) : ""))
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );
    if (!filtered.length) return <p className="empty">No members to show</p>;
    if (directory)
      return (
        <div>
          {filtered.map((x) => (
            <button
              key={x.id}
              className="member-row"
              aria-haspopup="dialog"
              onClick={() => show("Member details", x.id)}
            >
              <span className="member-identity">
                <strong>{x.name}</strong>
                <span
                  className={expired(x) ? "member-id expired-id" : "member-id"}
                >
                  {memberId(x)}
                </span>
                {owner && !x.ownerApproved && (
                  <span className="approval">
                    {x.blocked ? "Login blocked" : "Login approval needed"}
                  </span>
                )}
              </span>
              {membershipStatus(x)}
              <ChevronRight aria-hidden="true" />
            </button>
          ))}
        </div>
      );
    return (
      <div>
        {filtered.map((x) => (
          <div className="item" key={x.id}>
            {avatar(x)}
            <div className="grow">
              <strong>{x.name}</strong>
              {x.role === "Member" && idLabel(x)}
              {owner && x.role === "Member" && !x.ownerApproved && (
                <p className="approval">
                  {x.blocked ? "Login blocked" : "Login approval needed"}
                </p>
              )}
              <p>
                {mode === "renew"
                  ? date(x.expiry)
                  : mode === "absent"
                    ? "Last visit • " + (last(x) ? date(last(x)) : "Never")
                    : x.email}
              </p>
            </div>
            {x.role !== "Member" ? (
              <span className="pill">{x.role}</span>
            ) : (
              <>
                {mode !== "renew" && membershipStatus(x)}
                <button
                  aria-label={
                    mode === "renew"
                      ? "Renew " + x.name
                      : coach
                        ? "Edit plan for " + x.name
                        : "View " + x.name
                  }
                  onClick={() =>
                    show(
                      mode === "renew"
                        ? "Record payment"
                        : coach
                          ? "Training plan"
                          : "Member details",
                      x.id,
                    )
                  }
                >
                  {mode === "renew" ? (
                    "Renew"
                  ) : coach ? (
                    "Edit plan"
                  ) : (
                    <ChevronRight />
                  )}
                </button>
                {deleteButton(x)}
              </>
            )}
          </div>
        ))}
      </div>
    );
  }
  function ledger(arr) {
    return arr.length ? (
      arr.map((x) => (
        <div key={x.id} className="item">
          {avatar(recordMember(x.member))}
          <div className="grow">
            <strong>{recordMember(x.member).name}</strong>
            <p>
              {date(x.date)} · {x.method} · {x.days} days
            </p>
          </div>
          <b>{money(x.amount)}</b>
          <button onClick={() => show("Receipt", x.id)}>Receipt</button>
        </div>
      ))
    ) : (
      <p className="empty">No payments yet</p>
    );
  }
  const rows = Array.from({ length: range }, (_, i) => {
    const day = offset(i - range + 1);
    return {
      day,
      n: visits.filter((v) => v.date === day).length,
      total: paid(payments.filter((v) => v.date === day)),
    };
  });
  const max = Math.max(1, ...rows.map((x) => x.n));
  function exportFile() {
    const book = XLSX.utils.book_new();
    for (const [name, arr] of Object.entries({
      Daily: rows.map((x) => ({ Date: x.day, Visits: x.n, INR: x.total })),
      Members: members.map((x) => ({
        Name: x.name,
        Email: x.email,
        Expiry: x.expiry,
        LastVisit: last(x),
      })),
      Payments: payments.map((x) => ({
        ...x,
        member: recordMember(x.member).name,
      })),
      Attendance: visits.map((x) => ({
        ...x,
        member: recordMember(x.member).name,
      })),
    }))
      XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(arr), name);
    XLSX.writeFile(book, "GymNexaGen-" + today + ".xlsx");
  }
  const head = (
    <div className="row title">
      <div>
        {current.depth > 0 && !modal && !menu && (
          <button className="link" onClick={back}>
            <ArrowLeft />
            Back
          </button>
        )}
        <h1>{tab}</h1>
        <p>
          {tab === "Overview"
            ? "Welcome back, " + me.name.split(" ")[0] + "."
            : tab === "Inactive"
              ? "Active members away for at least 7 days"
              : tab === "Renewals"
                ? "Pending, expired or due in the next 7 days"
                : d.name}
        </p>
      </div>
      {owner && ["Members", "Overview", "Team"].includes(tab) && (
        <button
          className="primary"
          onClick={() => show(tab === "Team" ? "Add staff" : "Add member")}
        >
          <Plus />
          {tab === "Team" ? "Add staff" : "Add member"}
        </button>
      )}
      {desk && tab === "Payments" && (
        <button className="primary" onClick={() => show("Record payment")}>
          <Plus />
          Payment
        </button>
      )}
      {tab === "Reports" && (
        <button className="primary" onClick={exportFile}>
          <Download />
          Excel
        </button>
      )}
    </div>
  );
  const stats = (
    <div className="stats">
      {[
        [Users, "Active members", members.filter(active).length, "Members"],
        [UserCheck, "Check-ins today", here.length, "Attendance"],
        [
          IndianRupee,
          "Revenue this month",
          money(
            paid(payments.filter((x) => x.date.startsWith(today.slice(0, 7)))),
          ),
          "Payments",
        ],
        [CalendarClock, "Renewals due", due.length, "Renewals"],
      ].map(([Icon, label, value, t]) => (
        <button className="stat" key={label} onClick={() => nav(t)}>
          <div className="row">
            <Icon />
            <ArrowUpRight />
          </div>
          <b>{value}</b>
          {label}
        </button>
      ))}
    </div>
  );
  const chart = (
    <article>
      <div className="row">
        <h3>Attendance</h3>
        <select
          aria-label="Chart range"
          value={range}
          onChange={(e) => period(+e.target.value)}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <div className="bars">
        {rows.map(({ day, n }, i) => (
          <div key={day} title={date(day) + " • " + n + " visits"}>
            <i style={{ height: Math.max(1, (n / max) * 85) + "%" }}>
              {range === 7 && <b>{n}</b>}
            </i>
            <small>
              {range === 7
                ? new Date(day).toLocaleDateString("en", {
                    weekday: "short",
                    timeZone: "UTC",
                  })
                : i % 6 === 0
                  ? day.slice(8)
                  : ""}
            </small>
          </div>
        ))}
      </div>
    </article>
  );
  const filter = (
    <div className="filter">
      <Search />
      <input
        placeholder={
          tab === "Members"
            ? "Search by name or member ID"
            : "Search by name or email"
        }
        value={q}
        onChange={(e) => search(e.target.value)}
      />
    </div>
  );
  const checkin = desk ? (
    <div className="flex flex-wrap gap-2">
      <button className="primary" onClick={() => show("Attendance QR")}>
        <QrCode />
        Show QR
      </button>
      <button onClick={() => show("Check in")}>Manual check-in</button>
    </div>
  ) : member ? (
    <button
      className="primary"
      disabled={!!here.length}
      onClick={() => show("Scan QR")}
    >
      <ScanLine />
      {here.length ? "Checked in today" : "Scan to check in"}
    </button>
  ) : null;
  const plans = (
    <div className="pair">
      {[
        ["Workout plan", me.workout],
        ["Diet plan", me.diet],
      ].map(([n, v]) => (
        <article key={n}>
          <h3>{n}</h3>
          <p className="pre">{v || "No plan assigned yet."}</p>
        </article>
      ))}
    </div>
  );
  const card = (
    <article
      className={
        "pass" +
        (expired(me) ? " expired-pass" : !active(me) ? " pending-pass" : "")
      }
    >
      <small>{d.name} / MEMBER ID</small>
      <h2>{me.name}</h2>
      <b>{memberId(me)}</b>
      <p>
        {active(me)
          ? "Valid through " + date(me.expiry)
          : expired(me)
            ? "Expired on " + date(me.expiry)
            : "Membership pending"}
      </p>
    </article>
  );
  const choose = (
    <Field
      label="Member"
      name="member"
      required
      defaultValue={selected}
      options={[
        ["", "Select member"],
        ...members.map((x) => [x.id, x.name + " • " + x.email]),
      ]}
    />
  );
  const form = (action, children) => (
    <form onSubmit={(e) => act(action, e)}>
      {children}
      <button disabled={busy} className="primary">
        <Check />
        {["visit", "scan"].includes(action) ? "Check in" : "Save"}
      </button>
    </form>
  );
  return (
    <div className={light ? "light shell" : "shell"}>
      {toast}
      {menu && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={menu ? "visible" : ""}>
        {logo}
        <div className="club">
          <Building2 />
          <div>
            <strong>{d.name}</strong>
            <p>{me.role}</p>
          </div>
        </div>
        <small>WORKSPACE</small>
        {tabs.map(([name, Icon]) => (
          <button
            className={name === tab ? "current" : ""}
            key={name}
            onClick={() => nav(name)}
          >
            <Icon />
            {name}
            {name === "Requests" && waiting.length > 0 && (
              <b>{waiting.length}</b>
            )}
            {name === "Renewals" && due.length > 0 && <b>{due.length}</b>}
          </button>
        ))}
        {!me.mobile && (
          <button onClick={() => show("Add mobile number")}>
            Add mobile number
          </button>
        )}
        {!owner && (
          <button onClick={() => show("Change password")}>
            Change password
          </button>
        )}
        <div className="account">
          {avatar(me)}
          <div>
            <strong>{me.name}</strong>
            <p>{me.role}</p>
          </div>
          <button aria-label="Sign out" onClick={() => act("logout")}>
            <LogOut />
          </button>
        </div>
      </aside>
      <main>
        <header className="row">
          <button
            className="mobile"
            aria-label="Open menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <span>
            <CalendarDays />
            {date(today)}
          </span>
          <div className="flex gap-2">
            {desk && (
              <button onClick={() => show("Attendance QR")}>
                <QrCode />
                Attendance QR
              </button>
            )}
            <button
              aria-label="Switch theme"
              onClick={() => {
                localStorage.theme = light ? "dark" : "light";
                theme(!light);
              }}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </header>
        {head}
        {owner &&
          tab === "Overview" &&
          d.backup &&
          (!d.backup.generated || d.backup.remaining <= 3) && (
            <article className="join-summary">
              <div>
                <h3>
                  {d.backup.generated
                    ? "Recovery codes left: " + d.backup.remaining
                    : "Protect your owner account"}
                </h3>
                <p>
                  {d.backup.generated
                    ? "Generate a new set before you run out."
                    : "Set up recovery codes in case you forget your password."}
                </p>
              </div>
              {link("Settings", "Security settings")}
            </article>
          )}
        {owner && tab === "Settings" && d.backup && (
          <section className="security-settings">
            <h2>
              <ShieldCheck /> Security
            </h2>
            <article className="security-card">
              <h3>Recovery Codes</h3>
              <p>
                Use one code to reset your password if you lose access. Keep
                your PDF private.
              </p>
              <dl className="member-facts">
                <div>
                  <dt>Remaining Codes</dt>
                  <dd className={d.backup.remaining <= 3 ? "expired-id" : ""}>
                    {d.backup.remaining}/20
                  </dd>
                </div>
                <div>
                  <dt>Last Generated Date</dt>
                  <dd>
                    {d.backup.generated
                      ? new Date(d.backup.generated).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "Not generated yet"}
                  </dd>
                </div>
              </dl>
              <button
                className="primary"
                onClick={() => show("Generate New Codes")}
              >
                Generate New Codes
              </button>
            </article>
            <article className="security-card">
              <h3>Password</h3>
              <p>Changing your password signs out your other devices.</p>
              <button onClick={() => show("Change password")}>
                Change Password
              </button>
            </article>
          </section>
        )}
        {owner && ["Overview", "Requests"].includes(tab) && (
          <article className="join-summary">
            <div>
              <h3>Joining requests · {waiting.length} pending</h3>
              <p>Share your gym code with new members.</p>
            </div>
            <strong className="gym-code">{d.code}</strong>
            {tab === "Overview" ? (
              link("Requests", "Review requests")
            ) : (
              <button disabled={busy} onClick={() => act("load")}>
                Refresh
              </button>
            )}
          </article>
        )}
        {owner &&
          tab === "Requests" &&
          ["pending", "rejected"].map((status) => {
            const entries = requests
              .filter((x) => x.status === status)
              .reverse();
            if (status === "rejected" && !entries.length) return null;
            return (
              <article key={status}>
                <h3>
                  {status === "pending"
                    ? "Awaiting approval"
                    : "Rejected requests"}
                </h3>
                {!entries.length && (
                  <p className="empty">No pending requests</p>
                )}
                {entries.map((x) => (
                  <div className="item request-item" key={x.id}>
                    {avatar(x)}
                    <div className="grow">
                      <strong>{x.name}</strong>
                      <p>
                        {x.email} · {date(x.joined)}
                        {x.mobile && " · " + x.mobile}
                      </p>
                      <PersonalDetails person={x} />
                    </div>
                    <div className="flex gap-2">
                      {status === "pending" && (
                        <button
                          className="danger"
                          disabled={busy}
                          onClick={() =>
                            act("reviewRequest", {
                              applicant: x.id,
                              decision: "reject",
                              status,
                            })
                          }
                        >
                          Reject
                        </button>
                      )}
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() =>
                          act("reviewRequest", {
                            applicant: x.id,
                            decision: "approve",
                            status,
                          })
                        }
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                ))}
              </article>
            );
          })}
        {desk && tab === "Overview" && (
          <>
            {stats}
            <div className="split">
              {chart}
              <article>
                <div className="row">
                  <h3>Renewals due</h3>
                  {link("Renewals", "View all")}
                </div>
                {list(due.slice(0, 4), "renew")}
              </article>
            </div>
            <article>
              <div className="row">
                <h3>Recent payments</h3>
                {link("Payments", "View all")}
              </div>
              {ledger(payments.slice(0, 4))}
            </article>
          </>
        )}
        {member && tab === "Overview" && (
          <>
            {card}
            {active(me) && me.expiry <= offset(7) && (
              <article>
                Renewal reminder • Your membership ends on {date(me.expiry)}.
                Contact reception to renew.
              </article>
            )}
            {checkin}
            {plans}
          </>
        )}
        {member && tab === "My ID" && card}
        {member && tab === "Training" && (
          <>
            {plans}
            <article>
              <h3>Weight history</h3>
              {form(
                "weight",
                <Field
                  name="kg"
                  label="Today's weight (kg)"
                  type="number"
                  step="0.1"
                  min="1"
                  max="700"
                />,
              )}
              {Object.entries(me.weights || {})
                .reverse()
                .map(([day, w]) => (
                  <p key={day}>
                    {date(day)} • {w} kg
                  </p>
                ))}
            </article>
            <article>
              <h3>BMI calculator</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.target);
                  calc((+f.get("kg") / (+f.get("cm") / 100) ** 2).toFixed(1));
                }}
              >
                <Field
                  label="Height (cm)"
                  type="number"
                  name="cm"
                  min="1"
                  step="any"
                />
                <Field
                  label="Weight (kg)"
                  name="kg"
                  type="number"
                  min="1"
                  step="any"
                />
                <button>Calculate BMI</button>
                {bmi && <b>BMI • {bmi}</b>}
              </form>
            </article>
          </>
        )}
        {((coach && tab === "Overview") ||
          ["My members", "Members", "Inactive", "Team", "Renewals"].includes(
            tab,
          )) && (
          <article>
            {filter}
            {list(
              tab === "Team"
                ? staff
                : tab === "Renewals"
                  ? due
                  : tab === "Inactive"
                    ? absent
                    : members,
              tab === "Renewals"
                ? "renew"
                : tab === "Inactive"
                  ? "absent"
                  : "members",
            )}
          </article>
        )}
        {tab === "Attendance" && (
          <>
            {checkin}
            {chart}
            <article>
              <h3>Visit history</h3>
              {!visits.length && <p>No check-ins yet</p>}
              {[...visits]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((v) => (
                  <div className="item" key={v.member + v.date}>
                    {avatar(recordMember(v.member))}
                    <strong className="grow">
                      {recordMember(v.member).name}
                    </strong>
                    <p>
                      {date(v.date)} · {v.time}
                    </p>
                  </div>
                ))}
            </article>
          </>
        )}
        {tab === "Payments" && <article>{ledger(payments)}</article>}
        {tab === "Reports" && (
          <>
            {stats}
            {chart}
            <article>
              <h3>Daily totals</h3>
              {[...rows].reverse().map((x) => (
                <div className="item" key={x.day}>
                  <strong className="grow">{date(x.day)}</strong>
                  <p>{x.n} visits</p>
                  <b>{money(x.total)}</b>
                </div>
              ))}
            </article>
          </>
        )}
      </main>
      {modal && (
        <div className="overlay">
          <article role="dialog">
            <div className="row">
              <h3>{modal}</h3>
              <button aria-label="Close" onClick={back}>
                <X />
              </button>
            </div>
            {modal === "Add mobile number" &&
              form(
                "addMobile",
                <>
                  {mobileField}
                  <Field type="password" label="Current password" name="old" />
                  <p>
                    Check your number carefully. This is the number used for SMS
                    password recovery.
                  </p>
                </>,
              )}
            {owner && modal === "Generate New Codes" && (
              <form onSubmit={(e) => act("generateBackups", e)}>
                <p>
                  Generating 20 new codes immediately invalidates all previous
                  codes. Save the new PDF before leaving.
                </p>
                <Field
                  name="old"
                  type="password"
                  label="Current password"
                  autoComplete="current-password"
                />
                <button className="primary" disabled={busy}>
                  Generate 20 codes
                </button>
              </form>
            )}
            {modal === "Change password" &&
              form(
                "password",
                <>
                  <Field label="Current password" name="old" type="password" />
                  <Field
                    label="New password"
                    name="password"
                    type="password"
                    minLength="8"
                  />
                </>,
              )}
            {owner &&
              modal === "Add member" &&
              form(
                "add",
                <>
                  {identity}
                  <ProfileFields />
                  <input type="hidden" name="role" value="Member" />
                </>,
              )}
            {owner &&
              modal === "Add staff" &&
              form(
                "add",
                <>
                  {identity}
                  <Field
                    name="role"
                    label="Role"
                    options={["Trainer", "Reception"].map((x) => [x, x])}
                  />
                </>,
              )}
            {modal === "Record payment" &&
              form(
                "pay",
                <>
                  {choose}
                  <Field
                    type="number"
                    label="Amount received (₹)"
                    name="amount"
                    min="1"
                  />
                  <Field
                    name="days"
                    type="number"
                    label="Membership days"
                    min="1"
                    max="730"
                    defaultValue="30"
                  />
                  <Field
                    name="method"
                    label="Paid by"
                    options={["Cash", "UPI", "Card"].map((x) => [x, x])}
                  />
                  <p>
                    Records a payment already received and extends membership.
                  </p>
                </>,
              )}
            {modal === "Attendance QR" && <LiveQR />}
            {modal === "Scan QR" &&
              form(
                "scan",
                <>
                  <Camera scan={(pin) => act("scan", { pin })} />
                  <Field
                    label="6-digit check-in code"
                    name="pin"
                    pattern="[0-9]{6}"
                  />
                </>,
              )}
            {modal === "Check in" && form("visit", choose)}
            {modal === "Delete member" && owner && m && (
              <>
                <h2>{m.name}</h2>
                <p>{m.email}</p>
                <p>
                  This permanently removes the member’s account, plans and
                  weight history. Payments and visits stay in reports as
                  “Deleted member”. This cannot be undone.
                </p>
                <div className="flex gap-2 my-4">
                  <button disabled={busy} onClick={back}>
                    Cancel
                  </button>
                  <button
                    disabled={busy}
                    className="danger"
                    onClick={() =>
                      act("deleteMember", { member: m.id, confirm: m.id })
                    }
                  >
                    Delete permanently
                  </button>
                </div>
              </>
            )}
            {modal === "Reset member password" &&
              owner &&
              m &&
              m.ownerApproved && (
                <OwnerCode key={m.id} member={m} close={back} />
              )}
            {owner &&
              modal === "Edit member profile" &&
              m &&
              form(
                "editProfile",
                <>
                  <strong>{m.name}</strong>
                  <input type="hidden" name="member" value={m.id} />
                  <ProfileFields person={m} />
                </>,
              )}
            {modal === "Member details" && m && (
              <>
                <h2>{m.name}</h2>
                <p>{m.email}</p>
                {owner && m.mobile && <p>Mobile • {m.mobile}</p>}
                {owner && (
                  <>
                    <div className="profile-summary">
                      {avatar(m)}
                      <PersonalDetails person={m} />
                    </div>
                    <button
                      className="link"
                      onClick={() => show("Edit member profile", m.id)}
                    >
                      Edit profile
                    </button>
                  </>
                )}
                <div className="row">
                  {idLabel(m)}
                  {membershipStatus(m)}
                </div>
                <dl className="member-facts">
                  <div>
                    <dt>Joined</dt>
                    <dd>{date(m.joined)}</dd>
                  </div>
                  <div>
                    <dt>Valid through</dt>
                    <dd>{m.expiry ? date(m.expiry) : "No plan"}</dd>
                  </div>
                  <div>
                    <dt>Last visit</dt>
                    <dd>{last(m) ? date(last(m)) : "No visits"}</dd>
                  </div>
                  <div>
                    <dt>Login access</dt>
                    <dd>
                      {m.blocked
                        ? "Blocked"
                        : m.ownerApproved
                          ? "Approved"
                          : "Pending"}
                    </dd>
                  </div>
                </dl>
                {owner && m.ownerApproved && (
                  <button
                    className="primary"
                    onClick={() => show("Reset member password", m.id)}
                  >
                    Reset password
                  </button>
                )}
                {owner && m.ownerApproved && (
                  <div className="approval-box">
                    <p>
                      Blocking signs this member out and prevents login and
                      check-in until restored.
                    </p>
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={() => act("blockMember", { member: m.id })}
                    >
                      Block login
                    </button>
                  </div>
                )}
                {owner && !m.ownerApproved && (
                  <div className="approval-box">
                    <p>
                      Check the member’s name and email before granting access.
                    </p>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => act("approveMember", { member: m.id })}
                    >
                      {m.blocked ? "Restore login" : "Approve login"}
                    </button>
                  </div>
                )}
                <p>Trainer • {person(m.trainer)?.name || "Unassigned"}</p>
                <div className="flex flex-wrap gap-2 my-4">
                  {deleteButton(m)}
                  <button
                    className="primary"
                    onClick={() => show("Record payment", m.id)}
                  >
                    Record payment
                  </button>
                  <button onClick={() => act("visit", { member: m.id })}>
                    Check in
                  </button>
                  {owner && (
                    <button onClick={() => show("Training plan", m.id)}>
                      Training plan
                    </button>
                  )}
                </div>
                {owner &&
                  form(
                    "assign",
                    <>
                      <input type="hidden" name="member" value={m.id} />
                      <Field
                        name="trainer"
                        label="Assign trainer"
                        defaultValue={m.trainer}
                        options={[
                          ["", "Unassigned"],
                          ...staff
                            .filter((x) => x.role === "Trainer")
                            .map((x) => [x.id, x.name]),
                        ]}
                      />
                    </>,
                  )}
              </>
            )}
            {modal === "Training plan" &&
              m &&
              form(
                "plan",
                <>
                  <b>{m.name}</b>
                  {Object.entries(m.weights || {})
                    .slice(-5)
                    .map(([day, w]) => (
                      <p key={day}>
                        {date(day)} • {w} kg
                      </p>
                    ))}
                  <input type="hidden" name="member" value={m.id} />
                  <Field
                    type="area"
                    label="Workout"
                    name="workout"
                    defaultValue={m.workout}
                  />
                  <Field
                    type="area"
                    label="Diet"
                    name="diet"
                    defaultValue={m.diet}
                  />
                </>,
              )}
            {modal === "Receipt" && receipt && (
              <>
                <h2>{d.name}</h2>
                <p>
                  #{receipt.id.slice(0, 10)} · {date(receipt.date)}
                </p>
                <h3>{recordMember(receipt.member).name}</h3>
                <h2>
                  {money(receipt.amount)} · {receipt.method}
                </h2>
                <p>
                  {receipt.days} days · Valid through {date(receipt.expiry)}
                </p>
                <button className="primary mt-5" onClick={() => window.print()}>
                  <Printer />
                  Print / Save PDF
                </button>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
navigator.serviceWorker?.register("/sw.js");
