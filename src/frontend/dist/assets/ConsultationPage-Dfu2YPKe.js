import { r as reactExports, j as jsxRuntimeExports, ct as BadgeCheck, cu as MicOff, cv as Mic, cw as Video, cx as VideoOff, cy as PhoneOff, aB as Stethoscope, t as ShieldCheck, cz as Paperclip, al as Send } from "./index-DYgF3ZOO.js";
const EPISODE_UUID = "EP-7F3A-2026-08-07-9C2E";
const CLINICIAN = {
  name: "Dr. Amani Wanjiku",
  kmpdc: "KMPDC/A.4827/19",
  specialization: "Family Medicine & Telehealth",
  hospital: "Nairobi CarePool Telemedicine Hub"
};
const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: "doctor",
    text: "Habari? I can see your episode summary. How are you feeling today?",
    time: "09:01"
  },
  {
    id: 2,
    sender: "patient",
    text: "Hello Doctor. I've had a mild headache and slight fever since last night.",
    time: "09:02"
  },
  {
    id: 3,
    sender: "doctor",
    text: "Asante. Let's review your vitals together on the call. Is the video clear on your side?",
    time: "09:03"
  }
];
function nowTime() {
  return (/* @__PURE__ */ new Date()).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit"
  });
}
function ConsultationPage() {
  const [muted, setMuted] = reactExports.useState(false);
  const [videoOn, setVideoOn] = reactExports.useState(true);
  const [messages, setMessages] = reactExports.useState(INITIAL_MESSAGES);
  const [draft, setDraft] = reactExports.useState("");
  const [callSeconds, setCallSeconds] = reactExports.useState(0);
  const scrollRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    const id = setInterval(() => setCallSeconds((s) => s + 1), 1e3);
    return () => clearInterval(id);
  }, []);
  reactExports.useEffect(() => {
    var _a;
    (_a = scrollRef.current) == null ? void 0 : _a.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [messages]);
  function sendMessage() {
    const text = draft.trim();
    if (!text) return;
    const next = {
      id: messages.length + 1,
      sender: "patient",
      text,
      time: nowTime()
    };
    setMessages((m) => [...m, next]);
    setDraft("");
    setTimeout(() => {
      const reply = {
        id: messages.length + 2,
        sender: "doctor",
        text: "Understood. I'm noting that in your episode record now.",
        time: nowTime()
      };
      setMessages((m) => [...m, reply]);
    }, 1200);
  }
  const mm = String(Math.floor(callSeconds / 60)).padStart(2, "0");
  const ss = String(callSeconds % 60).padStart(2, "0");
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-screen bg-background text-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 py-6 lg:px-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-semibold tracking-tight", children: "Telehealth Consultation" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Secure clinical video session" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          "data-ocid": "consultation.episode_badge",
          className: "inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium shadow-subtle",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(BadgeCheck, { className: "h-4 w-4 text-primary" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "Episode" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-foreground", children: EPISODE_UUID })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6 lg:grid-cols-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4 lg:col-span-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "consultation.video_panel",
            className: "relative overflow-hidden rounded-2xl border border-border bg-card shadow-subtle",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex aspect-video w-full items-center justify-center bg-muted", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-br from-muted to-card" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex flex-col items-center gap-3 text-center", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative flex h-3 w-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative inline-flex h-3 w-3 rounded-full bg-primary" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-lg font-medium text-foreground", children: "Video call connected" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Simulated session" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute left-4 top-4 rounded-full bg-background/80 px-3 py-1 font-mono text-sm text-foreground backdrop-blur", children: [
                  mm,
                  ":",
                  ss
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-4 right-4 h-20 w-28 rounded-lg border border-border bg-card/80 backdrop-blur" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-3 border-t border-border bg-card p-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    "data-ocid": "consultation.mute_toggle",
                    type: "button",
                    onClick: () => setMuted((m) => !m),
                    "aria-label": muted ? "Unmute microphone" : "Mute microphone",
                    className: `flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${muted ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-accent"}`,
                    children: muted ? /* @__PURE__ */ jsxRuntimeExports.jsx(MicOff, { className: "h-5 w-5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { className: "h-5 w-5" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    "data-ocid": "consultation.video_toggle",
                    type: "button",
                    onClick: () => setVideoOn((v) => !v),
                    "aria-label": videoOn ? "Turn off camera" : "Turn on camera",
                    className: `flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${videoOn ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-accent"}`,
                    children: videoOn ? /* @__PURE__ */ jsxRuntimeExports.jsx(Video, { className: "h-5 w-5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(VideoOff, { className: "h-5 w-5" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    "data-ocid": "consultation.end_call_button",
                    type: "button",
                    "aria-label": "End call",
                    className: "flex h-12 w-12 items-center justify-center rounded-full bg-destructive text-destructive-foreground transition-colors hover:bg-destructive/90",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneOff, { className: "h-5 w-5" })
                  }
                )
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "data-ocid": "consultation.clinician_card",
            className: "rounded-2xl border border-border bg-card p-5 shadow-subtle",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Stethoscope, { className: "h-7 w-7" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-semibold text-foreground", children: CLINICIAN.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: CLINICIAN.specialization }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex flex-wrap gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-3.5 w-3.5 text-primary" }),
                    CLINICIAN.kmpdc
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground", children: CLINICIAN.hospital })
                ] })
              ] })
            ] })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          "data-ocid": "consultation.chat_panel",
          className: "flex h-[600px] flex-col rounded-2xl border border-border bg-card shadow-subtle",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-border px-4 py-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-foreground", children: "Live Chat" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "EN / SW" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                ref: scrollRef,
                className: "flex-1 space-y-3 overflow-y-auto bg-background px-4 py-4",
                children: messages.map((m) => {
                  const isPatient = m.sender === "patient";
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      "data-ocid": `consultation.message.${m.id}`,
                      className: `flex ${isPatient ? "justify-end" : "justify-start"}`,
                      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: `max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-subtle ${isPatient ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card border border-border text-foreground"}`,
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "whitespace-pre-wrap break-words", children: m.text }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "p",
                              {
                                className: `mt-1 text-[10px] ${isPatient ? "text-primary-foreground/70" : "text-muted-foreground"}`,
                                children: m.time
                              }
                            )
                          ]
                        }
                      )
                    },
                    m.id
                  );
                })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-border p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  "data-ocid": "consultation.attach_button",
                  type: "button",
                  "aria-label": "Attach file",
                  className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Paperclip, { className: "h-5 w-5" })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  "data-ocid": "consultation.message_input",
                  type: "text",
                  value: draft,
                  onChange: (e) => setDraft(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === "Enter") sendMessage();
                  },
                  placeholder: "Type a message…",
                  className: "min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  "data-ocid": "consultation.send_button",
                  type: "button",
                  onClick: sendMessage,
                  disabled: !draft.trim(),
                  "aria-label": "Send message",
                  className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-5 w-5" })
                }
              )
            ] }) })
          ]
        }
      )
    ] })
  ] }) });
}
export {
  ConsultationPage as default
};
