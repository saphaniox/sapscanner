import { getStoredAuthToken } from "@/controllers/auth";
import { useEffect, useRef, useState } from "react";
import { Bot, ImagePlus, Loader2, SendHorizontal, WifiOff, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fileToDataUrl } from "@/controllers/imageTools";
import { askAi } from "@/controllers/ai";
import { MobileShell } from "@/views/MobileShell";

export type AiTask = "chat" | "solver" | "translate" | "count" | "summarise";

const COPY: Record<
  AiTask,
  { title: string; subtitle: string; placeholder: string; needsImage: boolean }
> = {
  chat: {
    title: "Document Assistant",
    subtitle: "Ask about your documents, or paste text to rewrite",
    placeholder: "Summarise this contract in three bullets...",
    needsImage: false,
  },
  solver: {
    title: "Step-by-step Solver",
    subtitle: "Photograph a question and get clear working",
    placeholder: "Or type the problem here...",
    needsImage: true,
  },
  translate: {
    title: "Photo Translation",
    subtitle: "Read text in a photo and translate it",
    placeholder: "Anything specific to focus on? (optional)",
    needsImage: true,
  },
  count: {
    title: "CountCam",
    subtitle: "Count objects in a photo, such as stock, boxes or people",
    placeholder: "What should be counted?",
    needsImage: true,
  },
  summarise: {
    title: "Summarise",
    subtitle: "Paste document text and get the key points",
    placeholder: "Paste the text to summarise...",
    needsImage: false,
  },
};

type Turn = { role: "user" | "assistant"; content: string };

export function AiView({ task }: { task: AiTask }) {
  const ask = askAi;
  const copy = COPY[task];
  const sending = useRef(false);
  const generation = useRef(0);
  const [consent, setConsent] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [language, setLanguage] = useState("English");
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    generation.current += 1;
    setTurns([]);
    setDraft("");
    setImage(null);
  }, [task]);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  async function send() {
    if (sending.current || !online || !consent) return;
    if (!getStoredAuthToken()) {
      toast.error("Sign in from Account to use AI tools.");
      return;
    }
    const requestGeneration = generation.current;
    const previousDraft = draft;
    const text = draft.trim() || (image ? "Please look at this image." : "");
    if (!text) return;

    const next: Turn[] = [...turns, { role: "user", content: text }];
    setTurns(next);
    setDraft("");
    sending.current = true;
    setBusy(true);

    try {
      const result = await ask({
        data: {
          token: getStoredAuthToken(),
          task,
          messages: next.slice(-12),
          ...(image ? { image } : {}),
          ...(task === "translate" ? { language } : {}),
        },
      });
      if (generation.current !== requestGeneration) return;
      setTurns([...next, { role: "assistant", content: result.text }]);
      setImage(null);
    } catch (error) {
      if (generation.current !== requestGeneration) return;
      setTurns(turns);
      setDraft(previousDraft);
      toast.error(
        error instanceof Error ? error.message : "The assistant could not answer just now",
      );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <MobileShell title={copy.title} subtitle={copy.subtitle}>
      <div className="panel mb-4 p-4 text-sm">
        <p>
          AI tools send your submitted text and photos to the configured AI provider. Avoid sharing
          sensitive information. AI answers can be inaccurate.
        </p>
        <label className="mt-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          I agree to send my submissions for AI processing.
        </label>
      </div>
      {!online ? (
        <div className="panel mb-4 flex items-start gap-3 p-4">
          <WifiOff className="mt-0.5 size-5 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">You are offline</p>
            <p className="text-sm text-muted-foreground">
              Assistant tools need a connection. Scanning, compressing and PDF tools still work
              offline.
            </p>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {turns.length === 0 ? (
          <div className="panel p-6 text-center">
            <Bot className="mx-auto size-6 text-primary" />
            <p className="mt-3 text-sm font-medium">{copy.title} is ready</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy.needsImage
                ? "Attach a photo, add a note if you like, then send."
                : "Type your question below."}
            </p>
          </div>
        ) : (
          turns.map((turn, index) => (
            <div
              key={index}
              className={
                turn.role === "user"
                  ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground"
                  : "panel max-w-[92%] whitespace-pre-wrap px-3.5 py-2.5 text-sm"
              }
            >
              {turn.content}
            </div>
          ))
        )}
        {busy ? (
          <div className="panel flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Thinking...
          </div>
        ) : null}
      </div>

      <div className="panel mt-4 space-y-3 p-3">
        {image ? (
          <div className="relative w-fit">
            <img
              src={image}
              alt="Attached"
              className="h-24 rounded-lg border border-border object-cover"
            />
            <button
              aria-label="Remove image"
              className="absolute -right-2 -top-2 rounded-full bg-card p-1 shadow"
              onClick={() => setImage(null)}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {task === "translate" ? (
          <div className="space-y-1.5">
            <Label htmlFor="language">Translate into</Label>
            <Input
              id="language"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            />
          </div>
        ) : null}

        <div className="flex items-end gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              try {
                if (file && file.size > 6_000_000)
                  throw new Error("Choose an image smaller than 6 MB.");
                if (file) setImage(await fileToDataUrl(file));
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not attach image");
              }
              event.target.value = "";
            }}
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label="Attach a photo"
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus className="size-4" />
          </Button>
          <Input
            aria-label="Message to the assistant"
            disabled={busy}
            value={draft}
            placeholder={copy.placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
          />
          <Button
            size="icon"
            aria-label="Send"
            disabled={!consent || busy || !online || (!draft.trim() && !image)}
            onClick={send}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <SendHorizontal className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </MobileShell>
  );
}
