"use client";

// 联系表单：把访客的信发到站点自己的 Worker，并在状态行里说清楚存没存下。
// 所有面向访客的字都从页面传来的 labels 里取（lib/ui-strings.ts）。

import { useState, type FormEvent } from "react";

export type ContactLabels = {
  title: string;
  name: string;
  namePlaceholder: string;
  email: string;
  emailPlaceholder: string;
  message: string;
  messagePlaceholder: string;
  submit: string;
  sending: string;
  sent: string;
  failed: string;
  required: string;
};

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

type Status = "idle" | "sending" | "ok" | "error";

export function ContactForm({ labels }: { labels: ContactLabels }) {
  const [status, setStatus] = useState<Status>("idle");
  const [statusText, setStatusText] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const name = String(data.get("name") ?? "").trim();

    if (!email || !message) {
      setStatus("error");
      setStatusText(labels.required);
      return;
    }

    setStatus("sending");
    setStatusText(labels.sending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (response.ok && body.ok) {
        setStatus("ok");
        setStatusText(fill(labels.sent, { name: name || email }));
        form.reset();
        return;
      }
      setStatus("error");
      setStatusText(fill(labels.failed, { reason: body.error ?? `HTTP ${response.status}` }));
    } catch (error) {
      setStatus("error");
      setStatusText(
        fill(labels.failed, { reason: error instanceof Error ? error.message : "network" }),
      );
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate={false}>
      <h2>{labels.title}</h2>
      <div className="contact-field">
        <label htmlFor="contact-name">{labels.name}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder={labels.namePlaceholder}
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-email">{labels.email}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={labels.emailPlaceholder}
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">{labels.message}</label>
        <textarea
          id="contact-message"
          name="message"
          required
          placeholder={labels.messagePlaceholder}
        />
      </div>
      <button className="button-primary contact-submit" type="submit" aria-busy={status === "sending"}>
        {status === "sending" ? labels.sending : labels.submit}
      </button>
      <p
        className="contact-status"
        data-shipsite-status
        data-state={status === "ok" ? "ok" : status === "error" ? "error" : "idle"}
        role="status"
        aria-live="polite"
      >
        {statusText}
      </p>
    </form>
  );
}
