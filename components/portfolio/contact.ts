/**
 * Contact form, with the original button/plane/spinner states.
 * Sends through EmailJS when NEXT_PUBLIC_EMAILJS_* keys are set; otherwise
 * opens the visitor's mail client with a pre-filled message.
 */
import { PROFILE } from "@/lib/content";

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

export function initContactForm(): () => void {
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  if (!form) return () => {};
  const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
  const btn = q<HTMLButtonElement>(".sendBtn");
  const spinner = q(".spinner");
  const label = q(".sentSpan");
  const delivering = q(".delivering");
  const positive = q(".positive");
  const negative = q(".negative");
  const plane = q(".plane");
  const replace = q(".replace");
  const fields = Array.from(form.querySelectorAll<HTMLElement>("input, textarea"));
  let resetTimer = 0;

  const busy = () => {
    if (btn) btn.disabled = true;
    if (spinner) spinner.style.display = "inline-block";
    if (label) label.style.display = "none";
    if (delivering) delivering.style.display = "flex";
    fields.forEach((f) => (f.style.opacity = "0"));
  };

  const finish = (ok: boolean) => {
    if (spinner) spinner.style.display = "none";
    if (delivering) delivering.style.display = "none";
    const banner = ok ? positive : negative;
    const planeClass = ok ? "fly" : "fall";
    const icon = ok ? "fa-check" : "fa-times";
    const btnClass = ok ? "done" : "failed";
    if (banner) banner.style.display = "flex";
    plane?.classList.add(planeClass);
    document.querySelectorAll(".hidden").forEach((h) => h.classList.add("visible"));
    replace?.classList.replace("fa-paper-plane", icon);
    btn?.classList.add(btnClass);
    if (ok) form.reset();
    resetTimer = window.setTimeout(() => {
      plane?.classList.remove(planeClass);
      document.querySelectorAll(".hidden").forEach((h) => h.classList.remove("visible"));
      replace?.classList.replace(icon, "fa-paper-plane");
      btn?.classList.remove(btnClass);
      if (banner) banner.style.display = "none";
      if (btn) btn.disabled = false;
      if (label) label.style.display = "inline-block";
      fields.forEach((f) => (f.style.opacity = "1"));
    }, 5000);
  };

  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const data = new FormData(form);
    (form.elements.namedItem("contact_number") as HTMLInputElement).value = String((Math.random() * 1e5) | 0);

    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
      // No EmailJS keys yet: hand over to the visitor's mail client.
      const subject = encodeURIComponent(`Portfolio contact from ${data.get("from_name")}`);
      const body = encodeURIComponent(`${data.get("message")}\n\n- ${data.get("from_name")} (${data.get("email_id")})`);
      window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
      return;
    }

    busy();
    try {
      const emailjs = (await import("@emailjs/browser")).default;
      const name = String(data.get("from_name") ?? "");
      const email = String(data.get("email_id") ?? "");
      const message = String(data.get("message") ?? "");
      // Both naming styles, so EmailJS's stock "Contact Us" / "Auto-Reply"
      // templates ({{name}}, {{email}}, {{title}}, {{time}}) and custom ones
      // ({{from_name}}, {{email_id}}) all get filled.
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          name,
          email,
          message,
          title: "Portfolio contact",
          time: new Date().toLocaleString(),
          from_name: name,
          email_id: email,
          reply_to: email,
          contact_number: (form.elements.namedItem("contact_number") as HTMLInputElement).value,
        },
        { publicKey: PUBLIC_KEY },
      );
      finish(true);
    } catch {
      finish(false);
    }
  };

  form.addEventListener("submit", onSubmit);
  return () => {
    form.removeEventListener("submit", onSubmit);
    clearTimeout(resetTimer);
  };
}
