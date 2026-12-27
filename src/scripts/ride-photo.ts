class RidePhoto extends HTMLElement {
  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = "1";
    const el = (s: string) => this.querySelector<HTMLElement>(s)!;
    const btn = (id: string) =>
      this.querySelector<HTMLButtonElement>("#" + id)!;
    const input = (s: string) => this.querySelector<HTMLInputElement>(s)!;
    const canvas = this.querySelector("canvas")!;
    const consent = input('[type="checkbox"]');
    const status = el("#status"),
      note = el("#feedback");
    const output = this.querySelector("output")!;
    let api = "",
      expires = 0,
      result = "";
    const concern = this.querySelector<HTMLTextAreaElement>("#concern")!;
    const fields = [concern, input("#make"), input("#model")];
    let guided = false;
    function evidence() {
      el("#evidence").textContent =
        result && guided && concern.value.trim()
          ? "The score uses the photo alone. A general flag cannot confirm the specific concern you described."
          : "";
    }
    function resetGuide() {
      guided = false;
      el("#guidance").hidden = true;
      el("#guide-status").textContent = "";
      evidence();
    }
    fields.forEach((field) => (field.oninput = resetGuide));
    function busy(value: boolean) {
      btn("guide").disabled = value;
      fields.forEach((f) => (f.disabled = value));
      btn("browse").disabled =
        btn("camera").disabled =
        btn("clear").disabled =
          value;
      consent.disabled = value;
      btn("send").disabled = value || !consent.checked || canvas.hidden;
    }
    function clear() {
      canvas.hidden = el("#review").hidden = btn("download").hidden = true;
      canvas.width = canvas.height = 1;
      consent.checked = false;
      note.textContent = "";
      result = "";
      evidence();
      output.value = "Waiting for a photo";
      el("#score").textContent = "";
      el(".track i").style.width = "0";
      busy(false);
    }
    async function connect() {
      try {
        const session = await (
          await fetch("/ridesure-session.json", { cache: "no-store" })
        ).json();
        api = session.endpoint;
        expires = Date.parse(session.until);
        if (
          !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(api) ||
          !(Date.now() < expires)
        )
          throw Error();
        const health = await fetch(api + "/health", {
          signal: AbortSignal.timeout(8500),
          credentials: "omit",
          redirect: "error",
        });
        if (!(await health.json()).ready) throw Error();
        status.textContent = "Online";
        busy(false);
      } catch {
        status.textContent = "Offline";
        note.textContent =
          "Live scoring runs on my laptop during test sessions. Try again later.";
      }
    }
    btn("guide").onclick = async () => {
      const [concern, make, model] = fields.map((f) => f.value.trim());
      resetGuide();
      const msg = el("#guide-status");
      if (!concern && !make && !model) {
        msg.textContent = "Add a concern or a make and model first.";
        return;
      }
      if (Boolean(make) !== Boolean(model)) {
        msg.textContent = "Enter both make and model, or leave both blank.";
        return;
      }
      busy(true);
      msg.textContent = "Preparing guidance…";
      try {
        if (!(Date.now() < expires)) throw Error();
        const response = await fetch(api + "/guide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ concern, make, model }),
          signal: AbortSignal.timeout(15000),
          credentials: "omit",
          redirect: "error",
        });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (typeof data.tip !== "string" || !Array.isArray(data.history))
          throw Error();
        el("#tip").textContent = data.tip;
        const summary = data.history
          .map(
            (r: { yr: number; inspections: number; tyre_failures: number }) =>
              r.yr +
              " · " +
              r.tyre_failures +
              " of " +
              r.inspections +
              " inspections recorded a tyre failure.",
          )
          .join(" ");
        el("#history").textContent = make
          ? summary
            ? "Great Britain · " +
              make +
              " " +
              model +
              ". " +
              summary +
              " These are historical counts for the model name only. They cannot establish the condition of this vehicle."
            : "No matching make and model in the GB sample. No manufacturer or recall check performed."
          : "";
        el("#source").hidden = !make;
        guided = true;
        el("#guidance").hidden = false;
        msg.textContent = "";
        evidence();
      } catch {
        msg.textContent =
          "Guidance is unavailable. You can still try the photo check.";
      } finally {
        busy(false);
      }
    };
    btn("clear").onclick = () => {
      clear();
      fields.forEach((f) => (f.value = ""));
      resetGuide();
    };
    consent.onchange = () => busy(false);
    for (const [id, field] of [
      ["camera", "#capture"],
      ["browse", "#file"],
    ]) {
      btn(id).onclick = () => input(field).click();
      input(field).onchange = async () => {
        const file = input(field).files?.[0];
        if (!file) return;
        input(field).value = "";
        clear();
        busy(true);
        try {
          if (file.size > 25 * 1024 * 1024) throw Error();
          const img = await createImageBitmap(file);
          const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas
            .getContext("2d")!
            .drawImage(img, 0, 0, canvas.width, canvas.height);
          img.close();
          canvas.hidden = el("#review").hidden = false;
        } catch {
          note.textContent = "Try a JPEG or PNG under 25 MB.";
        } finally {
          busy(false);
        }
      };
    }
    btn("send").onclick = async () => {
      if (!consent.checked || canvas.hidden) return;
      busy(true);
      note.textContent = "Analysing your tyre photo…";
      try {
        if (!(Date.now() < expires)) throw Error();
        const body = await new Promise<Blob | null>((r) =>
          canvas.toBlob(r, "image/jpeg", 0.92),
        );
        if (!body || body.size > 2097152) throw Error();
        const response = await fetch(api + "/score", {
          method: "POST",
          body,
          signal: AbortSignal.timeout(30000),
          credentials: "omit",
          redirect: "error",
        });
        if (response.status === 429) {
          note.textContent = "The model is busy. Try again in a minute.";
          return;
        }
        if (!response.ok) throw Error();
        const data = await response.json();
        if (data.retake) {
          note.textContent =
            "No score issued. Retake in better light or use a larger image.";
          return;
        }
        const n = data.score;
        if (
          !Number.isFinite(n) ||
          n < 0 ||
          n > 1 ||
          typeof data.flag !== "boolean"
        )
          throw Error();
        output.value = data.flag
          ? "Possible defect flagged"
          : "No defect flagged";
        el("#score").textContent = "Model score · " + n.toFixed(4);
        el(".track i").style.width = 100 * n + "%";
        result =
          "RideSure 005 · " +
          output.value +
          " · score " +
          n +
          " · threshold 0.50";
        evidence();
        note.textContent =
          "Analysis complete. Save your result or try another angle.";
        btn("download").hidden = false;
      } catch {
        note.textContent =
          "Could not reach the model. Refresh to check if the session is still online.";
      } finally {
        busy(false);
      }
    };
    btn("download").onclick = () => {
      const rows = [
        "RideSure research report",
        new Date().toISOString(),
        result,
      ];
      if (guided)
        rows.push(
          "Vehicle · " + [fields[1].value, fields[2].value].join(" ").trim(),
          "Rider note · " + concern.value,
          "Guidance · " + el("#tip").textContent,
          el("#history").textContent || "",
          el("#evidence").textContent || "",
        );
      rows.push(
        "This prototype cannot confirm tyre safety. No manufacturer or recall check was performed.",
      );
      const a = document.createElement("a");
      a.download = "ridesure-" + Date.now() + ".txt";
      a.href = URL.createObjectURL(
        new Blob([rows.join("\n")], { type: "text/plain;charset=utf-8" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    connect();
  }
}
if (!customElements.get("ride-photo"))
  customElements.define("ride-photo", RidePhoto);
